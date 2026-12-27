export type UserRole = 'CUSTOMER' | 'ADMIN';

export type OrderStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'PACKED'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'CANCELLED';

export type DeliveryZoneCode = 'INSIDE_DHAKA' | 'OUTSIDE_DHAKA' | 'FREE';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  phone: string;
  role: UserRole;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Address {
  id: string;
  userId: string;
  label: string;
  recipientName: string;
  phone: string;
  division: string;
  district: string;
  area: string;
  fullAddress: string;
  deliveryNote: string;
  isDefault: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type AddressInput = Omit<Address, 'id' | 'userId' | 'createdAt' | 'updatedAt'>;

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  displayOrder: number;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Product {
  id: string;
  title: string;
  slug: string;
  sku: string;
  categoryId: string;
  categoryName: string;
  description: string;
  price: number;
  stock: number;
  imageUrl: string;
  featured: boolean;
  isActive: boolean;
  lastOrderId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CartEntry {
  productId: string;
  quantity: number;
  updatedAt?: unknown;
}

export interface DeliverySettings {
  insideDhakaFee: number;
  outsideDhakaFee: number;
  freeDeliveryThreshold: number;
  currency: 'BDT';
  updatedAt?: unknown;
}

export interface DeliveryZone {
  id: string;
  division: string;
  district: string;
  area: string;
  isInsideDhaka: boolean;
  isActive: boolean;
  updatedAt?: unknown;
}

export interface ShippingAddressSnapshot {
  label: string;
  recipientName: string;
  phone: string;
  division: string;
  district: string;
  area: string;
  fullAddress: string;
  deliveryNote: string;
}

export interface OrderItem {
  id: string;
  orderId: string;
  productId: string;
  productTitle: string;
  productSlug: string;
  productImage: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  createdAt?: unknown;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  paymentMethod: 'COD';
  status: OrderStatus;
  subtotal: number;
  deliveryCharge: number;
  deliveryZone: DeliveryZoneCode;
  grandTotal: number;
  itemsCount: number;
  shippingAddress: ShippingAddressSnapshot;
  cancellationReason: string;
  cancelledBy: '' | 'CUSTOMER' | 'ADMIN';
  cancelledAt: unknown | null;
  createdAt?: unknown;
  updatedAt?: unknown;
  items?: OrderItem[];
}
