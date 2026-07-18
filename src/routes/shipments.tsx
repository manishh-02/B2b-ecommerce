import { Hono } from 'hono'

type Bindings = { DB: D1Database }
const app = new Hono<{ Bindings: Bindings }>()

// GET all shipments
app.get('/', async (c) => {
  const { page = '1', limit = '20', status } = c.req.query()
  const p = parseInt(page), l = parseInt(limit), offset = (p - 1) * l
  let where = 'WHERE 1=1'
  const params: any[] = []
  if (status) { where += ' AND s.status = ?'; params.push(status) }
  const countR = await c.env.DB.prepare(`SELECT COUNT(*) as total FROM shipments s ${where}`).bind(...params).first()
  const shipments = await c.env.DB.prepare(`SELECT s.*, o.order_number, bv.company_name as buyer_name, sv.company_name as seller_name FROM shipments s LEFT JOIN orders o ON s.order_id = o.id LEFT JOIN vendors bv ON o.buyer_vendor_id = bv.id LEFT JOIN vendors sv ON o.seller_vendor_id = sv.id ${where} ORDER BY s.created_at DESC LIMIT ? OFFSET ?`).bind(...params, l, offset).all()
  return c.json({ shipments: shipments.results, total: countR?.total || 0, page: p, limit: l })
})

// GET single shipment
app.get('/:id', async (c) => {
  const id = c.req.param('id')
  const shipment = await c.env.DB.prepare('SELECT s.*, o.order_number FROM shipments s LEFT JOIN orders o ON s.order_id = o.id WHERE s.id = ?').bind(id).first()
  if (!shipment) return c.json({ error: 'Shipment not found' }, 404)
  const events = await c.env.DB.prepare('SELECT * FROM shipment_events WHERE shipment_id = ? ORDER BY event_date DESC').bind(id).all()
  return c.json({ shipment, events: events.results })
})

// POST create shipment
app.post('/', async (c) => {
  const body = await c.req.json()
  const { order_id, carrier, tracking_number, estimated_delivery } = body
  if (!order_id) return c.json({ error: 'order_id required' }, 400)
  const shipmentNumber = `SHP-${new Date().getFullYear()}-${String(Date.now()).slice(-4).padStart(4, '0')}`
  const result = await c.env.DB.prepare('INSERT INTO shipments (shipment_number, order_id, carrier, tracking_number, estimated_delivery) VALUES (?,?,?,?,?)').bind(shipmentNumber, order_id, carrier || null, tracking_number || null, estimated_delivery || null).run()
  await c.env.DB.prepare("UPDATE orders SET order_status = 'shipped', updated_at = datetime('now') WHERE id = ?").bind(order_id).run()
  return c.json({ id: result.meta.last_row_id, shipment_number: shipmentNumber }, 201)
})

// POST add tracking event
app.post('/:id/events', async (c) => {
  const id = c.req.param('id')
  const { event_type, description, location } = await c.req.json()
  if (!event_type) return c.json({ error: 'event_type required' }, 400)
  await c.env.DB.prepare('INSERT INTO shipment_events (shipment_id, event_type, description, location) VALUES (?,?,?,?)').bind(id, event_type, description || null, location || null).run()
  if (['delivered','failed','returned'].includes(event_type)) {
    await c.env.DB.prepare("UPDATE shipments SET status = ?, updated_at = datetime('now') WHERE id = ?").bind(event_type, id).run()
  } else if (event_type === 'in_transit') {
    await c.env.DB.prepare("UPDATE shipments SET status = 'in_transit', updated_at = datetime('now') WHERE id = ?").bind(id).run()
  }
  return c.json({ message: 'Event added' })
})

// PUT update shipment status
app.put('/:id/status', async (c) => {
  const id = c.req.param('id')
  const { status } = await c.req.json()
  await c.env.DB.prepare("UPDATE shipments SET status = ?, updated_at = datetime('now') WHERE id = ?").bind(status, id).run()
  return c.json({ message: 'Status updated' })
})

export default app
