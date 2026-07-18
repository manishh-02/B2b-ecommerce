-- Multi-Vendor B2B Wholesale Marketplace Schema
-- Vendors
CREATE TABLE IF NOT EXISTS vendors (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  company_name TEXT NOT NULL,
  vendor_type TEXT NOT NULL DEFAULT 'manufacturer' CHECK(vendor_type IN ('manufacturer','distributor','retailer')),
  contact_person TEXT,
  email TEXT UNIQUE,
  phone TEXT,
  gstin TEXT,
  pan_number TEXT,
  address_line1 TEXT,
  city TEXT,
  state TEXT,
  pincode TEXT,
  country TEXT DEFAULT 'India',
  rating REAL DEFAULT 4.0,
  total_orders INTEGER DEFAULT 0,
  total_revenue REAL DEFAULT 0,
  status TEXT DEFAULT 'active' CHECK(status IN ('active','inactive','suspended')),
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

-- Categories
CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  parent_id INTEGER,
  description TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (parent_id) REFERENCES categories(id)
);

-- Products
CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  sku TEXT UNIQUE NOT NULL,
  vendor_id INTEGER NOT NULL,
  category_id INTEGER,
  description TEXT,
  base_price REAL NOT NULL,
  unit TEXT DEFAULT 'piece',
  min_order_qty INTEGER DEFAULT 1,
  stock_quantity INTEGER DEFAULT 0,
  reorder_level INTEGER DEFAULT 10,
  hsn_code TEXT,
  gst_rate REAL DEFAULT 18,
  weight REAL,
  dimensions TEXT,
  status TEXT DEFAULT 'active' CHECK(status IN ('active','inactive','discontinued')),
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (vendor_id) REFERENCES vendors(id),
  FOREIGN KEY (category_id) REFERENCES categories(id)
);

-- Bulk Pricing
CREATE TABLE IF NOT EXISTS bulk_pricing (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL,
  min_qty INTEGER NOT NULL,
  max_qty INTEGER,
  price_per_unit REAL NOT NULL,
  discount_percent REAL DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

-- RFQs
CREATE TABLE IF NOT EXISTS rfqs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  rfq_number TEXT UNIQUE NOT NULL,
  buyer_vendor_id INTEGER,
  product_id INTEGER,
  product_name TEXT,
  quantity INTEGER NOT NULL,
  target_price REAL,
  requirements TEXT,
  delivery_date TEXT,
  status TEXT DEFAULT 'open' CHECK(status IN ('open','quoted','negotiating','accepted','rejected','expired')),
  expires_at TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (buyer_vendor_id) REFERENCES vendors(id),
  FOREIGN KEY (product_id) REFERENCES products(id)
);

-- RFQ Quotes
CREATE TABLE IF NOT EXISTS rfq_quotes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  rfq_id INTEGER NOT NULL,
  vendor_id INTEGER NOT NULL,
  quoted_price REAL NOT NULL,
  quantity INTEGER,
  delivery_days INTEGER,
  notes TEXT,
  status TEXT DEFAULT 'submitted' CHECK(status IN ('submitted','accepted','rejected','withdrawn')),
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (rfq_id) REFERENCES rfqs(id) ON DELETE CASCADE,
  FOREIGN KEY (vendor_id) REFERENCES vendors(id)
);

-- Orders
CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_number TEXT UNIQUE NOT NULL,
  buyer_vendor_id INTEGER,
  seller_vendor_id INTEGER,
  subtotal REAL DEFAULT 0,
  tax_amount REAL DEFAULT 0,
  shipping_amount REAL DEFAULT 0,
  total_amount REAL DEFAULT 0,
  order_status TEXT DEFAULT 'pending' CHECK(order_status IN ('pending','confirmed','processing','shipped','delivered','cancelled','returned')),
  payment_status TEXT DEFAULT 'unpaid' CHECK(payment_status IN ('unpaid','partial','paid','refunded')),
  shipping_address TEXT,
  billing_address TEXT,
  notes TEXT,
  order_date TEXT DEFAULT (datetime('now')),
  delivery_date TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (buyer_vendor_id) REFERENCES vendors(id),
  FOREIGN KEY (seller_vendor_id) REFERENCES vendors(id)
);

