import { Hono } from 'hono'

type Bindings = { DB: D1Database }
const app = new Hono<{ Bindings: Bindings }>()

// GET all invoices
app.get('/', async (c) => {
  const { page = '1', limit = '20', status } = c.req.query()
  const p = parseInt(page), l = parseInt(limit), offset = (p - 1) * l
  let where = 'WHERE 1=1'
  const params: any[] = []
  if (status) { where += ' AND i.payment_status = ?'; params.push(status) }
  const countR = await c.env.DB.prepare(`SELECT COUNT(*) as total FROM invoices i ${where}`).bind(...params).first()
  const invoices = await c.env.DB.prepare(`SELECT i.*, sv.company_name as seller_name, bv.company_name as buyer_name FROM invoices i LEFT JOIN vendors sv ON i.seller_vendor_id = sv.id LEFT JOIN vendors bv ON i.buyer_vendor_id = bv.id ${where} ORDER BY i.invoice_date DESC LIMIT ? OFFSET ?`).bind(...params, l, offset).all()
  return c.json({ invoices: invoices.results, total: countR?.total || 0, page: p, limit: l })
})

// GET single invoice
app.get('/:id', async (c) => {
  const id = c.req.param('id')
  const invoice = await c.env.DB.prepare('SELECT i.*, sv.company_name as seller_name, sv.gstin as seller_gstin, sv.address_line1 as seller_address, sv.city as seller_city, sv.state as seller_state, sv.pincode as seller_pincode, bv.company_name as buyer_name, bv.gstin as buyer_gstin, bv.address_line1 as buyer_address, bv.city as buyer_city, bv.state as buyer_state, bv.pincode as buyer_pincode FROM invoices i LEFT JOIN vendors sv ON i.seller_vendor_id = sv.id LEFT JOIN vendors bv ON i.buyer_vendor_id = bv.id WHERE i.id = ?').bind(id).first()
  if (!invoice) return c.json({ error: 'Invoice not found' }, 404)
  const items = await c.env.DB.prepare('SELECT ii.*, p.name as product_name FROM invoice_items ii LEFT JOIN products p ON ii.product_id = p.id WHERE ii.invoice_id = ?').bind(id).all()
  return c.json({ invoice, items: items.results })
})

// POST generate invoice from order
app.post('/generate', async (c) => {
  const { order_id } = await c.req.json()
  if (!order_id) return c.json({ error: 'order_id required' }, 400)
  
  const order = await c.env.DB.prepare('SELECT o.*, sv.state as seller_state, bv.state as buyer_state FROM orders o LEFT JOIN vendors sv ON o.seller_vendor_id = sv.id LEFT JOIN vendors bv ON o.buyer_vendor_id = bv.id WHERE o.id = ?').bind(order_id).first()
  if (!order) return c.json({ error: 'Order not found' }, 404)
  
  const items = await c.env.DB.prepare('SELECT oi.*, p.hsn_code, p.gst_rate, p.name as product_name FROM order_items oi LEFT JOIN products p ON oi.product_id = p.id WHERE oi.order_id = ?').bind(order_id).all()
  
  const isInterState = order.seller_state !== order.buyer_state
  const invoiceNumber = `INV-${new Date().getFullYear()}-${String(Date.now()).slice(-4).padStart(4, '0')}`
  const dueDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  
  let subtotal = 0, totalCGST = 0, totalSGST = 0, totalIGST = 0
  
  for (const item of items.results) {
    const taxableAmount = (item.unit_price as number) * (item.quantity as number)
    subtotal += taxableAmount
    const gstRate = item.gst_rate as number
    const taxAmount = taxableAmount * gstRate / 100
    if (isInterState) { totalIGST += taxAmount } 
    else { totalCGST += taxAmount / 2; totalSGST += taxAmount / 2 }
  }
  
  const totalTax = totalCGST + totalSGST + totalIGST
  const totalAmount = subtotal + totalTax
  
  const invResult = await c.env.DB.prepare('INSERT INTO invoices (invoice_number, order_id, seller_vendor_id, buyer_vendor_id, due_date, subtotal, cgst_amount, sgst_amount, igst_amount, total_tax, total_amount, balance_due, place_of_supply, is_inter_state) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)').bind(invoiceNumber, order_id, order.seller_vendor_id, order.buyer_vendor_id, dueDate, subtotal, totalCGST, totalSGST, totalIGST, totalTax, totalAmount, totalAmount, order.buyer_state || 'Unknown', isInterState ? 1 : 0).run()
  
  for (const item of items.results) {
    const taxableAmount = (item.unit_price as number) * (item.quantity as number)
    const gstRate = item.gst_rate as number
    const itemTax = taxableAmount * gstRate / 100
    const cgst = isInterState ? 0 : itemTax / 2
    const sgst = isInterState ? 0 : itemTax / 2
    const igst = isInterState ? itemTax : 0
    await c.env.DB.prepare('INSERT INTO invoice_items (invoice_id, product_id, description, hsn_code, quantity, unit_price, taxable_amount, gst_rate, cgst_amount, sgst_amount, igst_amount, total_amount) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)').bind(invResult.meta.last_row_id, item.product_id, item.product_name || null, item.hsn_code || null, item.quantity, item.unit_price, taxableAmount, gstRate, cgst, sgst, igst, taxableAmount + itemTax).run()
  }
  
  return c.json({ id: invResult.meta.last_row_id, invoice_number: invoiceNumber, total: totalAmount }, 201)
})

// PUT record payment
app.put('/:id/payment', async (c) => {
  const id = c.req.param('id')
  const { amount } = await c.req.json()
  if (!amount || amount <= 0) return c.json({ error: 'Valid amount required' }, 400)
  
  const invoice = await c.env.DB.prepare('SELECT * FROM invoices WHERE id = ?').bind(id).first()
  if (!invoice) return c.json({ error: 'Invoice not found' }, 404)
  
  const newPaid = (invoice.amount_paid as number) + amount
  const newBalance = (invoice.total_amount as number) - newPaid
  const newStatus = newBalance <= 0 ? 'paid' : 'partial'
  
  await c.env.DB.prepare("UPDATE invoices SET amount_paid = ?, balance_due = ?, payment_status = ?, updated_at = datetime('now') WHERE id = ?").bind(newPaid, Math.max(0, newBalance), newStatus, id).run()
  return c.json({ amount_paid: newPaid, balance_due: Math.max(0, newBalance), status: newStatus })
})

export default app
