# Project Alpha — Requirements & Planning Blueprint

> **Status:** Phase 01 — COMPLETE (Approved Project Baseline) | Active: Phase 02  
> **Target Market:** Bangladesh  
> **Currency:** Bangladeshi Taka — BDT (`৳`)  
> **Design Direction:** Minimalist Premium  
> **Language:** Version 1: English UI | Future: Bangla + English support

---

## 1. Project Overview & Team

Project Alpha is a full-stack, mobile-friendly general e-commerce web application built for customers in Bangladesh. It is designed both as a real-world store and as a structured learning project following a 23-phase roadmap.

| Role | Responsibility | Environment |
| :--- | :--- | :--- |
| **Member 1 — Frontend Lead** | UI layout, responsive design, React components, routing, client-side state & API integration | Windows 11, VS Code |
| **Member 2 — Backend Lead** | Express REST API, PostgreSQL schema, Prisma ORM, authentication, transactions & security | Windows 11, VS Code |

---

## 2. Technology Stack

- **Frontend:** HTML5, CSS3, JavaScript, React, TypeScript, Tailwind CSS, React Router
- **Backend:** Node.js, Express.js, TypeScript
- **Database:** PostgreSQL, Prisma ORM
- **Architecture & Tooling:** REST API, Git, GitHub, VS Code

> Any additional library or service must be justified and approved by the team before adoption.

---

## 3. Initial Product Categories (Version 1)

1. Electronics
2. Fashion
3. Home & Living
4. Beauty & Personal Care
5. Accessories
6. Sports & Lifestyle

Admin can create, edit, and deactivate categories later.

---

## 4. Feature Roadmap (MVP vs. Future Features)

All 18 customer features and 10 admin features remain in the complete roadmap and are delivered in stages.

### 4.1 Customer Features

| # | Feature | Stage | Notes |
| :- | :--- | :--- | :--- |
| 1 | Homepage | MVP | Hero, featured/latest products, category highlights |
| 2 | Product listing | MVP | Responsive product grid |
| 3 | Product details | MVP | Images, price in `৳`, description, stock status |
| 4 | Product search | MVP | Search products by keyword |
| 5 | Category filtering | MVP | Filter by the 6 starter (and Admin-managed) categories |
| 6 | Sorting | MVP | Sort by price / newest (basic sorting in MVP; expanded later) |
| 7 | Shopping cart | MVP | Add, update quantity, remove items, subtotal preview |
| 8 | Customer registration | MVP | Public signup creates `CUSTOMER` accounts only |
| 9 | Customer login and logout | MVP | Required before placing an order |
| 10 | Checkout | MVP | Login required (no guest checkout in MVP) |
| 11 | Bangladesh address system | MVP | Division, District, Area, Full Address + saved addresses |
| 12 | Delivery charge calculation | MVP | Configurable Inside/Outside Dhaka & free threshold |
| 13 | Cash on Delivery (COD) | MVP | Primary payment method in Version 1 |
| 14 | Order history | MVP | Customer views only their own past & active orders |
| 15 | Order tracking | MVP / Expanded | Status timeline in MVP; enhanced tracking later |
| 16 | Customer profile | MVP | Manage account details and saved addresses |
| 17 | Product reviews | Future | Post-MVP enhancement for verified/logged-in shoppers |
| 18 | Contact page | Future / Planned | Support inquiries & cancellation contact instructions |

### 4.2 Admin Features

| # | Feature | Stage | Notes |
| :- | :--- | :--- | :--- |
| 1 | Secure admin authentication | MVP | `ADMIN` accounts created via backend seed/CLI only |
| 2 | Admin dashboard | MVP | Basic summary cards (orders, revenue, customers, low stock) |
| 3 | Product CRUD | MVP | Create, read, update, deactivate/delete products |
| 4 | Category management | MVP | Create, edit, activate/deactivate categories |
| 5 | Order management | MVP | View orders, filter by status, cancel eligible orders |
| 6 | Customer management | MVP | View customer list & order history (never password hashes) |
| 7 | Inventory management | MVP (Basic) / Future (Advanced) | Stock tracking & low-stock alerts expanded post-MVP |
| 8 | Stock updates | MVP | Manual updates + transactional deduction/restoration |
| 9 | Sales reports | Future | Advanced analytics and exportable reports |
| 10 | Order status management | MVP | Controlled transitions + cancellation reason/timestamp |

### 4.3 Payments Roadmap

- **Version 1 (MVP):** Cash on Delivery (COD) only.
- **Phase 20:** Online payment gateway integration in **sandbox mode** first before any live payment launch. Never commit real payment credentials or run live charges during development.

---

## 5. Bangladesh Address & Saved Address Rules

