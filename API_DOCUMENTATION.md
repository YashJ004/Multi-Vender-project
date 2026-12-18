# API Documentation

Base URL: `http://localhost:5000/api`  
Auth Header (for protected routes): `Authorization: Bearer <jwt_token>`

## 1. Authentication
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| POST | `/auth/register` | Public | Register a `customer` or `vendor` (admin cannot self-register) |
| POST | `/auth/login` | Public | Login and receive JWT + user profile |
| GET | `/auth/me` | Auth | Get currently authenticated user |

## 2. Products & Inventory
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| GET | `/products` | Public | List products (`?search=&category=&minPrice=&maxPrice=&sort=`) |
| GET | `/products/:id` | Public | Get product details |
| GET | `/products/vendor/mine` | Vendor | List only the logged-in vendor's products |
| POST | `/products` | Vendor | Create a new product |
| PUT | `/products/:id` | Vendor (owner) | Update owned product (403 if not owner) |
| DELETE | `/products/:id` | Vendor (owner) | Delete owned product (403 if not owner) |

## 3. Smart Cart
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| GET | `/cart` | Customer | Get cart with latest DB prices, subtotal, total, and stock warnings |
| POST | `/cart` | Customer | Add product `{ productId, quantity }` (prevents duplicates, validates stock) |
| PUT | `/cart/:productId` | Customer | Update item `{ quantity }` (must be >= 1 and <= stock) |
| DELETE | `/cart/:productId` | Customer | Remove a product from cart |
| DELETE | `/cart` | Customer | Clear entire cart |

## 4. Orders & Checkout
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| POST | `/orders/checkout` | Customer | Validate cart, use latest DB prices, atomically deduct stock, create `PENDING` order, clear cart |
| GET | `/orders/my-orders` | Customer | List logged-in customer's orders |
| GET | `/orders/vendor/orders` | Vendor | List orders containing the logged-in vendor's products |
| GET | `/orders/:id` | Owner / Vendor / Admin | Get single order details |
| PATCH | `/orders/:id/status` | Customer (cancel PENDING) / Vendor / Admin | Update status with strict transition validation & stock restoration on cancel |

## 5. Admin
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| GET | `/admin/dashboard` | Admin | Summary counts + all users, products, and orders |
