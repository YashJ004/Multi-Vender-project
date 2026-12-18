# Multi-Vendor Marketplace & Inventory Management System

A full-stack MERN (MongoDB, Express.js, React.js, Node.js) mini multi-vendor marketplace with role-based access control, smart cart validation, atomic inventory deduction to prevent overselling, and order lifecycle management.

## Tech Stack
- **Frontend:** React.js (Vite), Tailwind CSS, React Router, Axios, Lucide Icons
- **Backend:** Node.js, Express.js, MongoDB, Mongoose
- **Auth & Security:** JWT (JSON Web Tokens), bcryptjs password hashing, role-based middleware

## Project Structure
```text
multi-vendor-marketplace/
├── backend/
│   ├── src/
│   │   ├── config/db.js
│   │   ├── controllers/
│   │   │   ├── adminController.js
│   │   │   ├── authController.js
│   │   │   ├── cartController.js
│   │   │   ├── orderController.js
│   │   │   └── productController.js
│   │   ├── middleware/
│   │   │   ├── auth.js
│   │   │   └── errorHandler.js
│   │   ├── models/
│   │   │   ├── Cart.js
│   │   │   ├── Order.js
│   │   │   ├── Product.js
│   │   │   └── User.js
│   │   ├── routes/
│   │   │   ├── adminRoutes.js
│   │   │   ├── authRoutes.js
│   │   │   ├── cartRoutes.js
│   │   │   ├── orderRoutes.js
│   │   │   └── productRoutes.js
│   │   ├── seed.js
│   │   └── server.js
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/axios.js
│   │   ├── components/
│   │   │   ├── Navbar.jsx
│   │   │   ├── ProtectedRoute.jsx
│   │   │   └── StatusBadge.jsx
│   │   ├── context/
│   │   │   ├── AuthContext.jsx
│   │   │   └── CartContext.jsx
│   │   ├── pages/
│   │   │   ├── AdminDashboard.jsx
│   │   │   ├── CartPage.jsx
│   │   │   ├── CheckoutPage.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   ├── MyOrdersPage.jsx
│   │   │   ├── ProductDetailPage.jsx
│   │   │   ├── ProductListPage.jsx
│   │   │   ├── RegisterPage.jsx
│   │   │   └── VendorDashboard.jsx
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   └── vite.config.js
├── API_DOCUMENTATION.md
├── postman_collection.json
└── README.md
```

## Setup Instructions

### Prerequisites
- Node.js (v18+ recommended)
- MongoDB running locally (`mongodb://127.0.0.1:27017`) or a MongoDB Atlas connection string

### 1. Backend Setup
```bash
cd backend
npm install
```
Copy `.env.example` to `.env`:
```bash
# Windows PowerShell
Copy-Item .env.example .env

# macOS / Linux / Git Bash
cp .env.example .env
```
Edit `.env` if you are using MongoDB Atlas or a custom port:
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/multivendor_marketplace
JWT_SECRET=super_secret_jwt_key_change_in_production
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```
Seed sample users and products:
```bash
npm run seed
```
Start the backend server:
```bash
npm run dev
```

### 2. Frontend Setup
Open a new terminal in VS Code:
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

## Seeded Demo Accounts
| Role | Email | Password |
| :--- | :--- | :--- |
| Admin | `admin@market.com` | `password123` |
| Vendor 1 (TechHub) | `vendor1@market.com` | `password123` |
| Vendor 2 (HomeCraft) | `vendor2@market.com` | `password123` |
| Customer | `customer@market.com` | `password123` |

## MongoDB Schemas
- **User:** `name`, `email` (unique), `password` (bcrypt hashed), `role` (`customer` | `vendor` | `admin`), `storeName`
- **Product:** `name`, `description`, `price`, `stock`, `category`, `vendor` (ref `User`), `imageUrl`
- **Cart:** `user` (unique ref `User`), `items: [{ product (ref Product), quantity }]`
- **Order:** `customer` (ref `User`), `items: [{ product, vendor, name, priceAtPurchase, quantity, lineTotal }]`, `totalAmount`, `status` (`PENDING` | `CONFIRMED` | `SHIPPED` | `DELIVERED` | `CANCELLED`), `shippingAddress`, `statusHistory`

## Overselling Prevention
During `POST /api/orders/checkout`, stock is decremented using an atomic conditional MongoDB update:
```js
const updated = await Product.findOneAndUpdate(
  { _id: item.productId, stock: { $gte: item.quantity } },
  { $inc: { stock: -item.quantity } },
  { new: true }
);
```
Because MongoDB executes single-document writes atomically, two concurrent checkouts competing for the last unit cannot both match `stock >= quantity`. If any item in a multi-item order fails, all previously decremented items in that request are immediately rolled back with `$inc: { stock: +item.quantity }` before returning `409 Conflict`. This works safely even on a standalone local MongoDB instance (no replica set required).

## Order Status Transitions
- `PENDING` -> `CONFIRMED` or `CANCELLED`
- `CONFIRMED` -> `SHIPPED` or `CANCELLED`
- `SHIPPED` -> `DELIVERED`
- `DELIVERED` -> Terminal (no changes allowed)
- `CANCELLED` -> Terminal (no changes allowed)

Cancelling a `PENDING` or `CONFIRMED` order restores stock for every item atomically.

## Honest Notes on Scope / Incomplete Features
- **No real payment gateway:** Checkout creates a `PENDING` order directly without Stripe/Razorpay integration.
- **Image handling:** Products use URL strings rather than multipart file upload (e.g., Cloudinary/S3).
- **Multi-vendor sub-orders:** A single order can hold items from multiple vendors; any vendor with an item in the order can advance or cancel that order. Production systems typically split multi-vendor checkouts into per-vendor sub-orders.
- **Automated tests:** Manual testing via Postman/browser is included; automated Jest/Supertest race-condition tests are not yet added.
