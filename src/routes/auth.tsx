import { Hono } from 'hono'

type Bindings = { DB: D1Database }
const app = new Hono<{ Bindings: Bindings }>()

function generateSessionId() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  let result = ''
  for (let i = 0; i < 64; i++) result += chars.charAt(Math.floor(Math.random() * chars.length))
  return result
}

// POST login
app.post('/login', async (c) => {
  const { email, password } = await c.req.json()
  if (!email || !password) return c.json({ error: 'Email and password required' }, 400)

  const user = await c.env.DB.prepare('SELECT u.*, v.company_name FROM users u LEFT JOIN vendors v ON u.vendor_id = v.id WHERE u.email = ? AND u.is_active = 1').bind(email.toLowerCase().trim()).first()
  if (!user) return c.json({ error: 'Invalid email or password' }, 401)

  // Simple password check (base64 encoded for demo - in production use bcrypt)
  const storedPass = atob(user.password_hash as string)
  if (storedPass !== password) return c.json({ error: 'Invalid email or password' }, 401)

  // Create session
  const sessionId = generateSessionId()
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() // 7 days
  await c.env.DB.prepare('INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)').bind(sessionId, user.id, expiresAt).run()

  // Update last login
  await c.env.DB.prepare("UPDATE users SET last_login = datetime('now') WHERE id = ?").bind(user.id).run()

  return c.json({
    session_id: sessionId,
    user: { id: user.id, email: user.email, full_name: user.full_name, role: user.role, vendor_id: user.vendor_id, company_name: user.company_name, avatar_url: user.avatar_url }
  })
})

// POST register
app.post('/register', async (c) => {
  const { email, password, full_name, role, company_name, vendor_type, phone, gstin } = await c.req.json()
  if (!email || !password || !full_name) return c.json({ error: 'Email, password, and full name required' }, 400)
  if (password.length < 6) return c.json({ error: 'Password must be at least 6 characters' }, 400)

  const userRole = role === 'vendor' ? 'vendor' : 'buyer'
  const passwordHash = btoa(password)

  try {
    let vendorId = null

    // If registering as vendor, create vendor record
    if (userRole === 'vendor') {
      if (!company_name) return c.json({ error: 'Company name required for vendor registration' }, 400)
      const vResult = await c.env.DB.prepare('INSERT INTO vendors (company_name, vendor_type, contact_person, email, phone, gstin, status) VALUES (?,?,?,?,?,?,?)').bind(company_name, vendor_type || 'manufacturer', full_name, email.toLowerCase().trim(), phone || null, gstin || null, 'active').run()
      vendorId = vResult.meta.last_row_id
    }

    const uResult = await c.env.DB.prepare('INSERT INTO users (email, password_hash, full_name, role, vendor_id, phone) VALUES (?,?,?,?,?,?)').bind(email.toLowerCase().trim(), passwordHash, full_name, userRole, vendorId, phone || null).run()

    // Auto login
    const sessionId = generateSessionId()
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
    await c.env.DB.prepare('INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)').bind(sessionId, uResult.meta.last_row_id, expiresAt).run()

    return c.json({
      session_id: sessionId,
      user: { id: uResult.meta.last_row_id, email: email.toLowerCase().trim(), full_name, role: userRole, vendor_id: vendorId, company_name: company_name || null }
    }, 201)
  } catch (e: any) {
    if (e.message?.includes('UNIQUE')) return c.json({ error: 'Email already registered' }, 409)
    return c.json({ error: 'Registration failed' }, 500)
  }
})

