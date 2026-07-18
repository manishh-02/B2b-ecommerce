-- Seed data for B2B Marketplace
-- Vendors
INSERT OR IGNORE INTO vendors (id, company_name, vendor_type, contact_person, email, phone, gstin, city, state, pincode, rating, total_orders, total_revenue, status) VALUES
(1, 'TechCorp India Pvt Ltd', 'manufacturer', 'Rajesh Kumar', 'rajesh@techcorp.in', '9876543210', '27AABCT1234F1Z5', 'Mumbai', 'Maharashtra', '400001', 4.8, 156, 24500000, 'active'),
(2, 'Global Distributors Ltd', 'distributor', 'Priya Sharma', 'priya@globaldist.in', '9876543211', '07AABCG5678D1Z3', 'Delhi', 'Delhi', '110001', 4.5, 89, 15800000, 'active'),
(3, 'RetailMax Solutions', 'retailer', 'Amit Patel', 'amit@retailmax.in', '9876543212', '24AABCR9012H1Z1', 'Ahmedabad', 'Gujarat', '380001', 4.2, 234, 8900000, 'active'),
(4, 'Steel Works Industries', 'manufacturer', 'Suresh Reddy', 'suresh@steelworks.in', '9876543213', '36AABCS3456K1Z7', 'Hyderabad', 'Telangana', '500001', 4.6, 67, 31200000, 'active'),
(5, 'FreshFoods Exports', 'manufacturer', 'Meera Nair', 'meera@freshfoods.in', '9876543214', '32AABCF7890L1Z9', 'Kochi', 'Kerala', '682001', 4.7, 45, 12600000, 'active'),
(6, 'AutoParts Hub', 'distributor', 'Vikram Singh', 'vikram@autoparts.in', '9876543215', '06AABCA2345M1Z2', 'Gurugram', 'Haryana', '122001', 4.3, 123, 19700000, 'active'),
(7, 'PharmaChem Ltd', 'manufacturer', 'Anita Desai', 'anita@pharmachem.in', '9876543216', '27AABCP6789N1Z4', 'Pune', 'Maharashtra', '411001', 4.9, 78, 28400000, 'active'),
(8, 'MegaElectro Retail', 'retailer', 'Karan Mehta', 'karan@megaelectro.in', '9876543217', '29AABCM1234O1Z6', 'Bangalore', 'Karnataka', '560001', 4.1, 198, 6500000, 'active');

-- Categories
INSERT OR IGNORE INTO categories (id, name, description) VALUES
(1, 'Electronics', 'Electronic components and devices'),
(2, 'Industrial', 'Industrial equipment and materials'),
(3, 'Food & Beverages', 'Food products and beverages'),
(4, 'Automotive', 'Vehicle parts and accessories'),
(5, 'Pharmaceuticals', 'Medicine and healthcare products'),
(6, 'Textiles', 'Fabric and garments'),
(7, 'Chemicals', 'Industrial and lab chemicals'),
(8, 'Machinery', 'Heavy machinery and tools'),
(9, 'Packaging', 'Packaging materials'),
(10, 'Construction', 'Building materials');

