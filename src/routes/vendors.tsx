import { Hono } from 'hono'

type Bindings = { DB: D1Database }
const app = new Hono<{ Bindings: Bindings }>()

// GET all vendors
app.get('/', async (c) => {
  const { page = '1', limit = '20', status, type } = c.req.query()
  const p = parseInt(page), l = parseInt(limit), offset = (p - 1) * l
  let where = 'WHERE 1=1'
  const params: any[] = []
  if (status) { where += ' AND status = ?'; params.push(status) }
  if (type) { where += ' AND vendor_type = ?'; params.push(type) }
  const countR = await c.env.DB.prepare(`SELECT COUNT(*) as total FROM vendors ${where}`).bind(...params).first()
  const vendors = await c.env.DB.prepare(`SELECT * FROM vendors ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`).bind(...params, l, offset).all()
  return c.json({ vendors: vendors.results, total: countR?.total || 0, page: p, limit: l })
})

// GET single vendor
app.get('/:id', async (c) => {
  const id = c.req.param('id')
  const vendor = await c.env.DB.prepare('SELECT * FROM vendors WHERE id = ?').bind(id).first()
  if (!vendor) return c.json({ error: 'Vendor not found' }, 404)
  const stats = {
    products: ((await c.env.DB.prepare('SELECT COUNT(*) as c FROM products WHERE vendor_id = ?').bind(id).first()) as any)?.c || 0,
    totalOrders: ((await c.env.DB.prepare('SELECT COUNT(*) as c FROM orders WHERE seller_vendor_id = ?').bind(id).first()) as any)?.c || 0,
    pendingOrders: ((await c.env.DB.prepare("SELECT COUNT(*) as c FROM orders WHERE seller_vendor_id = ? AND order_status IN ('pending','confirmed','processing')").bind(id).first()) as any)?.c || 0,
    revenue: ((await c.env.DB.prepare('SELECT COALESCE(SUM(total_amount),0) as r FROM orders WHERE seller_vendor_id = ? AND order_status != ?').bind(id, 'cancelled').first()) as any)?.r || 0
  }
  return c.json({ vendor, stats })
})

// POST create vendor
app.post('/', async (c) => {
  const body = await c.req.json()
  const { company_name, vendor_type, contact_person, email, phone, gstin, city, state, pincode } = body
  if (!company_name) return c.json({ error: 'Company name required' }, 400)
  const result = await c.env.DB.prepare('INSERT INTO vendors (company_name, vendor_type, contact_person, email, phone, gstin, city, state, pincode) VALUES (?,?,?,?,?,?,?,?,?)').bind(company_name, vendor_type || 'manufacturer', contact_person || null, email || null, phone || null, gstin || null, city || null, state || null, pincode || null).run()
  return c.json({ id: result.meta.last_row_id, message: 'Vendor created' }, 201)
})

// PUT update vendor
app.put('/:id', async (c) => {
  const id = c.req.param('id')
  const body = await c.req.json()
  const fields: string[] = [], values: any[] = []
  for (const [k, v] of Object.entries(body)) {
    if (['company_name','vendor_type','contact_person','email','phone','gstin','city','state','pincode','status','rating'].includes(k)) {
      fields.push(`${k} = ?`); values.push(v)
    }
  }
  if (!fields.length) return c.json({ error: 'No fields to update' }, 400)
  fields.push("updated_at = datetime('now')")
  values.push(id)
  await c.env.DB.prepare(`UPDATE vendors SET ${fields.join(', ')} WHERE id = ?`).bind(...values).run()
  return c.json({ message: 'Vendor updated' })
})

// GET vendor analytics
app.get('/:id/analytics', async (c) => {
  const id = c.req.param('id')
  const monthly = await c.env.DB.prepare("SELECT strftime('%Y-%m', order_date) as month, COUNT(*) as orders, SUM(total_amount) as revenue FROM orders WHERE seller_vendor_id = ? AND order_status != 'cancelled' GROUP BY month ORDER BY month DESC LIMIT 12").bind(id).all()
  const topProducts = await c.env.DB.prepare("SELECT p.name, SUM(oi.quantity) as total_qty, SUM(oi.total_amount) as total_value FROM order_items oi JOIN products p ON oi.product_id = p.id JOIN orders o ON oi.order_id = o.id WHERE o.seller_vendor_id = ? GROUP BY p.id ORDER BY total_value DESC LIMIT 5").bind(id).all()
  return c.json({ monthly: monthly.results, topProducts: topProducts.results })
})

export default app
