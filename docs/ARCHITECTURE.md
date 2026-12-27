# Project Alpha — Architecture & Security Guide

## 1. Frontend Architecture (`/src`)

- `src/main.tsx` — Mounts React into `index.html`.
- `src/App.tsx` — React Router routes wrapped in `ErrorBoundary`, `AuthProvider`, `StoreProvider`, and `CartProvider`.
- `src/types/ecommerce.ts` — Shared TypeScript interfaces matching `/firebase-blueprint.json`.
- `src/lib/`
  - `firebase.ts` — Firebase initialization (explicit `firestoreDatabaseId`), `signInWithPopup`, `handleFirestoreError`, and `testConnection`.
  - `bangladesh.ts` — 8 divisions, district/area tree, designated Dhaka City set (excluding Savar, Keraniganj, Dhamrai, Ashulia, Dohar, Nawabganj), and pure `calculateDeliveryCharge()`.
  - `validation.ts` — Mirrored validation limits, BD mobile regex, safe image URL checks, BDT formatter, order number generator, cancellation guards.
  - `seedData.ts` — Starter 6 categories, 10 curated products, default BD delivery zones.
- `src/services/storeService.ts` — All database reads, atomic transactions (`placeCodOrder`, `cancelOrderWithStockRestore`), single-default address batches, and Admin CRUD.
- `src/contexts/` — `AuthContext`, `StoreContext`, and `CartContext`.
- `src/components/` — `Layout`, `CartDrawer`, `ProductCard`, `ProductImage`, `AddressFormModal`, `OrderTimeline`, `ErrorBoundary`, plus `admin/` tab modules.
- `src/pages/` — `HomePage`, `ShopPage`, `CategoriesPage`, `ProductDetailPage`, `CartPage`, `CheckoutPage`, `LoginPage`, `AccountPage`, `OrdersPage`, `OrderDetailPage`, `AdminPage`.

## 2. Database & Runtime Security

In this hosted AI Studio environment, live persistence and authentication run on **Firebase Firestore + Firebase Authentication** with strict server-enforced rules in `/firestore.rules`:

- **Default Deny:** Unmatched paths reject all reads/writes.
- **Role Safety:** Public user creation forces `role: 'CUSTOMER'`. Only a verified Admin email (`email_verified == true`) or `/admins/{uid}` document grants `ADMIN`.
- **PII Isolation:** `/users/{uid}`, `/users/{uid}/addresses/*`, `/users/{uid}/cart/*`, and `/orders/*` are strictly isolated to the owning user or Admin.
- **Atomic Checkout & Cancellation:** Product stock updates by customers are rejected unless coupled inside the same transaction to creating a new `PENDING` order or cancelling their own `PENDING` order (`get` / `getAfter` + `request.time`).
- **Delivery Verification:** New orders verify `grandTotal == subtotal + deliveryCharge` and match `/storeConfig/delivery`.
- **Terminal Locking:** `CANCELLED` and `DELIVERED` orders cannot be cancelled again, blocking duplicate stock restoration.

## 3. PostgreSQL / Prisma Reference Path

For Member 2's local Windows 11 relational database learning phases (Phases 13–14), `/prisma/schema.prisma` contains a complete normalized PostgreSQL blueprint mirroring every entity, enum, constraint, and index.

## 4. Future Payment Roadmap (Phase 20)

Version 1 supports **Cash on Delivery (COD)** only. Future online gateway integration (e.g., SSLCommerz / bKash / Nagad) must start in **sandbox/test mode** using server-side secret environment variables before any live launch.
