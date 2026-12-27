import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { calculateDeliveryCharge, DEFAULT_DELIVERY_SETTINGS } from '../lib/bangladesh.ts';
import { db, handleFirestoreError, OperationType } from '../lib/firebase.ts';
import {
  buildDefaultDeliveryZones,
  STARTER_CATEGORIES,
  STARTER_PRODUCTS,
} from '../lib/seedData.ts';
import {
  canAdminCancelOrder,
  canCustomerCancelOrder,
  generateOrderNumber,
  isValidBdPhone,
  isValidSafeImageUrl,
  slugify,
  VALIDATION_LIMITS,
} from '../lib/validation.ts';
import type {
  Address,
  AddressInput,
  CartEntry,
  Category,
  DeliverySettings,
  DeliveryZone,
  Order,
  OrderItem,
  OrderStatus,
  Product,
  UserProfile,
} from '../types/ecommerce.ts';

// ---------------------------------------------------------------------------
// Public Catalog Reads (Bounded with limit)
// ---------------------------------------------------------------------------
export async function fetchCategories(): Promise<Category[]> {
  try {
    const q = query(collection(db, 'categories'), orderBy('displayOrder', 'asc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Category, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'categories');
  }
}

export async function fetchProducts(): Promise<Product[]> {
  try {
    const q = query(collection(db, 'products'), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Product, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'products');
  }
}

export async function fetchProductById(productId: string): Promise<Product | null> {
  try {
    const snap = await getDoc(doc(db, 'products', productId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<Product, 'id'>) };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `products/${productId}`);
  }
}

export async function fetchDeliverySettings(): Promise<DeliverySettings> {
  try {
    const snap = await getDoc(doc(db, 'storeConfig', 'delivery'));
    if (!snap.exists()) return DEFAULT_DELIVERY_SETTINGS;
    return snap.data() as DeliverySettings;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'storeConfig/delivery');
  }
}

export async function fetchDeliveryZones(): Promise<DeliveryZone[]> {
  try {
    const q = query(collection(db, 'deliveryZones'), limit(200));
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<DeliveryZone, 'id'>) }));
    return list.sort((a, b) =>
      `${a.division}-${a.district}-${a.area}`.localeCompare(
        `${b.division}-${b.district}-${b.area}`,
      ),
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'deliveryZones');
  }
}

// ---------------------------------------------------------------------------
// User Profile & Admin Lookup
// ---------------------------------------------------------------------------
export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return snap.data() as UserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }
}