// GET current user (session validation)
app.get('/me', async (c) => {
  const sessionId = c.req.header('Authorization')?.replace('Bearer ', '')
  if (!sessionId) return c.json({ error: 'Not authenticated' }, 401)

  const session = await c.env.DB.prepare("SELECT s.*, u.id as user_id, u.email, u.full_name, u.role, u.vendor_id, u.avatar_url, u.phone, v.company_name FROM sessions s JOIN users u ON s.user_id = u.id LEFT JOIN vendors v ON u.vendor_id = v.id WHERE s.id = ? AND s.expires_at > datetime('now') AND u.is_active = 1").bind(sessionId).first()
  if (!session) return c.json({ error: 'Session expired' }, 401)

  return c.json({
    user: { id: session.user_id, email: session.email, full_name: session.full_name, role: session.role, vendor_id: session.vendor_id, company_name: session.company_name, avatar_url: session.avatar_url, phone: session.phone }
  })
})

// POST logout
app.post('/logout', async (c) => {
  const sessionId = c.req.header('Authorization')?.replace('Bearer ', '')
  if (sessionId) await c.env.DB.prepare('DELETE FROM sessions WHERE id = ?').bind(sessionId).run()
  return c.json({ message: 'Logged out' })
})

// PUT update profile
app.put('/profile', async (c) => {
  const sessionId = c.req.header('Authorization')?.replace('Bearer ', '')
  if (!sessionId) return c.json({ error: 'Not authenticated' }, 401)

  const session = await c.env.DB.prepare("SELECT user_id FROM sessions WHERE id = ? AND expires_at > datetime('now')").bind(sessionId).first()
  if (!session) return c.json({ error: 'Session expired' }, 401)

  const { full_name, phone, avatar_url } = await c.req.json()
  const fields: string[] = []
  const values: any[] = []
  if (full_name) { fields.push('full_name = ?'); values.push(full_name) }
  if (phone !== undefined) { fields.push('phone = ?'); values.push(phone) }
  if (avatar_url !== undefined) { fields.push('avatar_url = ?'); values.push(avatar_url) }
  if (fields.length === 0) return c.json({ error: 'No fields to update' }, 400)

  fields.push("updated_at = datetime('now')")
  values.push(session.user_id)
  await c.env.DB.prepare(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`).bind(...values).run()
  return c.json({ message: 'Profile updated' })
})

// PUT change password
app.put('/password', async (c) => {
  const sessionId = c.req.header('Authorization')?.replace('Bearer ', '')
  if (!sessionId) return c.json({ error: 'Not authenticated' }, 401)

  const session = await c.env.DB.prepare("SELECT user_id FROM sessions WHERE id = ? AND expires_at > datetime('now')").bind(sessionId).first()
  if (!session) return c.json({ error: 'Session expired' }, 401)

  const { current_password, new_password } = await c.req.json()
  if (!current_password || !new_password) return c.json({ error: 'Both passwords required' }, 400)
  if (new_password.length < 6) return c.json({ error: 'New password must be at least 6 characters' }, 400)

  const user = await c.env.DB.prepare('SELECT password_hash FROM users WHERE id = ?').bind(session.user_id).first()
  if (!user || atob(user.password_hash as string) !== current_password) return c.json({ error: 'Current password is incorrect' }, 401)

  await c.env.DB.prepare("UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?").bind(btoa(new_password), session.user_id).run()
  return c.json({ message: 'Password changed' })
})

// Admin: GET all users
app.get('/users', async (c) => {
  const sessionId = c.req.header('Authorization')?.replace('Bearer ', '')
  if (!sessionId) return c.json({ error: 'Not authenticated' }, 401)

  const session = await c.env.DB.prepare("SELECT u.role FROM sessions s JOIN users u ON s.user_id = u.id WHERE s.id = ? AND s.expires_at > datetime('now')").bind(sessionId).first()
  if (!session || session.role !== 'admin') return c.json({ error: 'Admin access required' }, 403)

  const users = await c.env.DB.prepare('SELECT u.id, u.email, u.full_name, u.role, u.vendor_id, u.is_active, u.last_login, u.created_at, v.company_name FROM users u LEFT JOIN vendors v ON u.vendor_id = v.id ORDER BY u.created_at DESC').all()
  return c.json({ users: users.results })
})

export default app