-- Products
INSERT OR IGNORE INTO products (id, name, sku, vendor_id, category_id, description, base_price, unit, min_order_qty, stock_quantity, reorder_level, hsn_code, gst_rate, status) VALUES
(1, 'Industrial LCD Display 15"', 'TECH-LCD-15', 1, 1, 'High-brightness industrial LCD panel', 12500.00, 'piece', 10, 500, 50, '85285100', 18, 'active'),
(2, 'Steel Rods TMT 12mm', 'STL-TMT-12', 4, 2, 'Fe-500D grade TMT steel bars', 52.50, 'kg', 1000, 25000, 5000, '72142000', 18, 'active'),
(3, 'Organic Turmeric Powder', 'FF-TUR-500', 5, 3, 'Premium organic turmeric 500g', 185.00, 'piece', 100, 3000, 500, '09103000', 5, 'active'),
(4, 'Brake Pad Set - Premium', 'AP-BRK-001', 6, 4, 'Ceramic brake pads for sedans', 1850.00, 'piece', 20, 800, 100, '87083000', 28, 'active'),
(5, 'Paracetamol 500mg Strip', 'PC-PAR-500', 7, 5, 'Paracetamol tablets strip of 10', 12.50, 'piece', 500, 50000, 10000, '30049099', 12, 'active'),
(6, 'Cotton Fabric Roll 100m', 'TXT-COT-100', 1, 6, 'Pure cotton fabric 44" width', 4500.00, 'piece', 5, 120, 20, '52091100', 5, 'active'),
(7, 'Sulfuric Acid 98% (25L)', 'CHM-H2SO4-25', 7, 7, 'Lab grade sulfuric acid', 2200.00, 'piece', 10, 200, 30, '28070010', 18, 'active'),
(8, 'CNC Drilling Machine', 'MCH-CNC-D1', 4, 8, '3-axis CNC drilling machine', 485000.00, 'piece', 1, 8, 2, '84571000', 18, 'active'),
(9, 'Corrugated Boxes (50pcs)', 'PKG-BOX-50', 2, 9, '12x10x8 inches corrugated boxes', 850.00, 'box', 50, 5000, 1000, '48191000', 18, 'active'),
(10, 'Portland Cement 50kg', 'CON-CEM-50', 4, 10, 'OPC 43 grade portland cement', 380.00, 'piece', 100, 15000, 3000, '25232900', 28, 'active'),
(11, 'Microcontroller Board ATmega', 'TECH-MCU-AT', 1, 1, 'ATmega328P development board', 450.00, 'piece', 50, 2000, 200, '85423100', 18, 'active'),
(12, 'Organic Honey 1kg', 'FF-HON-1K', 5, 3, 'Raw organic multiflora honey', 520.00, 'piece', 50, 1500, 200, '04090000', 0, 'active'),
(13, 'Hydraulic Cylinder 50T', 'MCH-HYD-50', 4, 8, '50-ton hydraulic cylinder', 34500.00, 'piece', 2, 15, 5, '84122100', 18, 'active'),
(14, 'LED Strip Light 5m', 'TECH-LED-5M', 1, 1, 'RGB LED strip 5050 waterproof', 380.00, 'piece', 100, 5, 100, '94054090', 18, 'active'),
(15, 'Stainless Steel Pipe 2"', 'STL-PIPE-2', 4, 2, 'SS304 seamless pipe per meter', 1200.00, 'meter', 10, 3000, 500, '73041900', 18, 'active');

-- Bulk Pricing
INSERT OR IGNORE INTO bulk_pricing (product_id, min_qty, max_qty, price_per_unit, discount_percent) VALUES
(1, 10, 49, 12500, 0), (1, 50, 99, 11875, 5), (1, 100, NULL, 11250, 10),
(2, 1000, 4999, 52.50, 0), (2, 5000, 9999, 50.40, 4), (2, 10000, NULL, 47.25, 10),
(3, 100, 499, 185, 0), (3, 500, 999, 175.75, 5), (3, 1000, NULL, 166.50, 10),
(4, 20, 49, 1850, 0), (4, 50, 99, 1757.50, 5), (4, 100, NULL, 1665, 10),
(5, 500, 1999, 12.50, 0), (5, 2000, 4999, 11.88, 5), (5, 5000, NULL, 11.25, 10);

-- RFQs
INSERT OR IGNORE INTO rfqs (id, rfq_number, buyer_vendor_id, product_id, product_name, quantity, target_price, requirements, delivery_date, status, expires_at) VALUES
(1, 'RFQ-2026-0001', 3, 1, 'Industrial LCD Display 15"', 200, 11000.00, 'Need IPS panels with 1000 nits brightness', '2026-08-15', 'open', '2026-07-31'),
(2, 'RFQ-2026-0002', 8, 2, 'Steel Rods TMT 12mm', 10000, 48.00, 'Must be IS:1786 certified Fe-500D', '2026-08-01', 'quoted', '2026-07-25'),
(3, 'RFQ-2026-0003', 3, 5, 'Paracetamol 500mg Strip', 5000, 11.00, 'DCGI approved, 2 year shelf life minimum', '2026-07-30', 'negotiating', '2026-07-28'),
(4, 'RFQ-2026-0004', 8, 4, 'Brake Pad Set - Premium', 100, 1700.00, 'ECE R90 certified for Maruti models', '2026-08-10', 'accepted', '2026-08-05'),
(5, 'RFQ-2026-0005', 3, 10, 'Portland Cement 50kg', 500, 360.00, 'OPC 53 grade, ISI marked', '2026-07-28', 'open', '2026-07-24');

