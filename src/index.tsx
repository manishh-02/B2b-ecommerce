import { Hono } from 'hono'
import { cors } from 'hono/cors'
import vendorRoutes from './routes/vendors'
import productRoutes from './routes/products'
import rfqRoutes from './routes/rfqs'
import orderRoutes from './routes/orders'
import shipmentRoutes from './routes/shipments'
import invoiceRoutes from './routes/invoices'
import analyticsRoutes from './routes/analytics'
import authRoutes from './routes/auth'

type Bindings = { DB: D1Database }
const app = new Hono<{ Bindings: Bindings }>()

app.use('/api/*', cors())

// API Routes
app.route('/api/auth', authRoutes)
app.route('/api/vendors', vendorRoutes)
app.route('/api/products', productRoutes)
app.route('/api/rfqs', rfqRoutes)
app.route('/api/orders', orderRoutes)
app.route('/api/shipments', shipmentRoutes)
app.route('/api/invoices', invoiceRoutes)
app.route('/api/analytics', analyticsRoutes)

// Search endpoint
app.get('/api/search', async (c) => {
  const { q, type } = c.req.query()
  if (!q) return c.json({ results: [] })
  const term = `%${q}%`
  const results: any = { products: [], vendors: [], orders: [] }
  if (!type || type === 'products') {
    const p = await c.env.DB.prepare("SELECT id, name, sku, base_price, status FROM products WHERE name LIKE ? OR sku LIKE ? OR description LIKE ? LIMIT 10").bind(term, term, term).all()
    results.products = p.results
  }
  if (!type || type === 'vendors') {
    const v = await c.env.DB.prepare("SELECT id, company_name, vendor_type, city, state FROM vendors WHERE company_name LIKE ? OR contact_person LIKE ? OR email LIKE ? LIMIT 10").bind(term, term, term).all()
    results.vendors = v.results
  }
  if (!type || type === 'orders') {
    const o = await c.env.DB.prepare("SELECT o.id, o.order_number, o.total_amount, o.order_status, bv.company_name as buyer_name FROM orders o LEFT JOIN vendors bv ON o.buyer_vendor_id = bv.id WHERE o.order_number LIKE ? LIMIT 10").bind(term).all()
    results.orders = o.results
  }
  return c.json(results)
})

// Categories endpoint
app.get('/api/categories', async (c) => {
  const cats = await c.env.DB.prepare('SELECT * FROM categories ORDER BY parent_id NULLS FIRST, name').all()
  return c.json({ categories: cats.results })
})

