# Project Alpha — E-Commerce Platform (Bangladesh)

Project Alpha is a minimalist, mobile-friendly general e-commerce platform built for the Bangladesh market in **BDT (`৳`)**, featuring a customer storefront, shopping bag, Cash on Delivery (COD) checkout, multiple saved Bangladesh addresses, order tracking/cancellation, and a role-protected Admin Dashboard.

---

## Key Features Implemented

- **Customer Storefront:** Editorial homepage, searchable & sortable product listing, 6 starter categories (`Electronics`, `Fashion`, `Home & Living`, `Beauty & Personal Care`, `Accessories`, `Sports & Lifestyle`), product detail pages with live stock display.
- **Shopping Bag:** Guest cart preserved in `localStorage` and automatically synced to the customer's account on sign-in.
- **Authentication & Roles:** Google Sign-In with exact roles `CUSTOMER` and `ADMIN`. Public sign-in always creates `CUSTOMER` accounts only.
- **Bangladesh Address System:** Multiple labeled saved addresses (`Home`, `Office`, custom), single default per customer with safe reassignment on delete, cascading Division → District → Area selectors, and 11-digit mobile validation (`01XXXXXXXXX`).
- **Configurable Delivery Engine:** Inside designated Dhaka City areas (`৳60`), outside Dhaka including suburbs like Savar/Keraniganj/Dhamrai (`৳120`), and free delivery at product subtotal `>= ৳3,000` for both zones.
- **Transactional Checkout & Cancellation:** Atomic stock verification/deduction, immutable price & delivery snapshots, `PENDING`-only customer cancellation with reason/timestamp and automatic duplicate-safe stock restoration.
- **Admin Dashboard:** Overview KPIs, one-click starter catalog seeder, full Product CRUD + inline stock updates, Category CRUD, Order status transitions + Admin cancellation, configurable Delivery rates & zone assignments, and Customer directory (no password hashes).

---

## Running Locally on Windows 11 (VS Code)

```powershell
# 1. Install dependencies (if cloning fresh)
npm install

# 2. Start the development server on http://localhost:3000
npm run dev

# 3. Type-check TypeScript
npm run lint

# 4. Run business-rule unit tests
npx tsx --test tests/business-rules.test.ts

# 5. Audit Firestore security rules
npx eslint firestore.rules

# 6. Build for production
npm run build
```

---

## Initial Admin Setup

1. Open the app and click **Sign in** using the verified Admin account (`technovahellas@gmail.com`).
2. Visit **`/admin`** in the navigation bar.
3. Under **Overview**, click **Seed starter catalog** once to create the 6 categories, 10 BDT products, delivery settings (`৳60` / `৳120` / `৳3,000`), and Bangladesh delivery zones.

Additional `ADMIN` accounts must only be granted by adding their verified `uid` document inside the `/admins/{uid}` collection via a controlled console/CLI process. Public signup can never create an `ADMIN`.

---

## Documentation Index

- `/docs/REQUIREMENTS.md` — Approved Phase 01 baseline and 23-phase roadmap
- `/docs/ARCHITECTURE.md` — System architecture, security boundaries, and payment roadmap
- `/docs/GITHUB_WORKFLOW.md` — Safe two-developer branching and Pull Request guide
- `/security_spec.md` — Security invariants and adversarial test cases
- `/prisma/schema.prisma` — Reference PostgreSQL + Prisma ORM schema for local backend study
- `/firestore.rules` — Deployed hardened database security rules
