import { Hono } from 'hono'

type Bindings = { DB: D1Database }
const app = new Hono<{ Bindings: Bindings }>()

// GET all products
app.get('/', async (c) => {
  const { page = '1', limit = '20', vendor_id, category_id, status } = c.req.query()
  const p = parseInt(page), l = parseInt(limit), offset = (p - 1) * l
  let where = 'WHERE 1=1'
  const params: any[] = []
  if (vendor_id) { where += ' AND p.vendor_id = ?'; params.push(vendor_id) }
  if (category_id) { where += ' AND p.category_id = ?'; params.push(category_id) }
  if (status) { where += ' AND p.status = ?'; params.push(status) }
  const countR = await c.env.DB.prepare(`SELECT COUNT(*) as total FROM products p ${where}`).bind(...params).first()
  const products = await c.env.DB.prepare(`SELECT p.*, v.company_name as vendor_name, c.name as category_name FROM products p LEFT JOIN vendors v ON p.vendor_id = v.id LEFT JOIN categories c ON p.category_id = c.id ${where} ORDER BY p.created_at DESC LIMIT ? OFFSET ?`).bind(...params, l, offset).all()
  return c.json({ products: products.results, total: countR?.total || 0, page: p, limit: l })
})

// GET single product
app.get('/:id', async (c) => {
  const id = c.req.param('id')
  const product = await c.env.DB.prepare('SELECT p.*, v.company_name as vendor_name, c.name as category_name FROM products p LEFT JOIN vendors v ON p.vendor_id = v.id LEFT JOIN categories c ON p.category_id = c.id WHERE p.id = ?').bind(id).first()
  if (!product) return c.json({ error: 'Product not found' }, 404)
  const bulkPricing = await c.env.DB.prepare('SELECT * FROM bulk_pricing WHERE product_id = ? ORDER BY min_qty').bind(id).all()
  return c.json({ product, bulkPricing: bulkPricing.results })
})

// GET price calculator
app.get('/:id/price', async (c) => {
  const id = c.req.param('id')
  const quantity = parseInt(c.req.query('quantity') || '1')
  const product = await c.env.DB.prepare('SELECT * FROM products WHERE id = ?').bind(id).first()
  if (!product) return c.json({ error: 'Product not found' }, 404)
  const tier = await c.env.DB.prepare('SELECT * FROM bulk_pricing WHERE product_id = ? AND min_qty <= ? AND (max_qty >= ? OR max_qty IS NULL) ORDER BY min_qty DESC LIMIT 1').bind(id, quantity, quantity).first()
  const unitPrice = tier ? (tier.price_per_unit as number) : (product.base_price as number)
  const discountPercent = tier ? (tier.discount_percent as number) : 0
  const subtotal = unitPrice * quantity
  const taxRate = product.gst_rate as number
  const taxAmount = subtotal * taxRate / 100
  return c.json({ unit_price: unitPrice, quantity, subtotal, tax_rate: taxRate, tax_amount: taxAmount, total: subtotal + taxAmount, discount_percent: discountPercent })
})

// POST create product
app.post('/', async (c) => {
  const body = await c.req.json()
  const { name, sku, vendor_id, category_id, description, base_price, unit, min_order_qty, stock_quantity, reorder_level, hsn_code, gst_rate } = body
  if (!name || !sku || !vendor_id || !base_price) return c.json({ error: 'Name, SKU, vendor_id and base_price required' }, 400)
  const result = await c.env.DB.prepare('INSERT INTO products (name, sku, vendor_id, category_id, description, base_price, unit, min_order_qty, stock_quantity, reorder_level, hsn_code, gst_rate) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)').bind(name, sku, vendor_id, category_id || null, description || null, base_price, unit || 'piece', min_order_qty || 1, stock_quantity || 0, reorder_level || 10, hsn_code || null, gst_rate || 18).run()
  return c.json({ id: result.meta.last_row_id, message: 'Product created' }, 201)
})

// POST bulk pricing
app.post('/:id/bulk-pricing', async (c) => {
  const id = c.req.param('id')
  const { tiers } = await c.req.json()
  await c.env.DB.prepare('DELETE FROM bulk_pricing WHERE product_id = ?').bind(id).run()
  for (const tier of tiers) {
    await c.env.DB.prepare('INSERT INTO bulk_pricing (product_id, min_qty, max_qty, price_per_unit, discount_percent) VALUES (?,?,?,?,?)').bind(id, tier.min_qty, tier.max_qty || null, tier.price_per_unit, tier.discount_percent || 0).run()
  }
  return c.json({ message: 'Bulk pricing updated' })
})

// POST inventory sync
app.post('/:id/inventory', async (c) => {
  const id = c.req.param('id')
  const { change_type, quantity_change, notes } = await c.req.json()
  if (!change_type || !quantity_change) return c.json({ error: 'change_type and quantity_change required' }, 400)
  const product = await c.env.DB.prepare('SELECT stock_quantity FROM products WHERE id = ?').bind(id).first()
  if (!product) return c.json({ error: 'Product not found' }, 404)
  const prev = product.stock_quantity as number
  const newQty = prev + quantity_change
  await c.env.DB.prepare('UPDATE products SET stock_quantity = ? WHERE id = ?').bind(newQty, id).run()
  await c.env.DB.prepare('INSERT INTO inventory_log (product_id, change_type, quantity_change, previous_quantity, new_quantity, notes) VALUES (?,?,?,?,?,?)').bind(id, change_type, quantity_change, prev, newQty, notes || null).run()
  return c.json({ previous: prev, new_quantity: newQty })
})

export default app
