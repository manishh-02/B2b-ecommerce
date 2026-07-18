# TradeFlow Pro — Multi-Vendor B2B Wholesale Marketplace

## Project Overview
- **Name**: TradeFlow Pro
- **Goal**: Enterprise-grade multi-vendor B2B wholesale marketplace platform with RBAC, GST invoicing, bulk pricing, and vendor analytics
- **Stack**: Hono + TypeScript + Cloudflare Pages/Workers + D1 Database + TailwindCSS + Chart.js

## Live Demo
- **URL**: https://3000-iahldn0muqlqod7qk3s5a-5185f4aa.sandbox.novita.ai

### Demo Accounts (password: `password123`)
| Role | Email | Description |
|------|-------|-------------|
| Admin | admin@b2bmarket.in | Full platform access |
| Vendor | rajesh@techcorp.in | TechCorp vendor dashboard |
| Buyer | amit@retailmax.in | RetailMax buyer view |

## Features

### Completed
- **RBAC Authentication** — Role-based access control (Admin/Vendor/Buyer)
- **Landing Page** — Dark-themed SaaS landing with glassmorphism, animated orbs, gradient text
- **Login/Register** — Role selection, vendor-specific fields, demo login buttons
- **Dashboard** — Real-time stats with 8 KPI cards, low stock alerts
- **Vendor Management** — Full CRUD, analytics, ratings, revenue tracking
- **Product Catalog** — Products with categories, bulk pricing tiers, inventory sync
- **Bulk Pricing Engine** — Tiered pricing with automatic discount calculation
- **RFQ System** — Request for Quotation lifecycle with multi-vendor quoting
- **Order Processing** — Bulk orders with auto-pricing from pricing engine
- **Shipment Tracking** — Real-time tracking with carrier events timeline
- **GST Invoice Generation** — Full GST-compliant invoices (CGST/SGST for intra-state, IGST for inter-state)
- **Invoice Printing** — Print-ready GST invoice with HSN codes, tax breakdown
- **Payment Recording** — Partial/full payment tracking on invoices
- **Vendor Analytics** — Revenue by vendor, order status, top buyers charts
- **Inventory Management** — Stock levels, movement logs, reorder alerts
- **Global Search** — Cross-module search (products, vendors, orders)
- **User Management** — Admin-only RBAC user list with role badges
- **Logout** — Session cleanup with redirect to landing

### Architecture
```
Frontend (SPA)          Backend (Hono Workers)       Database (D1)
┌──────────────┐       ┌────────────────────┐       ┌─────────────┐
│ Landing Page │       │ /api/auth/*        │       │ vendors     │
│ Login/Register│◄─────►│ /api/vendors/*     │◄─────►│ products    │
│ Dashboard    │       │ /api/products/*    │       │ orders      │
│ Module Views │       │ /api/rfqs/*        │       │ invoices    │
│              │       │ /api/orders/*      │       │ shipments   │
│              │       │ /api/shipments/*   │       │ users       │
│              │       │ /api/invoices/*    │       │ sessions    │
│              │       │ /api/analytics/*   │       │ rfqs        │
└──────────────┘       └────────────────────┘       └─────────────┘
```

## API Endpoints

### Auth (`/api/auth`)
| Method | Path | Description |
|--------|------|-------------|
| POST | /login | Email/password login, returns session_id |
| POST | /register | Create account with role selection |
| GET | /me | Validate session, get current user |
| POST | /logout | Destroy session |
| PUT | /profile | Update name/phone/avatar |
| PUT | /password | Change password |
| GET | /users | Admin-only: list all users |

### Vendors (`/api/vendors`)
| Method | Path | Description |
|--------|------|-------------|
| GET | / | List vendors (paginated, filterable) |
| GET | /:id | Get vendor details + stats |
| POST | / | Create vendor |
| PUT | /:id | Update vendor |
| GET | /:id/analytics | Vendor-specific analytics |

### Products (`/api/products`)
| Method | Path | Description |
|--------|------|-------------|
| GET | / | List products (paginated, filterable by vendor/category) |
| GET | /:id | Product details + bulk pricing tiers |
| GET | /:id/price?quantity=N | Calculate bulk price for quantity |
| POST | / | Create product |
| POST | /:id/bulk-pricing | Set bulk pricing tiers |
| POST | /:id/inventory | Inventory adjustment (restock/sale/adjustment) |

### RFQs (`/api/rfqs`)
| Method | Path | Description |
|--------|------|-------------|
| GET | / | List RFQs |
| GET | /:id | RFQ details + quotes |
| POST | / | Create new RFQ |
| POST | /:id/quotes | Submit quote to RFQ |
| PUT | /:id/status | Update RFQ status |

### Orders (`/api/orders`)
| Method | Path | Description |
|--------|------|-------------|
| GET | / | List orders |
| GET | /:id | Order details + items |
| POST | / | Create order (auto bulk pricing) |
| PUT | /:id/status | Update order/payment status |

### Shipments (`/api/shipments`)
| Method | Path | Description |
|--------|------|-------------|
| GET | / | List shipments |
| GET | /:id | Shipment + tracking events |
| POST | / | Create shipment for order |
| POST | /:id/events | Add tracking event |
| PUT | /:id/status | Update shipment status |

### Invoices (`/api/invoices`)
| Method | Path | Description |
|--------|------|-------------|
| GET | / | List invoices |
| GET | /:id | Full invoice with seller/buyer details |
| POST | /generate | Auto-generate GST invoice from order |
| PUT | /:id/payment | Record payment |

### Analytics (`/api/analytics`)
| Method | Path | Description |
|--------|------|-------------|
| GET | /dashboard | Overview stats (all KPIs) |
| GET | /revenue | Revenue by vendor, monthly trends |
| GET | /orders | Order status breakdown, top buyers |
| GET | /inventory | Stock value, category breakdown, movements |

## Data Models
- **Vendors** — Company profiles (manufacturer/distributor/retailer)
- **Products** — Full catalog with HSN codes, GST rates, stock
- **Bulk Pricing** — Tiered quantity-based discount rules
- **RFQs + Quotes** — Request for quotation lifecycle
- **Orders + Items** — Bulk orders with auto-calculated pricing
- **Shipments + Events** — Tracking with status timeline
- **Invoices + Items** — GST-compliant with CGST/SGST/IGST
- **Users + Sessions** — RBAC with admin/vendor/buyer roles
- **Inventory Log** — Stock movement audit trail
- **Audit Log** — User action tracking

## Development

```bash
# Install dependencies
npm install

# Reset DB (migrations + seed)
npm run db:reset

# Build
npm run build

# Run locally
npm run preview

# Deploy to Cloudflare Pages
npm run deploy
```

## Deployment
- **Platform**: Cloudflare Pages + Workers
- **Database**: Cloudflare D1 (SQLite)
- **Status**: Active (Development)
- **Last Updated**: 2026-07-18
