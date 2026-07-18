import { Hono } from 'hono'

type Bindings = { DB: D1Database }
const app = new Hono<{ Bindings: Bindings }>()

// GET all RFQs
app.get('/', async (c) => {
  const { page = '1', limit = '20', status } = c.req.query()
  const p = parseInt(page), l = parseInt(limit), offset = (p - 1) * l
  let where = 'WHERE 1=1'
  const params: any[] = []
  if (status) { where += ' AND r.status = ?'; params.push(status) }
  const countR = await c.env.DB.prepare(`SELECT COUNT(*) as total FROM rfqs r ${where}`).bind(...params).first()
  const rfqs = await c.env.DB.prepare(`SELECT r.*, v.company_name as buyer_name, (SELECT COUNT(*) FROM rfq_quotes WHERE rfq_id = r.id) as quote_count FROM rfqs r LEFT JOIN vendors v ON r.buyer_vendor_id = v.id ${where} ORDER BY r.created_at DESC LIMIT ? OFFSET ?`).bind(...params, l, offset).all()
  return c.json({ rfqs: rfqs.results, total: countR?.total || 0, page: p, limit: l })
})

// GET single RFQ
app.get('/:id', async (c) => {
  const id = c.req.param('id')
  const rfq = await c.env.DB.prepare('SELECT r.*, v.company_name as buyer_name FROM rfqs r LEFT JOIN vendors v ON r.buyer_vendor_id = v.id WHERE r.id = ?').bind(id).first()
  if (!rfq) return c.json({ error: 'RFQ not found' }, 404)
  const quotes = await c.env.DB.prepare('SELECT q.*, v.company_name as vendor_name FROM rfq_quotes q LEFT JOIN vendors v ON q.vendor_id = v.id WHERE q.rfq_id = ? ORDER BY q.quoted_price').bind(id).all()
  return c.json({ rfq, quotes: quotes.results })
})

// POST create RFQ
app.post('/', async (c) => {
  const body = await c.req.json()
  const { buyer_vendor_id, product_id, product_name, quantity, target_price, requirements, delivery_date } = body
  if (!quantity) return c.json({ error: 'Quantity required' }, 400)
  const rfqNumber = `RFQ-${new Date().getFullYear()}-${String(Date.now()).slice(-4).padStart(4, '0')}`
  const expiresAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  const result = await c.env.DB.prepare('INSERT INTO rfqs (rfq_number, buyer_vendor_id, product_id, product_name, quantity, target_price, requirements, delivery_date, expires_at) VALUES (?,?,?,?,?,?,?,?,?)').bind(rfqNumber, buyer_vendor_id || null, product_id || null, product_name || null, quantity, target_price || null, requirements || null, delivery_date || null, expiresAt).run()
  return c.json({ id: result.meta.last_row_id, rfq_number: rfqNumber }, 201)
})

// POST submit quote
app.post('/:id/quotes', async (c) => {
  const rfqId = c.req.param('id')
  const { vendor_id, quoted_price, quantity, delivery_days, notes } = await c.req.json()
  if (!vendor_id || !quoted_price) return c.json({ error: 'vendor_id and quoted_price required' }, 400)
  await c.env.DB.prepare('INSERT INTO rfq_quotes (rfq_id, vendor_id, quoted_price, quantity, delivery_days, notes) VALUES (?,?,?,?,?,?)').bind(rfqId, vendor_id, quoted_price, quantity || null, delivery_days || null, notes || null).run()
  await c.env.DB.prepare("UPDATE rfqs SET status = 'quoted', updated_at = datetime('now') WHERE id = ? AND status = 'open'").bind(rfqId).run()
  return c.json({ message: 'Quote submitted' }, 201)
})

// PUT update RFQ status
app.put('/:id/status', async (c) => {
  const id = c.req.param('id')
  const { status } = await c.req.json()
  await c.env.DB.prepare("UPDATE rfqs SET status = ?, updated_at = datetime('now') WHERE id = ?").bind(status, id).run()
  return c.json({ message: 'Status updated' })
})

export default app