// Serve the SPA - all routes return the app shell
app.get('/*', (c) => {
  return c.html(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>TradeFlow Pro — B2B Wholesale Marketplace</title>
  <meta name="description" content="Enterprise-grade B2B wholesale trading platform connecting manufacturers, distributors, and retailers globally.">
  <script src="https://cdn.tailwindcss.com"></script>
  <link href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.5.0/css/all.min.css" rel="stylesheet">
  <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js"></script>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap" rel="stylesheet">
  <script>
    tailwind.config = {
      theme: {
        extend: {
          fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'] },
          colors: {
            brand: { 50:'#eef2ff',100:'#e0e7ff',200:'#c7d2fe',300:'#a5b4fc',400:'#818cf8',500:'#6366f1',600:'#4f46e5',700:'#4338ca',800:'#3730a3',900:'#312e81',950:'#1e1b4b' },
            surface: { 50:'#f8fafc',100:'#f1f5f9',200:'#e2e8f0',300:'#cbd5e1' }
          },
          boxShadow: {
            'glass': '0 8px 32px rgba(0,0,0,0.08)',
            'glow': '0 0 40px rgba(99,102,241,0.15)',
            'depth': '0 20px 60px rgba(0,0,0,0.12)'
          }
        }
      }
    }
  </script>
  <style>
    * { font-family: 'Inter', system-ui, sans-serif; }
    body { background: #0f0f23; }
    
    /* Landing Page Styles */
    .gradient-text { background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 50%, #06b6d4 100%); -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text; }
    .hero-gradient { background: radial-gradient(ellipse 80% 50% at 50% -20%, rgba(99,102,241,0.15), transparent); }
    .glass-card { background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08); backdrop-filter: blur(20px); }
    .glass-card-light { background: rgba(255,255,255,0.7); border: 1px solid rgba(255,255,255,0.9); backdrop-filter: blur(20px); box-shadow: 0 8px 32px rgba(0,0,0,0.06); }
    .float-animation { animation: float 6s ease-in-out infinite; }
    @keyframes float { 0%,100% { transform: translateY(0px); } 50% { transform: translateY(-20px); } }
    .pulse-glow { animation: pulseGlow 2s ease-in-out infinite; }
    @keyframes pulseGlow { 0%,100% { box-shadow: 0 0 20px rgba(99,102,241,0.3); } 50% { box-shadow: 0 0 40px rgba(99,102,241,0.6); } }
    .grid-bg { background-image: linear-gradient(rgba(99,102,241,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(99,102,241,0.03) 1px, transparent 1px); background-size: 60px 60px; }
    
    /* App Styles */
    .app-bg { background: linear-gradient(135deg, #f8fafc 0%, #eef2ff 100%); }
    .sidebar-gradient { background: linear-gradient(180deg, #1e1b4b 0%, #312e81 50%, #3730a3 100%); }
    .sidebar-link { transition: all 0.2s cubic-bezier(0.4,0,0.2,1); }
    .sidebar-link.active { background: rgba(255,255,255,0.15); border-left: 3px solid #818cf8; }
    .sidebar-link:hover { background: rgba(255,255,255,0.08); }
    .stat-card { transition: all 0.3s cubic-bezier(0.4,0,0.2,1); }
    .stat-card:hover { transform: translateY(-4px); box-shadow: 0 20px 40px rgba(0,0,0,0.1); }
    .modal-overlay { background: rgba(15,15,35,0.7); backdrop-filter: blur(8px); }
    .table-row { transition: all 0.15s; }
    .table-row:hover { background: linear-gradient(90deg, rgba(99,102,241,0.03), transparent); }
    .badge { padding: 3px 12px; border-radius: 9999px; font-size: 0.7rem; font-weight: 700; letter-spacing: 0.025em; text-transform: uppercase; }
    .toast { animation: slideIn 0.4s cubic-bezier(0.4,0,0.2,1); }
    @keyframes slideIn { from { transform: translateX(120%); opacity:0; } to { transform: translateX(0); opacity:1; } }
    .fade-in { animation: fadeIn 0.4s cubic-bezier(0.4,0,0.2,1); }
    @keyframes fadeIn { from { opacity:0; transform: translateY(16px); } to { opacity:1; transform: translateY(0); } }
    .btn-primary { background: linear-gradient(135deg, #4f46e5, #6366f1); box-shadow: 0 4px 15px rgba(79,70,229,0.4); transition: all 0.2s; }
    .btn-primary:hover { transform: translateY(-1px); box-shadow: 0 8px 25px rgba(79,70,229,0.5); }
    .input-field { transition: all 0.2s; border: 1.5px solid #e2e8f0; }
    .input-field:focus { border-color: #6366f1; box-shadow: 0 0 0 3px rgba(99,102,241,0.1); }
    ::-webkit-scrollbar { width: 5px; }
    ::-webkit-scrollbar-thumb { background: rgba(99,102,241,0.3); border-radius: 10px; }
    ::-webkit-scrollbar-track { background: transparent; }
    .counter { font-variant-numeric: tabular-nums; }
    
    /* Login */
    .login-bg { background: linear-gradient(135deg, #0f0f23 0%, #1e1b4b 50%, #312e81 100%); }
    .login-card { background: rgba(255,255,255,0.95); backdrop-filter: blur(20px); }
    .orb { position: absolute; border-radius: 50%; filter: blur(60px); opacity: 0.4; animation: orbFloat 8s ease-in-out infinite; }
    @keyframes orbFloat { 0%,100% { transform: translate(0,0) scale(1); } 50% { transform: translate(30px,-30px) scale(1.1); } }
  </style>
</head>
<body>
  <div id="root"></div>
  <div id="toastContainer" class="fixed top-4 right-4 z-[9999] flex flex-col gap-2"></div>
  <div id="modalOverlay" class="modal-overlay fixed inset-0 z-[9998] hidden flex items-center justify-center p-4">
    <div id="modalContent" class="bg-white rounded-2xl shadow-depth max-w-2xl w-full max-h-[90vh] overflow-y-auto"></div>
  </div>
  <script src="/static/app.js"></script>
</body>
</html>`)
})

export default app