export async function checkAdminDocExists(uid: string): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function ensureCustomerProfile(
  uid: string,
  email: string,
  displayName: string,
): Promise<UserProfile> {
  const path = `users/${uid}`;
  try {
    const ref = doc(db, 'users', uid);
    const existing = await getDoc(ref);
    if (existing.exists()) {
      return existing.data() as UserProfile;
    }
    const cleanName = (displayName || email.split('@')[0] || 'Customer')
      .trim()
      .slice(0, VALIDATION_LIMITS.displayNameMax);
    const payload = {
      uid,
      displayName: cleanName,
      email: email.trim().slice(0, 120),
      phone: '',
      // Public registration ALWAYS creates CUSTOMER accounts only.
      role: 'CUSTOMER' as const,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, payload);
    const created = await getDoc(ref);
    return created.data() as UserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateOwnProfile(
  uid: string,
  displayName: string,
  phone: string,
): Promise<void> {
  const cleanName = displayName.trim();
  const cleanPhone = phone.trim();
  if (cleanName.length < 1 || cleanName.length > VALIDATION_LIMITS.displayNameMax) {
    throw new Error('Display name must be between 1 and 80 characters.');
  }
  if (cleanPhone !== '' && !isValidBdPhone(cleanPhone)) {
    throw new Error('Phone must be a valid 11-digit Bangladesh mobile number (01XXXXXXXXX).');
  }
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: cleanName,
      phone: cleanPhone,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

// ---------------------------------------------------------------------------
// Customer Saved Bangladesh Addresses (Single Default Invariant)
// ---------------------------------------------------------------------------
export async function fetchUserAddresses(uid: string): Promise<Address[]> {
  const path = `users/${uid}/addresses`;
  try {
    const q = query(collection(db, 'users', uid, 'addresses'), limit(30));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<Address, 'id'>) }))
      .sort((a, b) => Number(b.isDefault) - Number(a.isDefault));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveUserAddress(
  uid: string,
  input: AddressInput,
  existingAddressId?: string,
): Promise<string> {
  const colPath = `users/${uid}/addresses`;
  try {
    const existingList = await fetchUserAddresses(uid);
    const shouldBeDefault = input.isDefault || existingList.length === 0;
    const addressId = existingAddressId || doc(collection(db, 'users', uid, 'addresses')).id;

    const batch = writeBatch(db);

    if (shouldBeDefault) {
      for (const addr of existingList) {
        if (addr.id !== addressId && addr.isDefault) {
          batch.update(doc(db, 'users', uid, 'addresses', addr.id), {
            isDefault: false,
            updatedAt: serverTimestamp(),
          });
        }
      }
    }

    const ref = doc(db, 'users', uid, 'addresses', addressId);
    const cleaned = {
      userId: uid,
      label: input.label.trim().slice(0, VALIDATION_LIMITS.labelMax),
      recipientName: input.recipientName.trim().slice(0, VALIDATION_LIMITS.recipientMax),
      phone: input.phone.trim(),
      division: input.division.trim().slice(0, VALIDATION_LIMITS.divisionMax),
      district: input.district.trim().slice(0, VALIDATION_LIMITS.districtMax),
      area: input.area.trim().slice(0, VALIDATION_LIMITS.areaMax),
      fullAddress: input.fullAddress.trim().slice(0, VALIDATION_LIMITS.fullAddressMax),
      deliveryNote: input.deliveryNote.trim().slice(0, VALIDATION_LIMITS.deliveryNoteMax),
      isDefault: shouldBeDefault,
      updatedAt: serverTimestamp(),
    };

    if (existingAddressId) {
      const { userId: _ignored, ...updateFields } = cleaned;
      void _ignored;
      batch.update(ref, updateFields);
    } else {
      batch.set(ref, { ...cleaned, createdAt: serverTimestamp() });
    }

    await batch.commit();
    return addressId;
  } catch (error) {
    handleFirestoreError(
      error,
      existingAddressId ? OperationType.UPDATE : OperationType.CREATE,
      colPath,
    );
  }
}

export async function deleteUserAddress(uid: string, addressId: string): Promise<void> {
  const path = `users/${uid}/addresses/${addressId}`;
  try {
    const all = await fetchUserAddresses(uid);
    const target = all.find((a) => a.id === addressId);
    if (!target) return;

    const batch = writeBatch(db);
    batch.delete(doc(db, 'users', uid, 'addresses', addressId));

    // Safe default reassignment when deleting the current default address.
    if (target.isDefault) {
      const fallback = all.find((a) => a.id !== addressId);
      if (fallback) {
        batch.update(doc(db, 'users', uid, 'addresses', fallback.id), {
          isDefault: true,
          updatedAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// Authenticated Customer Cart Subcollection
// ---------------------------------------------------------------------------
export async function fetchUserCart(uid: string): Promise<CartEntry[]> {
  const path = `users/${uid}/cart`;
  try {
    const q = query(collection(db, 'users', uid, 'cart'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as CartEntry);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function upsertUserCartItem(
  uid: string,
  productId: string,
  quantity: number,
): Promise<void> {
  const safeQty = Math.min(Math.max(Math.floor(quantity), 1), VALIDATION_LIMITS.maxQtyPerItem);
  const path = `users/${uid}/cart/${productId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'cart', productId), {
      productId,
      quantity: safeQty,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeUserCartItem(uid: string, productId: string): Promise<void> {
  const path = `users/${uid}/cart/${productId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'cart', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// Transactional Order Placement & Cancellation (Stock Safe)
// ---------------------------------------------------------------------------
export async function placeCodOrder(params: {
  userId: string;
  customerName: string;
  customerEmail: string;
  addressId: string;
  cartItems: CartEntry[];
}): Promise<Order> {
  const { userId, customerName, customerEmail, addressId, cartItems } = params;

  if (cartItems.length === 0) {
    throw new Error('Your cart is empty.');
  }

  const orderId = doc(collection(db, 'orders')).id;
  const orderNumber = generateOrderNumber();

  // Preload delivery zones for authoritative zone matching inside transaction
  const zones = await fetchDeliveryZones();

  try {
    return await runTransaction(db, async (tx) => {
      // 1. ALL READS FIRST (Firestore transaction requirement)
      const addressRef = doc(db, 'users', userId, 'addresses', addressId);
      const addressSnap = await tx.get(addressRef);
      if (!addressSnap.exists()) {
        throw new Error('Selected delivery address was not found.');
      }
      const address = addressSnap.data() as Omit<Address, 'id'>;
      if (address.userId !== userId) {
        throw new Error('You do not have permission to use this address.');
      }
      if (!isValidBdPhone(address.phone)) {
        throw new Error('Address phone number must be a valid Bangladesh mobile number.');
      }

      const settingsRef = doc(db, 'storeConfig', 'delivery');
      const settingsSnap = await tx.get(settingsRef);
      const settings: DeliverySettings = settingsSnap.exists()
        ? (settingsSnap.data() as DeliverySettings)
        : DEFAULT_DELIVERY_SETTINGS;

      const productSnaps = await Promise.all(
        cartItems.map(async (entry) => {
          const ref = doc(db, 'products', entry.productId);
          const snap = await tx.get(ref);
          return { entry, ref, snap };
        }),
      );

      // 2. VERIFY STOCK & RECALCULATE TOTALS STRICTLY FROM DB PRICES
      let subtotal = 0;
      let itemsCount = 0;
      const verifiedItems: Array<{
        productId: string;
        productTitle: string;
        productSlug: string;
        productImage: string;
        unitPrice: number;
        quantity: number;
        lineTotal: number;
        newStock: number;
        productRef: typeof productSnaps[number]['ref'];
      }> = [];

      for (const { entry, ref, snap } of productSnaps) {
        if (!snap.exists()) {
          throw new Error('One of the products in your cart is no longer available.');
        }
        const product = snap.data() as Omit<Product, 'id'>;
        if (!product.isActive) {
          throw new Error(`"${product.title}" is currently unavailable.`);
        }
        const qty = Math.floor(entry.quantity);
        if (qty < 1 || qty > VALIDATION_LIMITS.maxQtyPerItem) {
          throw new Error(`Invalid quantity for "${product.title}".`);
        }
        if (product.stock < qty) {
          throw new Error(
            `Only ${product.stock} unit(s) left in stock for "${product.title}".`,
          );
        }

        const lineTotal = product.price * qty;
        subtotal += lineTotal;
        itemsCount += qty;
        verifiedItems.push({
          productId: snap.id,
          productTitle: product.title,
          productSlug: product.slug,
          productImage: product.imageUrl,
          unitPrice: product.price,
          quantity: qty,
          lineTotal,
          newStock: product.stock - qty,
          productRef: ref,
        });
      }

      const delivery = calculateDeliveryCharge(
        subtotal,
        address.division,
        address.district,
        address.area,
        settings,
        zones,
      );
      const grandTotal = subtotal + delivery.deliveryCharge;

      const shippingAddress = {
        label: address.label,
        recipientName: address.recipientName,
        phone: address.phone,
        division: address.division,
        district: address.district,
        area: address.area,
        fullAddress: address.fullAddress,
        deliveryNote: address.deliveryNote,
      };

      // 3. ALL WRITES ATOMICALLY
      const orderRef = doc(db, 'orders', orderId);
      const orderData = {
        orderNumber,
        userId,
        customerName: customerName.trim().slice(0, 80) || address.recipientName,
        customerEmail: customerEmail.trim().slice(0, 120),
        paymentMethod: 'COD' as const,
        status: 'PENDING' as const,
        subtotal,
        deliveryCharge: delivery.deliveryCharge,
        deliveryZone: delivery.zone,
        grandTotal,
        itemsCount,
        shippingAddress,
        cancellationReason: '',
        cancelledBy: '' as const,
        cancelledAt: null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      tx.set(orderRef, orderData);

      for (const item of verifiedItems) {
        tx.set(doc(db, 'orders', orderId, 'items', item.productId), {
          orderId,
          productId: item.productId,
          productTitle: item.productTitle,
          productSlug: item.productSlug,
          productImage: item.productImage,
          unitPrice: item.unitPrice,
          quantity: item.quantity,
          lineTotal: item.lineTotal,
          createdAt: serverTimestamp(),
        });

        tx.update(item.productRef, {
          stock: item.newStock,
          lastOrderId: orderId,
          updatedAt: serverTimestamp(),
        });

        tx.delete(doc(db, 'users', userId, 'cart', item.productId));
      }

      return {
        id: orderId,
        ...orderData,
        items: verifiedItems.map((item) => ({
          id: item.productId,
          orderId,
          productId: item.productId,
          productTitle: item.productTitle,
          productSlug: item.productSlug,
          productImage: item.productImage,
          unitPrice: item.unitPrice,
          quantity: item.quantity,
          lineTotal: item.lineTotal,
        })),
      };
    });
  } catch (error) {
    if (error instanceof Error && !error.message.includes('Missing or insufficient permissions')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `orders/${orderId}`);
  }
}

export async function fetchOrderItems(orderId: string): Promise<OrderItem[]> {
  try {
    const q = query(collection(db, 'orders', orderId, 'items'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OrderItem, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `orders/${orderId}/items`);
  }
}

export async function fetchUserOrders(uid: string): Promise<Order[]> {
  try {
    const q = query(
      collection(db, 'orders'),
      where('userId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Order, 'id'>) }));
  } catch (error) {
    // Fallback without composite index requirement if index is still building
    try {
      const qFallback = query(collection(db, 'orders'), where('userId', '==', uid), limit(50));
      const snap = await getDocs(qFallback);
      const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Order, 'id'>) }));
      return list.sort((a, b) => {
        const ta = (a.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
        const tb = (b.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
        return tb - ta;
      });
    } catch (innerError) {
      handleFirestoreError(innerError, OperationType.LIST, 'orders');
    }
  }
}

export async function fetchOrderByIdWithItems(orderId: string): Promise<Order | null> {
  try {
    const snap = await getDoc(doc(db, 'orders', orderId));
    if (!snap.exists()) return null;
    const items = await fetchOrderItems(orderId);
    return { id: snap.id, ...(snap.data() as Omit<Order, 'id'>), items };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `orders/${orderId}`);
  }
}

export async function cancelOrderWithStockRestore(params: {
  orderId: string;
  actor: 'CUSTOMER' | 'ADMIN';
  actorUid: string;
  reason: string;
}): Promise<void> {
  const { orderId, actor, actorUid, reason } = params;
  const cleanReason = reason.trim();
  if (
    cleanReason.length < VALIDATION_LIMITS.cancellationReasonMin ||
    cleanReason.length > VALIDATION_LIMITS.cancellationReasonMax
  ) {
    throw new Error('Please provide a cancellation reason (at least 3 characters).');
  }

  const orderItems = await fetchOrderItems(orderId);

  try {
    await runTransaction(db, async (tx) => {
      const orderRef = doc(db, 'orders', orderId);
      const orderSnap = await tx.get(orderRef);
      if (!orderSnap.exists()) {
        throw new Error('Order not found.');
      }

      const order = orderSnap.data() as Omit<Order, 'id'>;

      if (order.status === 'CANCELLED') {
        throw new Error('This order has already been cancelled.');
      }
      if (actor === 'CUSTOMER') {
        if (order.userId !== actorUid) {
          throw new Error('You can only cancel your own orders.');
        }
        if (!canCustomerCancelOrder(order.status)) {
          throw new Error(
            'Confirmed, packed, shipped, or delivered orders cannot be cancelled online. Please contact support.',
          );
        }
      } else if (!canAdminCancelOrder(order.status)) {
        throw new Error('Delivered or already-cancelled orders cannot be cancelled.');
      }

      const productSnaps = await Promise.all(
        orderItems.map(async (item) => {
          const ref = doc(db, 'products', item.productId);
          const snap = await tx.get(ref);
          return { item, ref, snap };
        }),
      );

      tx.update(orderRef, {
        status: 'CANCELLED',
        cancellationReason: cleanReason,
        cancelledBy: actor,
        cancelledAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      for (const { item, ref, snap } of productSnaps) {
        if (!snap.exists()) continue;
        const product = snap.data() as Omit<Product, 'id'>;
        tx.update(ref, {
          stock: product.stock + item.quantity,
          lastOrderId: orderId,
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    if (error instanceof Error && !error.message.includes('Missing or insufficient permissions')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
  }
}

// ---------------------------------------------------------------------------
// Admin Operations (Protected by Firestore Security Rules)
// ---------------------------------------------------------------------------
export async function fetchAllOrdersAdmin(): Promise<Order[]> {
  try {
    const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Order, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'orders');
  }
}

export async function fetchAllCustomersAdmin(): Promise<UserProfile[]> {
  try {
    const q = query(collection(db, 'users'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

export async function updateOrderStatusAdmin(
  orderId: string,
  status: Exclude<OrderStatus, 'CANCELLED'>,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status,
      cancelledBy: '',
      cancelledAt: null,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
  }
}

export async function saveCategoryAdmin(
  input: {
    name: string;
    description: string;
    imageUrl: string;
    displayOrder: number;
    isActive: boolean;
  },
  existingId?: string,
): Promise<void> {
  const name = input.name.trim();
  const slug = slugify(name);
  if (name.length < 2 || !slug) throw new Error('Category name must be at least 2 characters.');
  if (!isValidSafeImageUrl(input.imageUrl)) {
    throw new Error('Image URL must be blank, a generated local asset, or an https URL.');
  }

  const id = existingId || `cat-${slug}`;
  const path = `categories/${id}`;
  try {
    const ref = doc(db, 'categories', id);
    const payload = {
      name: name.slice(0, VALIDATION_LIMITS.categoryNameMax),
      slug: slug.slice(0, 60),
      description: input.description.trim().slice(0, VALIDATION_LIMITS.categoryDescMax),
      imageUrl: input.imageUrl.trim(),
      displayOrder: Math.max(0, Math.min(999, Math.floor(input.displayOrder))),
      isActive: input.isActive,
      updatedAt: serverTimestamp(),
    };
    if (existingId) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
    }
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteCategoryAdmin(categoryId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'categories', categoryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `categories/${categoryId}`);
  }
}

export async function saveProductAdmin(
  input: {
    title: string;
    sku: string;
    categoryId: string;
    categoryName: string;
    description: string;
    price: number;
    stock: number;
    imageUrl: string;
    featured: boolean;
    isActive: boolean;
  },
  existingId?: string,
): Promise<void> {
  const title = input.title.trim();
  const slug = slugify(title);
  if (title.length < 2 || !slug) throw new Error('Product title must be at least 2 characters.');
  if (input.description.trim().length < VALIDATION_LIMITS.productDescMin) {
    throw new Error('Product description must be at least 10 characters.');
  }
  if (!Number.isFinite(input.price) || input.price <= 0) {
    throw new Error('Price must be greater than 0 BDT.');
  }
  if (!Number.isFinite(input.stock) || input.stock < 0) {
    throw new Error('Stock must be 0 or higher.');
  }
  if (!isValidSafeImageUrl(input.imageUrl)) {
    throw new Error('Image URL must be blank, a generated local asset, or an https URL.');
  }

  const id = existingId || `prod-${slug}-${Date.now().toString(36).slice(-4)}`;
  const path = `products/${id}`;
  try {
    const ref = doc(db, 'products', id);
    const payload = {
      title: title.slice(0, VALIDATION_LIMITS.productTitleMax),
      slug,
      sku: input.sku.trim().slice(0, VALIDATION_LIMITS.skuMax),
      categoryId: input.categoryId,
      categoryName: input.categoryName.slice(0, VALIDATION_LIMITS.categoryNameMax),
      description: input.description.trim().slice(0, VALIDATION_LIMITS.productDescMax),
      price: Math.round(input.price),
      stock: Math.floor(input.stock),
      imageUrl: input.imageUrl.trim(),
      featured: input.featured,
      isActive: input.isActive,
      lastOrderId: '',
      updatedAt: serverTimestamp(),
    };
    if (existingId) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
    }
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function updateProductStockAdmin(productId: string, stock: number): Promise<void> {
  if (!Number.isFinite(stock) || stock < 0) {
    throw new Error('Stock must be 0 or higher.');
  }
  try {
    await updateDoc(doc(db, 'products', productId), {
      stock: Math.floor(stock),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `products/${productId}`);
  }
}

export async function deleteProductAdmin(productId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `products/${productId}`);
  }
}

export async function saveDeliverySettingsAdmin(input: {
  insideDhakaFee: number;
  outsideDhakaFee: number;
  freeDeliveryThreshold: number;
}): Promise<void> {
  try {
    await setDoc(doc(db, 'storeConfig', 'delivery'), {
      insideDhakaFee: Math.max(0, Math.round(input.insideDhakaFee)),
      outsideDhakaFee: Math.max(0, Math.round(input.outsideDhakaFee)),
      freeDeliveryThreshold: Math.max(0, Math.round(input.freeDeliveryThreshold)),
      currency: 'BDT',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'storeConfig/delivery');
  }
}

export async function saveDeliveryZoneAdmin(
  input: {
    division: string;
    district: string;
    area: string;
    isInsideDhaka: boolean;
    isActive: boolean;
  },
  existingId?: string,
): Promise<void> {
  const slug = slugify(`${input.division}-${input.district}-${input.area}`).slice(0, 80);
  const id = existingId || `zone-${slug}`;
  try {
    const ref = doc(db, 'deliveryZones', id);
    const payload = {
      division: input.division.trim().slice(0, 40),
      district: input.district.trim().slice(0, 60),
      area: input.area.trim().slice(0, 80),
      isInsideDhaka: input.isInsideDhaka,
      isActive: input.isActive,
      updatedAt: serverTimestamp(),
    };
    if (existingId) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(
      error,
      existingId ? OperationType.UPDATE : OperationType.CREATE,
      `deliveryZones/${id}`,
    );
  }
}

export async function deleteDeliveryZoneAdmin(zoneId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'deliveryZones', zoneId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `deliveryZones/${zoneId}`);
  }
}

/**
 * Explicit Admin-triggered one-time seeding for starter catalog & BD zones.
 * Never called automatically on component mount.
 */
export async function seedStarterCatalogAdmin(): Promise<{
  categories: number;
  products: number;
  zones: number;
}> {
  try {
    const batch1 = writeBatch(db);
    for (const cat of STARTER_CATEGORIES) {
      batch1.set(doc(db, 'categories', cat.id), {
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
        imageUrl: cat.imageUrl,
        displayOrder: cat.displayOrder,
        isActive: cat.isActive,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    batch1.set(doc(db, 'storeConfig', 'delivery'), {
      ...DEFAULT_DELIVERY_SETTINGS,
      updatedAt: serverTimestamp(),
    });
    await batch1.commit();

    const batch2 = writeBatch(db);
    for (const prod of STARTER_PRODUCTS) {
      batch2.set(doc(db, 'products', prod.id), {
        title: prod.title,
        slug: prod.slug,
        sku: prod.sku,
        categoryId: prod.categoryId,
        categoryName: prod.categoryName,
        description: prod.description,
        price: prod.price,
        stock: prod.stock,
        imageUrl: prod.imageUrl,
        featured: prod.featured,
        isActive: prod.isActive,
        lastOrderId: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch2.commit();

    const zones = buildDefaultDeliveryZones();
    const batch3 = writeBatch(db);
    for (const zone of zones) {
      batch3.set(doc(db, 'deliveryZones', zone.id), {
        division: zone.division,
        district: zone.district,
        area: zone.area,
        isInsideDhaka: zone.isInsideDhaka,
        isActive: zone.isActive,
        updatedAt: serverTimestamp(),
      });
    }
    await batch3.commit();

    return {
      categories: STARTER_CATEGORIES.length,
      products: STARTER_PRODUCTS.length,
      zones: zones.length,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seedStarterCatalogAdmin');
  }
}