### 5.1 Address Fields
Every Bangladesh delivery address includes:
- **Label** (e.g., `Home`, `Office`, or custom label)
- **Recipient Full Name**
- **Bangladesh Mobile Phone Number** (validated format, e.g. `01XXXXXXXXX`)
- **Division** (one of the 8 divisions of Bangladesh)
- **District**
- **Area / Thana**
- **Full Address** (House/Flat, Road, Block, nearby landmark)
- **Delivery Note** *(optional, e.g., "Call before delivery")*
- **Is Default** (boolean flag)

### 5.2 Multiple Saved Addresses Rules
- Customers must be logged in to save and manage addresses.
- Each customer can save **multiple** delivery addresses with labels (`Home`, `Office`, or custom).
- Customers can **add, edit, and delete** their own addresses only.
- Customers can mark **exactly one** address as their default at any time.
- When a customer deletes their current default address, the system safely clears or reassigns the default flag (for example, promoting another saved address if one exists, or leaving none if the list is empty) inside a safe update flow.
- Customers can **never** view, edit, or delete another customer's addresses.

---

## 6. Bangladesh Delivery Charge Rules

### 6.1 Initial Configurable Values
> These are starter values stored in the database (configurable by Admin without editing code).

| Rule | Initial Value | Definition |
| :--- | :--- | :--- |
| **Inside Dhaka** | `৳60` | **Designated Dhaka City delivery areas only.** Suburbs such as Savar, Keraniganj, and Dhamrai are **not** automatically Inside Dhaka. |
| **Outside Dhaka** | `৳120` | All areas outside the designated Dhaka City zone. |
| **Free Delivery Threshold** | `৳3000` | Applies to **both** Inside Dhaka and Outside Dhaka when `product subtotal >= ৳3000`. |

- Admin can edit all three numeric settings and assign/reassign which areas belong to the Inside Dhaka zone.
- The free-delivery threshold is always evaluated using the **product subtotal before delivery charges and any future discounts**.

### 6.2 Backend Calculation Order
1. Fetch current product prices from the database *(never trust prices sent by the browser)*.
2. Calculate `subtotal = sum(unitPrice × quantity)`.
3. If `subtotal >= freeDeliveryThreshold` (`৳3000`), set `deliveryCharge = 0`.
4. Otherwise, determine whether the selected Area belongs to the designated Inside Dhaka zone (`৳60`) or Outside Dhaka (`৳120`).
5. Calculate `grandTotal = subtotal + deliveryCharge`.
6. Save **snapshots** of every item's `unitPrice`, the applied `deliveryCharge`, the `deliveryZone`, and the shipping address into the order record so future Admin changes never alter historical orders.

---

## 7. Order Lifecycle, COD & Cancellation Policy

### 7.1 Order Statuses
- `PENDING` — Order placed; awaiting confirmation
- `CONFIRMED` — Order verified by store/Admin
- `PACKED` — Items packed and ready for courier handover
- `SHIPPED` — Handed to courier / out for delivery
- `DELIVERED` — Parcel received and cash collected (COD)
- `CANCELLED` — Order cancelled (with reason and timestamp)

### 7.2 Cancellation & Stock Restoration Rules
- **Customers** can cancel their own order **only** while status is `PENDING`.
- Once an order becomes **`CONFIRMED`**, customers must contact support/Admin to request cancellation.
- Orders in **`PACKED`** or **`SHIPPED`** status cannot be cancelled directly by customers.
- **Admin** can manage cancellations according to order status and store policy.
- Every cancellation stores:
  - `cancelledAt` timestamp
  - `cancellationReason`
  - Who cancelled it (customer vs. Admin, recorded during backend implementation)

### 7.3 Transactional Stock Protection
Both order placement and order cancellation must run inside a **database transaction**:
- **On Order Creation:** Verify stock is sufficient for all items, create the order + order items (with snapshots), deduct stock, and clear the cart atomically. If any check fails, roll back everything.
- **On Cancellation (Customer or Admin):**
  1. Verify caller permission (owner `CUSTOMER` or `ADMIN`).
  2. Verify the order is in an eligible status (`PENDING` for customers; policy-eligible non-cancelled status for Admin).
  3. **Prevent duplicate cancellation and duplicate stock restoration** (e.g., conditional status update checking `status !== 'CANCELLED'` inside the transaction).
  4. Update status to `CANCELLED`, save cancellation timestamp and reason.
  5. Restore all ordered item quantities back to product stock in the same transaction.

---

## 8. Authentication, Roles & Permissions (RBAC)

### 8.1 Database Roles
Exactly **two** roles exist in the database:
- `CUSTOMER` — Assigned automatically to **all** public registrations.
- `ADMIN` — Created **only** via a secure backend seed script or controlled CLI process (never via public registration).

### 8.2 Permissions Matrix