-- Order Items
CREATE TABLE IF NOT EXISTS order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL,
  product_id INTEGER NOT NULL,
  quantity INTEGER NOT NULL,
  unit_price REAL NOT NULL,
  discount_amount REAL DEFAULT 0,
  tax_rate REAL DEFAULT 18,
  tax_amount REAL DEFAULT 0,
  total_amount REAL DEFAULT 0,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id)
);

-- Shipments
CREATE TABLE IF NOT EXISTS shipments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  shipment_number TEXT UNIQUE NOT NULL,
  order_id INTEGER NOT NULL,
  carrier TEXT,
  tracking_number TEXT,
  origin_address TEXT,
  destination_address TEXT,
  estimated_delivery TEXT,
  actual_delivery TEXT,
  weight REAL,
  status TEXT DEFAULT 'preparing' CHECK(status IN ('preparing','picked_up','in_transit','out_for_delivery','delivered','failed','returned')),
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (order_id) REFERENCES orders(id)
);

-- Shipment Events
CREATE TABLE IF NOT EXISTS shipment_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  shipment_id INTEGER NOT NULL,
  event_type TEXT NOT NULL,
  description TEXT,
  location TEXT,
  event_date TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (shipment_id) REFERENCES shipments(id) ON DELETE CASCADE
);

-- Invoices
CREATE TABLE IF NOT EXISTS invoices (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  invoice_number TEXT UNIQUE NOT NULL,
  order_id INTEGER,
  seller_vendor_id INTEGER,
  buyer_vendor_id INTEGER,
  invoice_date TEXT DEFAULT (date('now')),
  due_date TEXT,
  subtotal REAL DEFAULT 0,
  cgst_amount REAL DEFAULT 0,
  sgst_amount REAL DEFAULT 0,
  igst_amount REAL DEFAULT 0,
  total_tax REAL DEFAULT 0,
  total_amount REAL DEFAULT 0,
  amount_paid REAL DEFAULT 0,
  balance_due REAL DEFAULT 0,
  payment_status TEXT DEFAULT 'unpaid' CHECK(payment_status IN ('unpaid','partial','paid','overdue')),
  place_of_supply TEXT,
  is_inter_state INTEGER DEFAULT 0,
  notes TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (order_id) REFERENCES orders(id),
  FOREIGN KEY (seller_vendor_id) REFERENCES vendors(id),
  FOREIGN KEY (buyer_vendor_id) REFERENCES vendors(id)
);

-- Invoice Items
CREATE TABLE IF NOT EXISTS invoice_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  invoice_id INTEGER NOT NULL,
  product_id INTEGER,
  description TEXT,
  hsn_code TEXT,
  quantity INTEGER,
  unit_price REAL,
  discount_amount REAL DEFAULT 0,
  taxable_amount REAL,
  gst_rate REAL DEFAULT 18,
  cgst_amount REAL DEFAULT 0,
  sgst_amount REAL DEFAULT 0,
  igst_amount REAL DEFAULT 0,
  total_amount REAL DEFAULT 0,
  FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id)
);

-- Inventory Log
CREATE TABLE IF NOT EXISTS inventory_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL,
  change_type TEXT NOT NULL CHECK(change_type IN ('restock','sale','adjustment','return')),
  quantity_change INTEGER NOT NULL,
  previous_quantity INTEGER,
  new_quantity INTEGER,
  reference_id INTEGER,
  notes TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (product_id) REFERENCES products(id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_products_vendor ON products(vendor_id);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_sku ON products(sku);
CREATE INDEX IF NOT EXISTS idx_orders_buyer ON orders(buyer_vendor_id);
CREATE INDEX IF NOT EXISTS idx_orders_seller ON orders(seller_vendor_id);
CREATE INDEX IF NOT EXISTS idx_orders_number ON orders(order_number);
CREATE INDEX IF NOT EXISTS idx_rfqs_buyer ON rfqs(buyer_vendor_id);
CREATE INDEX IF NOT EXISTS idx_shipments_order ON shipments(order_id);
CREATE INDEX IF NOT EXISTS idx_invoices_order ON invoices(order_id);
CREATE INDEX IF NOT EXISTS idx_invoices_seller ON invoices(seller_vendor_id);
CREATE INDEX IF NOT EXISTS idx_invoices_buyer ON invoices(buyer_vendor_id);
CREATE INDEX IF NOT EXISTS idx_inventory_product ON inventory_log(product_id);
