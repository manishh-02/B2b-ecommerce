import { Hono } from 'hono'

type Bindings = { DB: D1Database }
const app = new Hono<{ Bindings: Bindings }>()

// GET all orders
app.get('/', async (c) => {
  const { page = '1', limit = '20', status } = c.req.query()
  const p = parseInt(page), l = parseInt(limit), offset = (p - 1) * l
  let where = 'WHERE 1=1'
  const params: any[] = []
  if (status) { where += ' AND o.order_status = ?'; params.push(status) }
  const countR = await c.env.DB.prepare(`SELECT COUNT(*) as total FROM orders o ${where}`).bind(...params).first()
  const orders = await c.env.DB.prepare(`SELECT o.*, bv.company_name as buyer_name, sv.company_name as seller_name, (SELECT COUNT(*) FROM order_items WHERE order_id = o.id) as item_count FROM orders o LEFT JOIN vendors bv ON o.buyer_vendor_id = bv.id LEFT JOIN vendors sv ON o.seller_vendor_id = sv.id ${where} ORDER BY o.order_date DESC LIMIT ? OFFSET ?`).bind(...params, l, offset).all()
  return c.json({ orders: orders.results, total: countR?.total || 0, page: p, limit: l })
})

// GET single order
app.get('/:id', async (c) => {
  const id = c.req.param('id')
  const order = await c.env.DB.prepare('SELECT o.*, bv.company_name as buyer_name, sv.company_name as seller_name FROM orders o LEFT JOIN vendors bv ON o.buyer_vendor_id = bv.id LEFT JOIN vendors sv ON o.seller_vendor_id = sv.id WHERE o.id = ?').bind(id).first()
  if (!order) return c.json({ error: 'Order not found' }, 404)
  const items = await c.env.DB.prepare('SELECT oi.*, p.name as product_name, p.sku FROM order_items oi LEFT JOIN products p ON oi.product_id = p.id WHERE oi.order_id = ?').bind(id).all()
  return c.json({ order, items: items.results })
})

// POST create order
app.post('/', async (c) => {
  const body = await c.req.json()
  const { buyer_vendor_id, seller_vendor_id, items, shipping_address, notes } = body
  if (!items?.length) return c.json({ error: 'Items required' }, 400)
  
  const orderNumber = `ORD-${new Date().getFullYear()}-${String(Date.now()).slice(-4).padStart(4, '0')}`
  let subtotal = 0, taxAmount = 0
  
  // Calculate pricing for each item using bulk pricing engine
  const processedItems = []
  for (const item of items) {
    const product = await c.env.DB.prepare('SELECT * FROM products WHERE id = ?').bind(item.product_id).first()
    if (!product) continue
    const tier = await c.env.DB.prepare('SELECT * FROM bulk_pricing WHERE product_id = ? AND min_qty <= ? AND (max_qty >= ? OR max_qty IS NULL) ORDER BY min_qty DESC LIMIT 1').bind(item.product_id, item.quantity, item.quantity).first()
    const unitPrice = tier ? (tier.price_per_unit as number) : (product.base_price as number)
    const itemSubtotal = unitPrice * item.quantity
    const itemTax = itemSubtotal * (product.gst_rate as number) / 100
    subtotal += itemSubtotal; taxAmount += itemTax
    processedItems.push({ ...item, unit_price: unitPrice, tax_rate: product.gst_rate, tax_amount: itemTax, total_amount: itemSubtotal })
  }
  
  const totalAmount = subtotal + taxAmount + (body.shipping_amount || 0)
  const orderResult = await c.env.DB.prepare('INSERT INTO orders (order_number, buyer_vendor_id, seller_vendor_id, subtotal, tax_amount, shipping_amount, total_amount, shipping_address, notes) VALUES (?,?,?,?,?,?,?,?,?)').bind(orderNumber, buyer_vendor_id || null, seller_vendor_id || null, subtotal, taxAmount, body.shipping_amount || 0, totalAmount, shipping_address || null, notes || null).run()
  
  for (const item of processedItems) {
    await c.env.DB.prepare('INSERT INTO order_items (order_id, product_id, quantity, unit_price, tax_rate, tax_amount, total_amount) VALUES (?,?,?,?,?,?,?)').bind(orderResult.meta.last_row_id, item.product_id, item.quantity, item.unit_price, item.tax_rate, item.tax_amount, item.total_amount).run()
  }
  
  return c.json({ id: orderResult.meta.last_row_id, order_number: orderNumber, total: totalAmount }, 201)
})

// PUT update order status
app.put('/:id/status', async (c) => {
  const id = c.req.param('id')
  const { order_status, payment_status } = await c.req.json()
  const fields: string[] = [], values: any[] = []
  if (order_status) { fields.push('order_status = ?'); values.push(order_status) }
  if (payment_status) { fields.push('payment_status = ?'); values.push(payment_status) }
  if (!fields.length) return c.json({ error: 'No status provided' }, 400)
  fields.push("updated_at = datetime('now')")
  values.push(id)
  await c.env.DB.prepare(`UPDATE orders SET ${fields.join(', ')} WHERE id = ?`).bind(...values).run()
  return c.json({ message: 'Order updated' })
})

export default app