-- RFQ Quotes
INSERT OR IGNORE INTO rfq_quotes (rfq_id, vendor_id, quoted_price, quantity, delivery_days, notes, status) VALUES
(2, 4, 49.50, 10000, 14, 'Can deliver in 2 batches of 5000', 'submitted'),
(3, 7, 11.25, 5000, 7, 'DCGI approved, manufacturing date within 30 days', 'submitted'),
(4, 6, 1725.00, 100, 10, 'ECE R90 certified, 1 year warranty', 'accepted');

-- Orders
INSERT OR IGNORE INTO orders (id, order_number, buyer_vendor_id, seller_vendor_id, subtotal, tax_amount, shipping_amount, total_amount, order_status, payment_status, order_date) VALUES
(1, 'ORD-2026-0001', 3, 1, 2250000, 405000, 15000, 2670000, 'delivered', 'paid', '2026-06-15'),
(2, 'ORD-2026-0002', 8, 4, 525000, 94500, 25000, 644500, 'shipped', 'partial', '2026-06-28'),
(3, 'ORD-2026-0003', 3, 7, 62500, 7500, 2000, 72000, 'processing', 'unpaid', '2026-07-05'),
(4, 'ORD-2026-0004', 8, 6, 172500, 48300, 5000, 225800, 'confirmed', 'unpaid', '2026-07-10'),
(5, 'ORD-2026-0005', 3, 5, 92500, 0, 3500, 96000, 'pending', 'unpaid', '2026-07-15');

-- Order Items
INSERT OR IGNORE INTO order_items (order_id, product_id, quantity, unit_price, discount_amount, tax_rate, tax_amount, total_amount) VALUES
(1, 1, 200, 11250, 250000, 18, 360000, 2250000),
(2, 2, 10000, 47.25, 52500, 18, 85050, 472500),
(2, 15, 50, 1050, 7500, 18, 9450, 52500),
(3, 5, 5000, 11.25, 6250, 12, 6750, 56250),
(3, 3, 50, 125, 0, 5, 312.5, 6250),
(4, 4, 100, 1725, 12500, 28, 48300, 172500),
(5, 12, 100, 520, 0, 0, 0, 52000),
(5, 3, 200, 166.50, 3700, 5, 1625, 33300);

-- Shipments
INSERT OR IGNORE INTO shipments (id, shipment_number, order_id, carrier, tracking_number, origin_address, destination_address, estimated_delivery, status) VALUES
(1, 'SHP-2026-0001', 1, 'BlueDart Express', 'BD9876543210', 'TechCorp, Mumbai, MH', 'RetailMax, Ahmedabad, GJ', '2026-06-22', 'delivered'),
(2, 'SHP-2026-0002', 2, 'Delhivery Logistics', 'DL1234567890', 'Steel Works, Hyderabad, TS', 'MegaElectro, Bangalore, KA', '2026-07-08', 'in_transit'),
(3, 'SHP-2026-0003', 3, 'DTDC Courier', 'DT5678901234', 'PharmaChem, Pune, MH', 'RetailMax, Ahmedabad, GJ', '2026-07-12', 'preparing');

-- Shipment Events
INSERT OR IGNORE INTO shipment_events (shipment_id, event_type, description, location, event_date) VALUES
(1, 'pickup', 'Package picked up from warehouse', 'Mumbai, MH', '2026-06-16'),
(1, 'in_transit', 'Package in transit to destination', 'Surat, GJ', '2026-06-18'),
(1, 'out_for_delivery', 'Out for delivery', 'Ahmedabad, GJ', '2026-06-21'),
(1, 'delivered', 'Package delivered successfully', 'Ahmedabad, GJ', '2026-06-22'),
(2, 'pickup', 'Package picked up', 'Hyderabad, TS', '2026-06-30'),
(2, 'in_transit', 'In transit via highway', 'Anantapur, AP', '2026-07-02');