| Action | Visitor (Logged Out) | `CUSTOMER` | `ADMIN` |
| :--- | :---: | :---: | :---: |
| Browse homepage, categories, products, search, filter, sort | Yes | Yes | Yes |
| Add/manage items in cart | Yes *(local)* | Yes | — |
| Register / Login / Logout | Yes | Yes | Yes |
| Manage **own** profile & saved addresses | No | Yes | Yes |
| Place COD order (Checkout) | No *(must log in)* | Yes | — |
| View **own** order history & tracking | No | Yes | — |
| Cancel **own** order while `PENDING` | No | Yes | — |
| Cancel another customer's order (eligible policy) | No | No | Yes |
| View other customers' orders or addresses | No | No | Yes |
| Access Admin Dashboard | No | No | Yes |
| Manage products, categories, stock | No | No | Yes |
| Manage delivery fees, threshold & Dhaka City areas | No | No | Yes |
| Update order statuses | No | No | Yes |

---

## 9. Core User Flows

### 9.1 Customer Discovery
`Homepage → Search / Category Filter / Sort → Product Listing → Product Details → Add to Cart`

### 9.2 Authentication
`Login / Register → Public signup assigns CUSTOMER → Backend verifies credentials → Redirect to previous page / Checkout → Logout clears session`

### 9.3 Cart to COD Order
`Cart → Proceed to Checkout → (Login if logged out) → Choose Saved Address or Add New BD Address → Preview Delivery Estimate & COD → Place Order → Backend Transaction (Verify Auth, Validate BD Phone & Address, Fetch DB Prices & Stock, Calculate Zone Fee & Total, Save Snapshots, Deduct Stock, Clear Cart) → Order Confirmation (PENDING)`

### 9.4 Order History & Cancellation
`Profile → Order History → Order Details & Status Timeline → Cancel Order (shown only if PENDING) → Enter Reason → Backend Transaction (Verify Ownership & PENDING, Prevent Double-Cancel, Set CANCELLED + Timestamp + Reason, Restore Stock)`

### 9.5 Admin Operations
`Admin Login → Dashboard → Categories / Products & Stock / Orders & Status / Delivery Rates & Dhaka City Areas / Customers (no password hashes)`

---

## 10. Security & Non-Functional Requirements

- **Backend Authorization Always:** Enforce authentication and role/ownership checks on every protected API route — never rely solely on hiding frontend buttons.
- **Data Ownership Isolation:** Customers can access only their own profile, saved addresses, cart, and orders.
- **Never Trust Frontend Totals:** Prices, delivery charges, discounts, user roles, and order statuses submitted by the client are never trusted blindly.
- **Sensitive Data Protection:** Never expose password hashes, secret tokens, or unrelated customer data in API responses.
- **Input Validation:** Validate all incoming requests on the backend (including Bangladesh mobile phone numbers, quantities `>= 1`, and address fields).
- **Environment Variables:** Store all secrets, database URLs, and keys in environment variables (never commit `.env` files to Git).
- **Error Handling:** Provide clear, safe error responses without leaking internal stack traces or secrets.
- **Responsive Design:** Mobile-friendly minimalist premium experience across phone, tablet, and desktop viewports.

---

## 11. GitHub Collaboration Rules

- **Branches:** `main` (protected/reviewed only), `develop`, `feature/frontend`, `feature/backend`, `feature/auth`, `feature/cart`, `feature/checkout`, `bugfix/...`
- Never push unreviewed changes directly to `main`.
- Use focused commits and pull requests for code review.
- Coordinate file ownership to avoid both members editing the same file simultaneously.

---

## 12. Master Phase Sequence

1. Phase 01: Requirements and project planning *(COMPLETE — Baseline Approved)*
2. Phase 02: Development environment and GitHub setup *(Current)*
3. Phase 03: HTML fundamentals
4. Phase 04: CSS fundamentals and responsive design
5. Phase 05: JavaScript fundamentals
6. Phase 06: UI/UX design and wireframes
7. Phase 07: React fundamentals
8. Phase 08: TypeScript fundamentals
9. Phase 09: React frontend architecture
10. Phase 10: Customer-facing frontend pages
11. Phase 11: Node.js and Express fundamentals
12. Phase 12: REST API development
13. Phase 13: PostgreSQL database design
14. Phase 14: Prisma ORM and migrations
15. Phase 15: Authentication and authorization
16. Phase 16: Frontend and backend integration
17. Phase 17: Shopping cart and checkout
18. Phase 18: Order and inventory management
19. Phase 19: Admin dashboard
20. Phase 20: Payment integration (sandbox first)
21. Phase 21: Testing and security
22. Phase 22: Deployment
23. Phase 23: Documentation and maintenance

---

## 13. Definition of Done (Per Task)

A task is complete only when:
- Code/documentation is implemented in the agreed files.
- Project runs without errors (when applicable).
- Expected behavior works and errors are handled cleanly.
- Responsive behavior is checked for UI tasks.
- Both developers understand the implementation.
- Changes are committed to Git on the proper branch.
- Documentation is updated when requirements or behavior change.
