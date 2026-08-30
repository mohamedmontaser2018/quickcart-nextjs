# QuickCart

A small, complete e-commerce app: product catalog, cart, and checkout, built with Next.js (App Router), Prisma, and **PostgreSQL**.

## Why this project

The interesting part of any cart/checkout system is what happens when two people try to buy the last unit of something at the same time. This project's core design decision lives in [`lib/checkout.js`](lib/checkout.js): stock is decremented with a guarded `UPDATE ... WHERE stock >= quantity` inside a Prisma interactive transaction, not a naive "read stock, then write." If the guarded update matches zero rows, the whole transaction throws and rolls back — including any stock already decremented for earlier line items in the same order. That means:

- No order is ever partially fulfilled (one item deducted, another rejected).
- Two concurrent checkouts racing for the same last unit can't both succeed.

This is covered directly by tests in [`__tests__/checkout.test.js`](__tests__/checkout.test.js), including a real concurrency test that fires two simultaneous checkouts at a product with a single unit of stock and asserts exactly one succeeds.

## Architecture

```
Next.js App Router
├── app/api/**/route.js   REST-style route handlers (auth, products, cart, orders)
├── app/**/page.js         React client pages (shop, cart, orders, login/register)
├── lib/checkout.js        Atomic cart → order transaction (the core business logic)
├── lib/auth.js            JWT signing/verification, password hashing, RBAC guard
└── prisma/schema.prisma   PostgreSQL schema (User, Product, CartItem, Order, OrderItem)
```

Auth is stateless JWT (not cookies/sessions) so the same API could later serve a mobile client, mirroring the pattern used in this portfolio's other projects.

## Setup

Requires a running PostgreSQL server.

```bash
npm install
cp .env.example .env        # edit DATABASE_URL / JWT_SECRET if needed
npx prisma db push          # create tables from schema.prisma
npm run seed                # sample products + an admin user (admin@quickcart.dev / admin12345)
npm run dev                 # http://localhost:3000
```

## Tests

Tests run against a **real PostgreSQL database** (`quickcart_test` by default, see `.env.test`) — not a mock — so the transaction/rollback guarantees above are verified against actual Postgres behavior, not simulated.

```bash
npx prisma db push --schema=prisma/schema.prisma  # ensure quickcart_test has the schema too
npm test
```

## API summary

| Method | Route | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | — | Create a customer account |
| POST | `/api/auth/login` | — | Get a JWT |
| GET | `/api/products` | — | List products (optional `?category=`) |
| GET | `/api/products/:slug` | — | Single product |
| POST | `/api/products` | admin | Create a product |
| GET | `/api/cart` | any | Current user's cart |
| POST | `/api/cart` | any | Add/update a cart line (upsert by product) |
| DELETE | `/api/cart/:productId` | any | Remove a cart line |
| POST | `/api/orders` | any | Checkout — atomic cart → order |
| GET | `/api/orders` | any | List your orders (admin sees all) |
| GET | `/api/orders/:id` | owner/admin | Order detail |

## Tech stack

Next.js 14 (App Router), React, Prisma, PostgreSQL, JWT (jsonwebtoken), bcryptjs, Jest.

## Project status

Portfolio/demo project: no HTTPS/CI setup included, and `JWT_SECRET` must be replaced via environment variable for any real deployment.
