# Project Alpha — Firestore Security Specification

## 1. Data Invariants
1. Public signup creates `CUSTOMER` profiles only; `role` can never be self-escalated to `ADMIN`.
2. Users can read/write only their own profile, saved addresses, cart items, and orders.
3. Unauthenticated visitors can browse public catalog (`categories`, `products`, `storeConfig/delivery`, `deliveryZones`) but cannot create orders or read PII.
4. Orders always store `paymentMethod: 'COD'`, initial `status: 'PENDING'`, and `grandTotal == subtotal + deliveryCharge`.
5. Customers can cancel their own order **only** while `status == 'PENDING'`, saving `cancellationReason`, `cancelledBy: 'CUSTOMER'`, and `cancelledAt == request.time`.
6. Once an order is `CANCELLED`, it is terminal — preventing duplicate cancellation and duplicate stock restoration.
7. Customer product stock adjustments are permitted **only** inside the same atomic transaction that creates or cancels their own order (enforced via `getAfter` / `get`).
8. Only `ADMIN` can manage products, categories, delivery settings, delivery zones, order statuses beyond customer `PENDING` cancellation, and customer directories.
9. All timestamps (`createdAt`, `updatedAt`, `cancelledAt`) must match `request.time` (server time).
10. All document IDs are hardened (`^[a-zA-Z0-9_-]+$`, `<= 128` chars), and every string/list enforces explicit size bounds.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Role Escalation on Signup**: `POST /users/{uid}` with `{ role: "ADMIN" }`
2. **Self-Promote Role on Update**: `PATCH /users/{uid}` changing `role` from `"CUSTOMER"` to `"ADMIN"`
3. **Spoofed Email Admin**: Auth token with `email: "technovahellas@gmail.com"` and `email_verified: false` attempting admin write
4. **Cross-User Address Read**: Customer A reading `/users/{customerB}/addresses/{id}`
5. **Cross-User Order Read**: Customer A listing `/orders` without `where('userId', '==', customerA)`
6. **Shadow Field Injection**: Creating `/products/{id}` with extra field `{ secretFlag: true }`
7. **ID Poisoning**: Creating `/products/{1500-char-invalid-id}`
8. **Invalid BD Mobile Number**: Saving address with `{ phone: "123456" }`
9. **Tampered Grand Total**: Creating `/orders/{id}` with `subtotal: 1000, deliveryCharge: 60, grandTotal: 50`
10. **Cancel Confirmed Order**: Customer updating `/orders/{id}` from `CONFIRMED` to `CANCELLED`
11. **Duplicate Cancellation**: Second cancel attempt on already `CANCELLED` order
12. **Free Stock Manipulation**: Customer updating `/products/{id}` with `{ stock: 9999 }` without an atomic order cancellation transaction