-- Invoices
INSERT OR IGNORE INTO invoices (id, invoice_number, order_id, seller_vendor_id, buyer_vendor_id, invoice_date, due_date, subtotal, cgst_amount, sgst_amount, igst_amount, total_tax, total_amount, amount_paid, balance_due, payment_status, place_of_supply, is_inter_state) VALUES
(1, 'INV-2026-0001', 1, 1, 3, '2026-06-15', '2026-07-15', 2250000, 0, 0, 405000, 405000, 2670000, 2670000, 0, 'paid', 'Gujarat', 1),
(2, 'INV-2026-0002', 2, 4, 8, '2026-06-28', '2026-07-28', 525000, 0, 0, 94500, 94500, 644500, 300000, 344500, 'partial', 'Karnataka', 1),
(3, 'INV-2026-0003', 3, 7, 3, '2026-07-05', '2026-08-05', 62500, 0, 0, 7500, 7500, 72000, 0, 72000, 'unpaid', 'Gujarat', 1);

-- Invoice Items
INSERT OR IGNORE INTO invoice_items (invoice_id, product_id, description, hsn_code, quantity, unit_price, taxable_amount, gst_rate, cgst_amount, sgst_amount, igst_amount, total_amount) VALUES
(1, 1, 'Industrial LCD Display 15"', '85285100', 200, 11250, 2250000, 18, 0, 0, 405000, 2655000),
(2, 2, 'Steel Rods TMT 12mm', '72142000', 10000, 47.25, 472500, 18, 0, 0, 85050, 557550),
(2, 15, 'Stainless Steel Pipe 2"', '73041900', 50, 1050, 52500, 18, 0, 0, 9450, 61950),
(3, 5, 'Paracetamol 500mg Strip', '30049099', 5000, 11.25, 56250, 12, 0, 0, 6750, 63000),
(3, 3, 'Organic Turmeric Powder', '09103000', 50, 125, 6250, 5, 0, 0, 312, 6562);

-- Inventory Log
INSERT OR IGNORE INTO inventory_log (product_id, change_type, quantity_change, previous_quantity, new_quantity, notes) VALUES
(1, 'sale', -200, 700, 500, 'Order ORD-2026-0001'),
(2, 'sale', -10000, 35000, 25000, 'Order ORD-2026-0002'),
(14, 'sale', -95, 100, 5, 'Bulk order clearance'),
(5, 'restock', 20000, 30000, 50000, 'Monthly restock from production'),
(3, 'sale', -250, 3250, 3000, 'Orders ORD-2026-0003/0005'),
(10, 'restock', 5000, 10000, 15000, 'Quarterly restock');

-- Seed Users (password: password123, base64 encoded)
INSERT OR IGNORE INTO users (id, email, password_hash, full_name, role, vendor_id) VALUES
(1, 'admin@b2bmarket.in', 'cGFzc3dvcmQxMjM=', 'System Administrator', 'admin', NULL),
(2, 'rajesh@techcorp.in', 'cGFzc3dvcmQxMjM=', 'Rajesh Kumar', 'vendor', 1),
(3, 'priya@globaldist.in', 'cGFzc3dvcmQxMjM=', 'Priya Sharma', 'vendor', 2),
(4, 'amit@retailmax.in', 'cGFzc3dvcmQxMjM=', 'Amit Patel', 'buyer', 3),
(5, 'suresh@steelworks.in', 'cGFzc3dvcmQxMjM=', 'Suresh Reddy', 'vendor', 4),
(6, 'meera@freshfoods.in', 'cGFzc3dvcmQxMjM=', 'Meera Nair', 'vendor', 5),
(7, 'karan@megaelectro.in', 'cGFzc3dvcmQxMjM=', 'Karan Mehta', 'buyer', 8);
