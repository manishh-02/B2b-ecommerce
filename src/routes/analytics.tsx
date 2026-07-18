import { Hono } from 'hono'

type Bindings = { DB: D1Database }
const app = new Hono<{ Bindings: Bindings }>()

// Dashboard overview
app.get('/dashboard', async (c) => {
  const [vendors, products, rfqs, orders, shipments, invoices] = await Promise.all([
    c.env.DB.prepare("SELECT COUNT(*) as total, SUM(CASE WHEN status='active' THEN 1 ELSE 0 END) as active FROM vendors").first(),
    c.env.DB.prepare("SELECT COUNT(*) as total, SUM(CASE WHEN status='active' THEN 1 ELSE 0 END) as active, SUM(CASE WHEN stock_quantity <= reorder_level AND stock_quantity > 0 THEN 1 ELSE 0 END) as low_stock, SUM(CASE WHEN stock_quantity = 0 THEN 1 ELSE 0 END) as out_of_stock FROM products").first(),
    c.env.DB.prepare("SELECT COUNT(*) as total, SUM(CASE WHEN status='open' THEN 1 ELSE 0 END) as open FROM rfqs").first(),
    c.env.DB.prepare("SELECT COUNT(*) as total, SUM(CASE WHEN order_status IN ('pending','confirmed','processing','shipped') THEN 1 ELSE 0 END) as active, SUM(CASE WHEN order_status='delivered' THEN 1 ELSE 0 END) as delivered FROM orders").first(),
    c.env.DB.prepare("SELECT COUNT(*) as total, SUM(CASE WHEN status='in_transit' THEN 1 ELSE 0 END) as in_transit, SUM(CASE WHEN status='delivered' THEN 1 ELSE 0 END) as delivered FROM shipments").first(),
    c.env.DB.prepare("SELECT COUNT(*) as total, SUM(balance_due) as outstanding, SUM(CASE WHEN payment_status='overdue' THEN 1 ELSE 0 END) as overdue FROM invoices").first()
  ])
  
  const revenue = await c.env.DB.prepare("SELECT COALESCE(SUM(total_amount),0) as total, AVG(total_amount) as avg_order_value FROM orders WHERE order_status != 'cancelled'").first()
  const lowStockProducts = await c.env.DB.prepare("SELECT id, name, sku, stock_quantity, reorder_level FROM products WHERE stock_quantity <= reorder_level AND status = 'active' ORDER BY stock_quantity LIMIT 10").all()
  
  return c.json({
    vendors: { total: vendors?.total || 0, active: vendors?.active || 0 },
    products: { total: products?.total || 0, active: products?.active || 0, low_stock: (products?.low_stock as number || 0) + (products?.out_of_stock as number || 0) },
    rfqs: { total: rfqs?.total || 0, open: rfqs?.open || 0 },
    orders: { total: orders?.total || 0, active: orders?.active || 0, delivered: orders?.delivered || 0 },
    shipments: { total: shipments?.total || 0, in_transit: shipments?.in_transit || 0, delivered: shipments?.delivered || 0 },
    invoices: { total: invoices?.total || 0, outstanding: invoices?.outstanding || 0, overdue: invoices?.overdue || 0 },
    revenue: { total: revenue?.total || 0, avg_order_value: revenue?.avg_order_value || 0 },
    lowStockProducts: lowStockProducts.results
  })
})

// Revenue analytics
app.get('/revenue', async (c) => {
  const byVendor = await c.env.DB.prepare("SELECT v.company_name, SUM(o.total_amount) as total FROM orders o JOIN vendors v ON o.seller_vendor_id = v.id WHERE o.order_status != 'cancelled' GROUP BY v.id ORDER BY total DESC LIMIT 8").all()
  const monthly = await c.env.DB.prepare("SELECT strftime('%Y-%m', order_date) as month, SUM(total_amount) as revenue, COUNT(*) as orders FROM orders WHERE order_status != 'cancelled' GROUP BY month ORDER BY month DESC LIMIT 12").all()
  return c.json({ byVendor: byVendor.results, monthly: monthly.results })
})

// Order analytics
app.get('/orders', async (c) => {
  const byStatus = await c.env.DB.prepare('SELECT order_status, COUNT(*) as count FROM orders GROUP BY order_status').all()
  const topBuyers = await c.env.DB.prepare("SELECT v.company_name, COUNT(o.id) as order_count, SUM(o.total_amount) as total_spent FROM orders o JOIN vendors v ON o.buyer_vendor_id = v.id WHERE o.order_status != 'cancelled' GROUP BY v.id ORDER BY total_spent DESC LIMIT 10").all()
  return c.json({ byStatus: byStatus.results, topBuyers: topBuyers.results })
})

// Inventory analytics
app.get('/inventory', async (c) => {
  const summary = await c.env.DB.prepare("SELECT SUM(stock_quantity * base_price) as total_value, SUM(stock_quantity) as total_units, SUM(CASE WHEN stock_quantity <= reorder_level AND stock_quantity > 0 THEN 1 ELSE 0 END) as low_stock_count, SUM(CASE WHEN stock_quantity = 0 THEN 1 ELSE 0 END) as out_of_stock_count FROM products WHERE status = 'active'").first()
  const byCategory = await c.env.DB.prepare("SELECT c.name as category, COUNT(p.id) as products, SUM(p.stock_quantity) as total_stock FROM products p LEFT JOIN categories c ON p.category_id = c.id WHERE p.status = 'active' GROUP BY c.id ORDER BY total_stock DESC").all()
  const recentMovements = await c.env.DB.prepare('SELECT il.*, p.name as product_name, p.sku FROM inventory_log il JOIN products p ON il.product_id = p.id ORDER BY il.created_at DESC LIMIT 20').all()
  return c.json({ summary, byCategory: byCategory.results, recentMovements: recentMovements.results })
})

export default app
