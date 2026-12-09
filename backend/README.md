# Mini E-commerce Management System — Backend API

Backend REST API for **TECH4YOUTH Capstone Project 1: Mini E-commerce Management System**, built with **Node.js**, **Express.js**, **MySQL**, **`mysql2`** (raw parameterized SQL queries), **JWT**, **bcrypt**, and **Multer**.

## Features

- **Authentication & RBAC (`customer` / `admin`)**: Password hashing with `bcrypt`, stateless JWT tokens, profile viewing and updating.
- **Categories & Product Catalog**: Full CRUD for admins, public search (`LIKE`), category/price/stock filtering, sorting, pagination (`LIMIT` / `OFFSET`), and product image uploads via `multer`.
- **Shopping Cart**: Per-user persistent MySQL cart with stock validation, quantity updates, item removal, and live subtotal/total calculation.
- **Orders & Checkout**: Transactional checkout (`BEGIN` / `COMMIT` / `ROLLBACK`) with row locking (`FOR UPDATE`), stock decrement, price snapshots in `order_items`, order history, admin status updates (with automatic stock restoration on cancellation), and a sales summary endpoint (`COUNT`, `SUM`, `AVG`, `MIN`, `MAX`).

## Project Structure

```text
backend/
├── config.js               # Environment config and mysql2 connection pool
├── server.js               # Express app entry point and middleware registration
├── controllers/            # Request handlers & parameterized SQL queries
│   ├── authController.js
│   ├── categoryController.js
│   ├── productController.js
│   ├── cartController.js
│   └── orderController.js
├── middleware/             # Auth, role authorization, validation, upload, errors
│   ├── auth.js
│   ├── errorHandler.js
│   ├── upload.js
│   └── validate.js
├── routes/                 # Express routers
│   ├── authRoutes.js
│   ├── categoryRoutes.js
│   ├── productRoutes.js
│   ├── cartRoutes.js
│   └── orderRoutes.js
├── scripts/
│   └── initDb.js           # Creates schema and seeds demo data & users
├── sql/
│   ├── schema.sql          # 8 relational MySQL tables
│   └── seed.sql            # Roles, categories, and sample products
├── tests/
│   └── app.test.js         # Unit & HTTP route tests using node:test
├── utils/
│   └── slugify.js          # URL-safe slug generation
├── postman_collection.json # Ready-to-import Postman API collection
├── .env.example
└── package.json
```

## Database Schema (8 Tables)

1. `roles` — `customer`, `admin`
2. `users` — user accounts linked to `roles` (`role_id` FK)
3. `categories` — product categories
4. `products` — catalog items linked to `categories` and creator `users`
5. `carts` — 1-to-1 cart per user
6. `cart_items` — many-to-many items inside a cart
7. `orders` — customer orders with status lifecycle (`pending`, `processing`, `shipped`, `delivered`, `cancelled`)
8. `order_items` — line items with historical `product_name` and `unit_price` snapshots

## Getting Started

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment variables**

   Copy `.env.example` to `.env` and fill in your MySQL credentials and JWT secret:

   ```bash
   copy .env.example .env
   ```

3. **Initialize MySQL database & seed sample data**

   Ensure your MySQL server is running, then run:

   ```bash
   npm run db:init
   ```

   Demo credentials seeded by `db:init`:
   - **Admin**: `admin@shop.local` / `Admin123!`
   - **Customer**: `customer@shop.local` / `Customer123!`

4. **Run the server**

   ```bash
   npm run dev     # development with nodemon
   npm start       # production
   ```

5. **Run tests**

   ```bash
   npm test
   ```

## API Endpoints

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Server & MySQL health check |
| `POST` | `/api/auth/register` | Public | Register a new customer account |
| `POST` | `/api/auth/login` | Public | Log in and receive a JWT |
| `GET` | `/api/auth/me` | Auth | Get current user profile |
| `PATCH` | `/api/auth/me` | Auth | Update current user profile |
| `GET` | `/api/categories` | Public | List categories with product counts |
| `GET` | `/api/categories/:id` | Public | Get single category |
| `POST` | `/api/categories` | Admin | Create category |
| `PUT` | `/api/categories/:id` | Admin | Update category |
| `DELETE` | `/api/categories/:id` | Admin | Delete category (if empty) |
| `GET` | `/api/products` | Public | Search, filter, sort, paginate products |
| `GET` | `/api/products/:id` | Public | Get product by ID or slug |
| `POST` | `/api/products` | Admin | Create product (supports `image` upload) |
| `PUT` | `/api/products/:id` | Admin | Update product (supports `image` upload) |
| `DELETE` | `/api/products/:id` | Admin | Delete product |
| `GET` | `/api/cart` | Auth | View current user's cart |
| `POST` | `/api/cart/items` | Auth | Add product to cart |
| `PATCH` | `/api/cart/items/:itemId` | Auth | Update cart item quantity |
| `DELETE` | `/api/cart/items/:itemId` | Auth | Remove item from cart |
| `DELETE` | `/api/cart` | Auth | Clear cart |
| `POST` | `/api/orders` | Auth | Checkout cart into a new order |
| `GET` | `/api/orders/my` | Auth | List current user's orders |
| `GET` | `/api/orders/:id` | Owner / Admin | View order details & line items |
| `GET` | `/api/orders` | Admin | List/filter all orders |
| `PATCH` | `/api/orders/:id/status` | Admin | Update order status |
| `GET` | `/api/orders/summary` | Admin | Sales totals, top products, low stock |
