// ============================================================
// TradeFlow Pro — B2B Wholesale Marketplace
// God-Level SaaS Platform with RBAC
// ============================================================

const API = '/api';
let currentPage = 'dashboard';
let currentUser = null;
let charts = {};

// ---- Session Management ----
function getSession() { return localStorage.getItem('tf_session'); }
function setSession(sid, user) { localStorage.setItem('tf_session', sid); localStorage.setItem('tf_user', JSON.stringify(user)); currentUser = user; }
function clearSession() { localStorage.removeItem('tf_session'); localStorage.removeItem('tf_user'); currentUser = null; }
function getStoredUser() { try { return JSON.parse(localStorage.getItem('tf_user')); } catch { return null; } }

// ---- Utility Functions ----
function fmt(n) { return new Intl.NumberFormat('en-IN', { style:'currency', currency:'INR', maximumFractionDigits:0 }).format(n||0); }
function fmtNum(n) { return new Intl.NumberFormat('en-IN').format(n||0); }
function fmtDate(d) { if (!d) return '—'; return new Date(d).toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' }); }
function badge(text, color) { const colors = { green:'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200', red:'bg-red-50 text-red-700 ring-1 ring-red-200', yellow:'bg-amber-50 text-amber-700 ring-1 ring-amber-200', blue:'bg-blue-50 text-blue-700 ring-1 ring-blue-200', gray:'bg-gray-100 text-gray-600 ring-1 ring-gray-200', purple:'bg-purple-50 text-purple-700 ring-1 ring-purple-200', indigo:'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200', orange:'bg-orange-50 text-orange-700 ring-1 ring-orange-200', cyan:'bg-cyan-50 text-cyan-700 ring-1 ring-cyan-200' }; return `<span class="badge ${colors[color]||colors.gray}">${text}</span>`; }
function statusColor(s) { const m = { active:'green', inactive:'gray', suspended:'red', pending:'yellow', confirmed:'blue', processing:'indigo', shipped:'cyan', delivered:'green', cancelled:'red', returned:'orange', open:'blue', quoted:'purple', negotiating:'yellow', accepted:'green', rejected:'red', expired:'gray', paid:'green', partial:'yellow', unpaid:'red', overdue:'red', preparing:'yellow', picked_up:'blue', in_transit:'indigo', out_for_delivery:'cyan', failed:'red' }; return m[s]||'gray'; }
function statusBadge(s) { return badge(s?.replace(/_/g,' ')||'—', statusColor(s)); }
function canAccess(roles) { if (!currentUser) return false; return roles.includes(currentUser.role); }

async function api(url, opts = {}) {
  try {
    const headers = { 'Content-Type': 'application/json' };
    const sid = getSession();
    if (sid) headers['Authorization'] = `Bearer ${sid}`;
    const res = await fetch(API + url, { ...opts, headers, body: opts.body ? JSON.stringify(opts.body) : undefined });
    if (res.status === 401) { clearSession(); renderApp(); return null; }
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Request failed');
    return data;
  } catch (e) { showToast(e.message, 'error'); throw e; }
}

function showToast(msg, type='success') {
  const c = document.getElementById('toastContainer');
  const styles = { success:'bg-emerald-600', error:'bg-red-600', info:'bg-brand-600', warning:'bg-amber-600' };
  const icons = { success:'fa-check-circle', error:'fa-circle-exclamation', info:'fa-info-circle', warning:'fa-triangle-exclamation' };
  const el = document.createElement('div');
  el.className = `toast ${styles[type]} text-white px-5 py-3.5 rounded-xl shadow-lg flex items-center gap-3 text-sm font-medium min-w-[300px]`;
  el.innerHTML = `<i class="fas ${icons[type]} text-lg opacity-90"></i><span class="flex-1">${msg}</span><button onclick="this.parentElement.remove()" class="opacity-60 hover:opacity-100"><i class="fas fa-times"></i></button>`;
  c.appendChild(el); setTimeout(() => el.remove(), 4000);
}

function showModal(html) { document.getElementById('modalContent').innerHTML = html; document.getElementById('modalOverlay').classList.remove('hidden'); }
function closeModal() { document.getElementById('modalOverlay').classList.add('hidden'); }
document.getElementById('modalOverlay')?.addEventListener('click', (e) => { if (e.target === e.currentTarget) closeModal(); });

// ============================================================
// APP ROUTER
// ============================================================
async function renderApp() {
  const sid = getSession();
  currentUser = getStoredUser();
  
  if (!sid || !currentUser) {
    // Check URL path
    const path = window.location.pathname;
    if (path === '/login' || path === '/register') renderAuthPage(path === '/register');
    else renderLandingPage();
    return;
  }
  
  // Validate session
  try {
    const data = await fetch(API + '/auth/me', { headers: { 'Authorization': `Bearer ${sid}` } });
    if (!data.ok) { clearSession(); renderLandingPage(); return; }
    const resp = await data.json();
    currentUser = resp.user;
    localStorage.setItem('tf_user', JSON.stringify(currentUser));
  } catch { clearSession(); renderLandingPage(); return; }
  
  renderDashboardShell();
}

// ============================================================
// LANDING PAGE
// ============================================================
function renderLandingPage() {
  document.body.style.background = '#0f0f23';
  document.getElementById('root').innerHTML = `
  <div class="min-h-screen grid-bg hero-gradient relative overflow-hidden">
    <!-- Floating Orbs -->
    <div class="orb w-[500px] h-[500px] bg-indigo-600/20 -top-40 -right-40 absolute"></div>
    <div class="orb w-[400px] h-[400px] bg-purple-600/15 bottom-20 -left-40 absolute" style="animation-delay:2s"></div>
    <div class="orb w-[300px] h-[300px] bg-cyan-500/10 top-1/2 right-1/4 absolute" style="animation-delay:4s"></div>

    <!-- Navbar -->
    <nav class="relative z-10 flex items-center justify-between px-8 lg:px-16 py-5">
      <div class="flex items-center gap-3">
        <div class="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/30">
          <i class="fas fa-bolt text-white text-lg"></i>
        </div>
        <span class="text-xl font-bold text-white">TradeFlow<span class="text-indigo-400">Pro</span></span>
      </div>
      <div class="hidden md:flex items-center gap-8">
        <a href="#features" class="text-gray-400 hover:text-white text-sm font-medium transition-colors">Features</a>
        <a href="#modules" class="text-gray-400 hover:text-white text-sm font-medium transition-colors">Modules</a>
        <a href="#pricing" class="text-gray-400 hover:text-white text-sm font-medium transition-colors">Pricing</a>
      </div>
      <div class="flex items-center gap-3">
        <button onclick="goToLogin()" class="text-gray-300 hover:text-white px-4 py-2 text-sm font-medium transition-colors">Sign In</button>
        <button onclick="goToRegister()" class="bg-gradient-to-r from-indigo-600 to-purple-600 text-white px-5 py-2.5 rounded-xl text-sm font-semibold hover:shadow-lg hover:shadow-indigo-500/30 transition-all hover:-translate-y-0.5">Get Started Free</button>
      </div>
    </nav>

    <!-- Hero -->
    <section class="relative z-10 px-8 lg:px-16 pt-20 pb-32 max-w-7xl mx-auto">
      <div class="text-center max-w-4xl mx-auto">
        <div class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass-card text-xs font-medium text-indigo-300 mb-8">
          <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
          Enterprise B2B Platform · Trusted by 500+ Businesses
        </div>
        <h1 class="text-5xl lg:text-7xl font-black text-white leading-[1.1] mb-6">
          The Future of <br><span class="gradient-text">Wholesale Trading</span>
        </h1>
        <p class="text-lg lg:text-xl text-gray-400 max-w-2xl mx-auto mb-10 leading-relaxed">
          Connect manufacturers, distributors & retailers on one intelligent platform. Automate procurement, streamline logistics & scale your B2B operations globally.
        </p>
        <div class="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
          <button onclick="goToRegister()" class="bg-gradient-to-r from-indigo-600 to-purple-600 text-white px-8 py-4 rounded-2xl text-base font-bold hover:shadow-2xl hover:shadow-indigo-500/30 transition-all hover:-translate-y-1 flex items-center gap-3 w-full sm:w-auto justify-center">
            <span>Start Free Trial</span><i class="fas fa-arrow-right"></i>
          </button>
          <button onclick="goToLogin()" class="glass-card text-white px-8 py-4 rounded-2xl text-base font-semibold hover:bg-white/10 transition-all flex items-center gap-3 w-full sm:w-auto justify-center">
            <i class="fas fa-play-circle text-indigo-400"></i><span>View Demo</span>
          </button>
        </div>
        
        <!-- Stats -->
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-3xl mx-auto">
          ${['₹500Cr+|Trade Volume', '500+|Businesses', '50K+|Products', '99.9%|Uptime'].map(s => { const [v,l] = s.split('|'); return `<div class="glass-card rounded-2xl p-4"><p class="text-2xl font-black text-white">${v}</p><p class="text-xs text-gray-500 mt-1">${l}</p></div>`; }).join('')}
        </div>
      </div>
    </section>

    <!-- Features -->
    <section id="features" class="relative z-10 px-8 lg:px-16 pb-32 max-w-7xl mx-auto">
      <div class="text-center mb-16">
        <h2 class="text-3xl lg:text-4xl font-bold text-white mb-4">Everything You Need to <span class="gradient-text">Scale</span></h2>
        <p class="text-gray-400 max-w-xl mx-auto">Built for enterprise-grade wholesale operations with cutting-edge features.</p>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        ${[
          ['fa-users-gear','Vendor Management','Onboard and manage manufacturers, distributors & retailers with full profiles, ratings & analytics.','indigo'],
          ['fa-boxes-stacked','Smart Catalog','AI-powered product catalog with multi-tier bulk pricing, HSN codes & inventory sync.','purple'],
          ['fa-file-invoice','RFQ Engine','Automated Request for Quotation with multi-vendor bidding, negotiation & acceptance workflow.','cyan'],
          ['fa-truck-fast','Shipment Tracking','Real-time shipment tracking with carrier integration, ETAs & delivery confirmations.','emerald'],
          ['fa-file-invoice-dollar','GST Invoicing','Auto-generate GST-compliant invoices with CGST/SGST/IGST, HSN codes & e-way bills.','amber'],
          ['fa-chart-line','Analytics & BI','Revenue dashboards, vendor performance, inventory insights & predictive analytics.','rose']
        ].map(([icon, title, desc, color]) => `
          <div class="glass-card rounded-2xl p-6 hover:border-${color}-500/30 transition-all group hover:-translate-y-1 duration-300">
            <div class="w-12 h-12 rounded-xl bg-${color}-500/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
              <i class="fas ${icon} text-${color}-400 text-xl"></i>
            </div>
            <h3 class="text-lg font-bold text-white mb-2">${title}</h3>
            <p class="text-sm text-gray-400 leading-relaxed">${desc}</p>
          </div>
        `).join('')}
      </div>
    </section>

    <!-- CTA -->
    <section class="relative z-10 px-8 lg:px-16 pb-20 max-w-4xl mx-auto text-center">
      <div class="glass-card rounded-3xl p-12 border-indigo-500/20">
        <h2 class="text-3xl font-bold text-white mb-4">Ready to Transform Your B2B Operations?</h2>
        <p class="text-gray-400 mb-8">Join 500+ businesses already using TradeFlow Pro</p>
        <button onclick="goToRegister()" class="bg-gradient-to-r from-indigo-600 to-purple-600 text-white px-8 py-4 rounded-2xl text-base font-bold hover:shadow-2xl hover:shadow-indigo-500/30 transition-all hover:-translate-y-1">
          Get Started — It's Free <i class="fas fa-arrow-right ml-2"></i>
        </button>
      </div>
    </section>

    <!-- Footer -->
    <footer class="relative z-10 border-t border-white/5 px-8 py-8">
      <div class="max-w-7xl mx-auto flex items-center justify-between">
        <div class="flex items-center gap-2"><div class="w-7 h-7 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center"><i class="fas fa-bolt text-white text-xs"></i></div><span class="text-sm font-semibold text-gray-400">TradeFlow Pro</span></div>
        <p class="text-xs text-gray-600">© 2026 TradeFlow Pro. All rights reserved.</p>
      </div>
    </footer>
  </div>`;
}

function goToLogin() { window.history.pushState({}, '', '/login'); renderAuthPage(false); }
function goToRegister() { window.history.pushState({}, '', '/register'); renderAuthPage(true); }

// ============================================================
// AUTH PAGE (Login + Register)
// ============================================================
function renderAuthPage(isRegister = false) {
  document.body.style.background = '#0f0f23';
  document.getElementById('root').innerHTML = `
  <div class="login-bg min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
    <div class="orb w-[600px] h-[600px] bg-indigo-600/20 -top-60 -right-60 absolute"></div>
    <div class="orb w-[400px] h-[400px] bg-purple-600/20 bottom-20 -left-40 absolute" style="animation-delay:3s"></div>
    
    <div class="relative z-10 w-full max-w-md">
      <!-- Logo -->
      <div class="text-center mb-8">
        <div class="inline-flex items-center gap-3 mb-6">
          <div class="w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-500/30">
            <i class="fas fa-bolt text-white text-xl"></i>
          </div>
          <span class="text-2xl font-bold text-white">TradeFlow<span class="text-indigo-400">Pro</span></span>
        </div>
        <h2 class="text-2xl font-bold text-white">${isRegister ? 'Create your account' : 'Welcome back'}</h2>
        <p class="text-gray-400 text-sm mt-2">${isRegister ? 'Start your free trial — no credit card required' : 'Sign in to your workspace'}</p>
      </div>

      <!-- Form -->
      <div class="login-card rounded-3xl p-8 shadow-depth">
        <form onsubmit="${isRegister ? 'handleRegister(event)' : 'handleLogin(event)'}" class="space-y-4">
          ${isRegister ? `
            <div><label class="block text-sm font-semibold text-gray-700 mb-1.5">Full Name</label><input name="full_name" required class="input-field w-full rounded-xl px-4 py-3 text-sm bg-gray-50 focus:bg-white outline-none" placeholder="John Doe"></div>
            <div><label class="block text-sm font-semibold text-gray-700 mb-1.5">I am a</label>
              <div class="grid grid-cols-2 gap-3">
                <label class="relative"><input type="radio" name="role" value="buyer" checked class="peer sr-only"><div class="peer-checked:border-indigo-500 peer-checked:bg-indigo-50 border-2 border-gray-200 rounded-xl p-3 text-center cursor-pointer transition-all hover:border-indigo-300"><i class="fas fa-shopping-cart text-lg mb-1 text-indigo-500"></i><p class="text-xs font-semibold">Buyer / Retailer</p></div></label>
                <label class="relative"><input type="radio" name="role" value="vendor" class="peer sr-only"><div class="peer-checked:border-purple-500 peer-checked:bg-purple-50 border-2 border-gray-200 rounded-xl p-3 text-center cursor-pointer transition-all hover:border-purple-300"><i class="fas fa-industry text-lg mb-1 text-purple-500"></i><p class="text-xs font-semibold">Vendor / Seller</p></div></label>
              </div>
            </div>
            <div id="vendorFields" class="hidden space-y-3">
              <div><label class="block text-sm font-semibold text-gray-700 mb-1.5">Company Name</label><input name="company_name" class="input-field w-full rounded-xl px-4 py-3 text-sm bg-gray-50 focus:bg-white outline-none" placeholder="Your Company Pvt Ltd"></div>
              <div class="grid grid-cols-2 gap-3">
                <div><label class="block text-sm font-semibold text-gray-700 mb-1.5">Type</label><select name="vendor_type" class="input-field w-full rounded-xl px-4 py-3 text-sm bg-gray-50 outline-none"><option value="manufacturer">Manufacturer</option><option value="distributor">Distributor</option></select></div>
                <div><label class="block text-sm font-semibold text-gray-700 mb-1.5">GSTIN</label><input name="gstin" class="input-field w-full rounded-xl px-4 py-3 text-sm bg-gray-50 focus:bg-white outline-none" placeholder="Optional"></div>
              </div>
            </div>
          ` : ''}
          <div><label class="block text-sm font-semibold text-gray-700 mb-1.5">Email Address</label><input type="email" name="email" required class="input-field w-full rounded-xl px-4 py-3 text-sm bg-gray-50 focus:bg-white outline-none" placeholder="you@company.com"></div>
          <div><label class="block text-sm font-semibold text-gray-700 mb-1.5">Password</label><input type="password" name="password" required minlength="6" class="input-field w-full rounded-xl px-4 py-3 text-sm bg-gray-50 focus:bg-white outline-none" placeholder="${isRegister ? 'Min 6 characters' : '••••••••'}"></div>
          <button type="submit" id="authBtn" class="btn-primary w-full text-white py-3.5 rounded-xl text-sm font-bold mt-2">${isRegister ? 'Create Account' : 'Sign In'}</button>
        </form>
        
        <div class="mt-6 text-center text-sm text-gray-500">
          ${isRegister ? 'Already have an account?' : "Don't have an account?"} 
          <button onclick="${isRegister ? 'goToLogin()' : 'goToRegister()'}" class="text-indigo-600 font-semibold hover:underline ml-1">${isRegister ? 'Sign In' : 'Sign Up Free'}</button>
        </div>

        ${!isRegister ? `<div class="mt-6 pt-6 border-t border-gray-100">
          <p class="text-xs text-gray-400 text-center mb-3">Demo Accounts (password: password123)</p>
          <div class="grid grid-cols-3 gap-2">
            <button onclick="demoLogin('admin@b2bmarket.in')" class="text-xs bg-indigo-50 text-indigo-700 py-2 px-2 rounded-lg font-medium hover:bg-indigo-100 transition-colors">Admin</button>
            <button onclick="demoLogin('rajesh@techcorp.in')" class="text-xs bg-purple-50 text-purple-700 py-2 px-2 rounded-lg font-medium hover:bg-purple-100 transition-colors">Vendor</button>
            <button onclick="demoLogin('amit@retailmax.in')" class="text-xs bg-cyan-50 text-cyan-700 py-2 px-2 rounded-lg font-medium hover:bg-cyan-100 transition-colors">Buyer</button>
          </div>
        </div>` : ''}
      </div>
    </div>
  </div>`;

  // Show vendor fields dynamically
  if (isRegister) {
    setTimeout(() => {
      document.querySelectorAll('input[name="role"]').forEach(r => {
        r.addEventListener('change', (e) => {
          document.getElementById('vendorFields').classList.toggle('hidden', e.target.value !== 'vendor');
        });
      });
    }, 100);
  }
}

async function handleLogin(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const btn = document.getElementById('authBtn');
  btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Signing in...';
  try {
    const data = await api('/auth/login', { method:'POST', body:{ email: fd.get('email'), password: fd.get('password') } });
    if (data) { setSession(data.session_id, data.user); showToast(`Welcome back, ${data.user.full_name}!`); window.history.pushState({}, '', '/dashboard'); renderDashboardShell(); }
  } catch {} finally { btn.disabled = false; btn.textContent = 'Sign In'; }
}

async function handleRegister(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const btn = document.getElementById('authBtn');
  btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Creating account...';
  try {
    const body = { email: fd.get('email'), password: fd.get('password'), full_name: fd.get('full_name'), role: fd.get('role'), company_name: fd.get('company_name'), vendor_type: fd.get('vendor_type'), gstin: fd.get('gstin') };
    const data = await api('/auth/register', { method:'POST', body });
    if (data) { setSession(data.session_id, data.user); showToast('Account created! Welcome to TradeFlow Pro'); window.history.pushState({}, '', '/dashboard'); renderDashboardShell(); }
  } catch {} finally { btn.disabled = false; btn.textContent = 'Create Account'; }
}

async function demoLogin(email) {
  try {
    const data = await api('/auth/login', { method:'POST', body:{ email, password:'password123' } });
    if (data) { setSession(data.session_id, data.user); showToast(`Welcome, ${data.user.full_name}! (${data.user.role})`); window.history.pushState({}, '', '/dashboard'); renderDashboardShell(); }
  } catch {}
}

async function handleLogout() {
  await api('/auth/logout', { method:'POST' }).catch(()=>{});
  clearSession(); showToast('Logged out successfully', 'info'); window.history.pushState({}, '', '/'); renderLandingPage();
}

// ============================================================
// DASHBOARD SHELL (After Login)
// ============================================================
function renderDashboardShell() {
  document.body.style.background = '';
  const u = currentUser;
  const roleIcon = { admin:'fa-shield-halved', vendor:'fa-industry', buyer:'fa-cart-shopping' };
  const roleLabel = { admin:'Administrator', vendor:'Vendor', buyer:'Buyer' };
  const roleColor = { admin:'from-indigo-500 to-purple-600', vendor:'from-purple-500 to-pink-600', buyer:'from-cyan-500 to-blue-600' };
  
  // Role-based menu items
  const menuItems = getMenuForRole(u.role);
  
  document.getElementById('root').innerHTML = `
  <div class="flex min-h-screen app-bg">
    <!-- Sidebar -->
    <aside class="w-[260px] sidebar-gradient flex flex-col fixed h-full z-30 shadow-xl">
      <div class="p-5 border-b border-white/10">
        <div class="flex items-center gap-3">
          <div class="w-9 h-9 bg-gradient-to-br from-indigo-400 to-purple-500 rounded-xl flex items-center justify-center shadow-md">
            <i class="fas fa-bolt text-white text-sm"></i>
          </div>
          <div><h1 class="text-base font-bold text-white leading-tight">TradeFlow<span class="text-indigo-300">Pro</span></h1><p class="text-[10px] text-indigo-300/60 font-medium uppercase tracking-wider">B2B Marketplace</p></div>
        </div>
      </div>
      <nav class="flex-1 py-4 overflow-y-auto px-3 space-y-1">
        ${menuItems.map(item => item.separator ? `<div class="pt-4 pb-2"><p class="px-3 text-[10px] font-bold text-indigo-300/40 uppercase tracking-[0.15em]">${item.label}</p></div>` : `
          <a onclick="navigate('${item.page}')" class="sidebar-link flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer text-sm font-medium text-indigo-100/80 hover:text-white" data-page="${item.page}">
            <i class="fas ${item.icon} w-5 text-center text-indigo-300/50"></i><span>${item.label}</span>
            ${item.badge ? `<span class="ml-auto text-[10px] bg-indigo-500/30 text-indigo-200 px-2 py-0.5 rounded-full font-bold">${item.badge}</span>` : ''}
          </a>`).join('')}
      </nav>
      <div class="p-4 border-t border-white/10">
        <div class="flex items-center gap-3">
          <div class="w-9 h-9 bg-gradient-to-br ${roleColor[u.role]} rounded-xl flex items-center justify-center shadow-md">
            <i class="fas ${roleIcon[u.role]} text-white text-xs"></i>
          </div>
          <div class="flex-1 min-w-0">
            <p class="text-sm font-semibold text-white truncate">${u.full_name}</p>
            <p class="text-[10px] text-indigo-300/60">${roleLabel[u.role]}${u.company_name ? ' · '+u.company_name : ''}</p>
          </div>
          <button onclick="handleLogout()" class="text-indigo-300/50 hover:text-red-300 transition-colors p-1" title="Logout">
            <i class="fas fa-right-from-bracket"></i>
          </button>
        </div>
      </div>
    </aside>

    <!-- Main -->
    <main class="flex-1 ml-[260px]">
      <!-- Top Bar -->
      <header class="bg-white/80 backdrop-blur-xl border-b border-gray-100 sticky top-0 z-20">
        <div class="flex items-center justify-between px-6 py-3">
          <div class="flex items-center gap-4 flex-1">
            <div class="relative w-80">
              <i class="fas fa-search absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-300 text-sm"></i>
              <input id="globalSearch" type="text" placeholder="Search anything..." class="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-100 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-300 focus:bg-white transition-all" onkeyup="handleSearch(event)">
              <div id="searchResults" class="absolute top-full left-0 w-full bg-white border border-gray-100 rounded-2xl shadow-depth mt-2 hidden z-50 max-h-80 overflow-y-auto"></div>
            </div>
          </div>
          <div class="flex items-center gap-3">
            <button class="relative p-2.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all">
              <i class="fas fa-bell"></i><span class="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full ring-2 ring-white"></span>
            </button>
            <div class="h-8 w-px bg-gray-200"></div>
            <button onclick="showProfileModal()" class="flex items-center gap-2 hover:bg-gray-50 rounded-xl px-3 py-2 transition-all">
              <div class="w-8 h-8 bg-gradient-to-br ${roleColor[u.role]} rounded-lg flex items-center justify-center"><i class="fas fa-user text-white text-xs"></i></div>
              <span class="text-sm font-medium text-gray-700">${u.full_name.split(' ')[0]}</span>
              <i class="fas fa-chevron-down text-xs text-gray-400"></i>
            </button>
          </div>
        </div>
      </header>
      <div id="pageContent" class="p-6"></div>
    </main>
  </div>`;

  const path = window.location.pathname.replace(/^\/+/,'');
  navigate(path || 'dashboard');
}

function getMenuForRole(role) {
  const items = [
    { separator: true, label: 'Overview' },
    { page:'dashboard', icon:'fa-chart-line', label:'Dashboard' }
  ];
  if (role === 'admin') {
    items.push({ separator:true, label:'Management' });
    items.push({ page:'vendors', icon:'fa-building', label:'Vendors' });
    items.push({ page:'products', icon:'fa-boxes-stacked', label:'Products' });
    items.push({ page:'users', icon:'fa-users-gear', label:'Users & RBAC' });
    items.push({ separator:true, label:'Operations' });
    items.push({ page:'rfqs', icon:'fa-file-invoice', label:'RFQ Engine' });
    items.push({ page:'orders', icon:'fa-cart-shopping', label:'Orders' });
    items.push({ page:'shipments', icon:'fa-truck-fast', label:'Shipments' });
    items.push({ page:'invoices', icon:'fa-file-invoice-dollar', label:'Invoices' });
    items.push({ separator:true, label:'Insights' });
    items.push({ page:'analytics', icon:'fa-chart-pie', label:'Analytics' });
    items.push({ page:'inventory', icon:'fa-warehouse', label:'Inventory' });
  } else if (role === 'vendor') {
    items.push({ separator:true, label:'My Business' });
    items.push({ page:'products', icon:'fa-boxes-stacked', label:'My Products' });
    items.push({ page:'rfqs', icon:'fa-file-invoice', label:'RFQ Requests' });
    items.push({ separator:true, label:'Operations' });
    items.push({ page:'orders', icon:'fa-cart-shopping', label:'Orders' });
    items.push({ page:'shipments', icon:'fa-truck-fast', label:'Shipments' });
    items.push({ page:'invoices', icon:'fa-file-invoice-dollar', label:'Invoices' });
    items.push({ separator:true, label:'Insights' });
    items.push({ page:'analytics', icon:'fa-chart-pie', label:'Analytics' });
    items.push({ page:'inventory', icon:'fa-warehouse', label:'Inventory' });
  } else {
    items.push({ separator:true, label:'Procurement' });
    items.push({ page:'products', icon:'fa-boxes-stacked', label:'Product Catalog' });
    items.push({ page:'rfqs', icon:'fa-file-invoice', label:'My RFQs' });
    items.push({ page:'orders', icon:'fa-cart-shopping', label:'My Orders' });
    items.push({ separator:true, label:'Tracking' });
    items.push({ page:'shipments', icon:'fa-truck-fast', label:'Shipments' });
    items.push({ page:'invoices', icon:'fa-file-invoice-dollar', label:'Invoices' });
  }
  return items;
}

// ---- Navigation ----
function navigate(page) {
  currentPage = page;
  document.querySelectorAll('.sidebar-link').forEach(l => l.classList.remove('active'));
  document.querySelector(`[data-page="${page}"]`)?.classList.add('active');
  Object.values(charts).forEach(ch => ch.destroy?.());
  charts = {};
  const loaders = { dashboard:loadDashboard, vendors:loadVendors, products:loadProducts, rfqs:loadRFQs, orders:loadOrders, shipments:loadShipments, invoices:loadInvoices, analytics:loadAnalytics, inventory:loadInventory, users:loadUsers };
  (loaders[page] || loadDashboard)();
  if (page !== 'dashboard') window.history.pushState({}, '', `/${page}`);
}

// ---- Search ----
let searchTimeout;
function handleSearch(e) {
  clearTimeout(searchTimeout);
  const q = e.target.value.trim();
  if (q.length < 2) { document.getElementById('searchResults').classList.add('hidden'); return; }
  searchTimeout = setTimeout(async () => {
    const data = await api(`/search?q=${encodeURIComponent(q)}`);
    const box = document.getElementById('searchResults');
    let html = '';
    if (data.products?.length) { html += '<div class="p-3 text-[10px] font-bold text-gray-400 uppercase tracking-wider">Products</div>'; data.products.forEach(p => { html += `<a onclick="navigate('products');document.getElementById('searchResults').classList.add('hidden')" class="flex items-center gap-3 px-4 py-2.5 hover:bg-indigo-50 cursor-pointer transition-colors"><div class="w-8 h-8 bg-indigo-50 rounded-lg flex items-center justify-center"><i class="fas fa-box text-indigo-400 text-xs"></i></div><div><p class="text-sm font-medium text-gray-800">${p.name}</p><p class="text-[11px] text-gray-400">${p.sku} · ${fmt(p.base_price)}</p></div></a>`; }); }
    if (data.vendors?.length) { html += '<div class="p-3 text-[10px] font-bold text-gray-400 uppercase tracking-wider border-t">Vendors</div>'; data.vendors.forEach(v => { html += `<a onclick="navigate('vendors');document.getElementById('searchResults').classList.add('hidden')" class="flex items-center gap-3 px-4 py-2.5 hover:bg-purple-50 cursor-pointer transition-colors"><div class="w-8 h-8 bg-purple-50 rounded-lg flex items-center justify-center"><i class="fas fa-building text-purple-400 text-xs"></i></div><div><p class="text-sm font-medium text-gray-800">${v.company_name}</p><p class="text-[11px] text-gray-400">${v.vendor_type} · ${v.city||''}</p></div></a>`; }); }
    if (data.orders?.length) { html += '<div class="p-3 text-[10px] font-bold text-gray-400 uppercase tracking-wider border-t">Orders</div>'; data.orders.forEach(o => { html += `<a onclick="navigate('orders');document.getElementById('searchResults').classList.add('hidden')" class="flex items-center gap-3 px-4 py-2.5 hover:bg-cyan-50 cursor-pointer transition-colors"><div class="w-8 h-8 bg-cyan-50 rounded-lg flex items-center justify-center"><i class="fas fa-receipt text-cyan-400 text-xs"></i></div><div><p class="text-sm font-medium text-gray-800">${o.order_number}</p><p class="text-[11px] text-gray-400">${fmt(o.total_amount)}</p></div></a>`; }); }
    if (!html) html = '<div class="p-8 text-center"><i class="fas fa-search text-2xl text-gray-200 mb-2"></i><p class="text-sm text-gray-400">No results found</p></div>';
    box.innerHTML = html; box.classList.remove('hidden');
  }, 300);
}
document.addEventListener('click', (e) => { if (!e.target.closest('#globalSearch') && !e.target.closest('#searchResults')) document.getElementById('searchResults')?.classList.add('hidden'); });

// Profile Modal
function showProfileModal() {
  const u = currentUser;
  showModal(`<div class="p-8">
    <div class="flex items-center justify-between mb-6"><h3 class="text-xl font-bold text-gray-900">Profile Settings</h3><button onclick="closeModal()" class="text-gray-400 hover:text-gray-600 p-1"><i class="fas fa-times text-lg"></i></button></div>
    <div class="flex items-center gap-4 mb-6 p-4 bg-gradient-to-r from-indigo-50 to-purple-50 rounded-2xl">
      <div class="w-14 h-14 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-md"><i class="fas fa-user text-white text-xl"></i></div>
      <div><p class="font-bold text-gray-900">${u.full_name}</p><p class="text-sm text-gray-500">${u.email}</p><p class="text-xs text-indigo-600 font-semibold mt-0.5">${u.role.toUpperCase()}${u.company_name?' · '+u.company_name:''}</p></div>
    </div>
    <div class="space-y-4">
      <div class="grid grid-cols-2 gap-4 text-sm">
        <div class="p-3 bg-gray-50 rounded-xl"><p class="text-xs text-gray-400 mb-1">Role</p><p class="font-semibold capitalize">${u.role}</p></div>
        <div class="p-3 bg-gray-50 rounded-xl"><p class="text-xs text-gray-400 mb-1">Vendor ID</p><p class="font-semibold">${u.vendor_id||'N/A'}</p></div>
      </div>
      <button onclick="handleLogout()" class="w-full mt-4 py-3 bg-red-50 text-red-600 font-semibold rounded-xl hover:bg-red-100 transition-colors"><i class="fas fa-right-from-bracket mr-2"></i>Sign Out</button>
    </div>
  </div>`);
}

// ============================================================
// DASHBOARD
// ============================================================
async function loadDashboard() {
  const el = document.getElementById('pageContent');
  el.innerHTML = '<div class="flex items-center justify-center h-64"><div class="w-10 h-10 border-3 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div></div>';
  try {
    const data = await api('/analytics/dashboard');
    el.innerHTML = `<div class="fade-in">
      <div class="flex items-center justify-between mb-8">
        <div><h2 class="text-2xl font-bold text-gray-900">Welcome back, ${currentUser.full_name.split(' ')[0]} 👋</h2><p class="text-sm text-gray-500 mt-1">Here's what's happening with your marketplace today</p></div>
        <div class="flex items-center gap-2 text-xs text-gray-400 bg-white px-4 py-2 rounded-xl border border-gray-100"><i class="fas fa-clock mr-1"></i>${new Date().toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'})}</div>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        ${statCard('Total Revenue', fmt(data.revenue.total), 'fa-indian-rupee-sign', 'indigo', `Avg: ${fmt(data.revenue.avg_order_value)}`, '+12.5%')}
        ${statCard('Active Orders', fmtNum(data.orders.active), 'fa-cart-shopping', 'blue', `${fmtNum(data.orders.delivered)} delivered`, '')}
        ${statCard('Vendors', fmtNum(data.vendors.active), 'fa-building', 'purple', `${fmtNum(data.vendors.total)} total`, '+3')}
        ${statCard('Open RFQs', fmtNum(data.rfqs.open), 'fa-file-invoice', 'amber', `${fmtNum(data.rfqs.total)} total`, '')}
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        ${statCard('Products', fmtNum(data.products.active), 'fa-boxes-stacked', 'cyan', `${data.products.low_stock} low stock`, '')}
        ${statCard('In Transit', fmtNum(data.shipments.in_transit), 'fa-truck-fast', 'emerald', `${fmtNum(data.shipments.delivered)} delivered`, '')}
        ${statCard('Outstanding', fmt(data.invoices.outstanding), 'fa-file-invoice-dollar', 'orange', `${data.invoices.overdue} overdue`, '')}
        ${statCard('Low Stock', data.products.low_stock, 'fa-triangle-exclamation', 'red', 'Need reorder', '')}
      </div>
      ${data.lowStockProducts?.length ? `<div class="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <div class="flex items-center gap-3 mb-4"><div class="w-8 h-8 bg-amber-50 rounded-lg flex items-center justify-center"><i class="fas fa-triangle-exclamation text-amber-500"></i></div><h3 class="text-base font-bold text-gray-900">Low Stock Alerts</h3></div>
        <div class="overflow-x-auto"><table class="w-full text-sm"><thead><tr class="border-b border-gray-100"><th class="text-left py-3 text-xs font-semibold text-gray-400 uppercase">Product</th><th class="text-left py-3 text-xs font-semibold text-gray-400 uppercase">SKU</th><th class="text-right py-3 text-xs font-semibold text-gray-400 uppercase">Stock</th><th class="text-right py-3 text-xs font-semibold text-gray-400 uppercase">Reorder Level</th><th class="text-center py-3 text-xs font-semibold text-gray-400 uppercase">Status</th></tr></thead>
        <tbody>${data.lowStockProducts.map(p=>`<tr class="table-row border-b border-gray-50"><td class="py-3 font-medium text-gray-800">${p.name}</td><td class="py-3 font-mono text-xs text-gray-500">${p.sku}</td><td class="py-3 text-right font-bold ${p.stock_quantity===0?'text-red-600':'text-amber-600'}">${fmtNum(p.stock_quantity)}</td><td class="py-3 text-right text-gray-500">${fmtNum(p.reorder_level)}</td><td class="py-3 text-center">${p.stock_quantity===0?badge('Out of Stock','red'):badge('Low','yellow')}</td></tr>`).join('')}</tbody></table></div>
      </div>` : ''}
    </div>`;
  } catch { el.innerHTML = '<div class="text-center py-20"><i class="fas fa-exclamation-circle text-4xl text-red-300 mb-4"></i><p class="text-gray-500">Failed to load dashboard</p></div>'; }
}

function statCard(title, value, icon, color, subtitle, trend) {
  const gradients = { indigo:'from-indigo-500 to-indigo-600', blue:'from-blue-500 to-blue-600', purple:'from-purple-500 to-purple-600', amber:'from-amber-500 to-amber-600', cyan:'from-cyan-500 to-cyan-600', emerald:'from-emerald-500 to-emerald-600', orange:'from-orange-500 to-orange-600', red:'from-red-500 to-red-600' };
  const bgs = { indigo:'bg-indigo-50', blue:'bg-blue-50', purple:'bg-purple-50', amber:'bg-amber-50', cyan:'bg-cyan-50', emerald:'bg-emerald-50', orange:'bg-orange-50', red:'bg-red-50' };
  return `<div class="stat-card bg-white rounded-2xl border border-gray-100 p-5 shadow-sm"><div class="flex items-start justify-between mb-3"><div class="w-10 h-10 ${bgs[color]} rounded-xl flex items-center justify-center"><i class="fas ${icon} text-${color}-600"></i></div>${trend?`<span class="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">${trend}</span>`:''}</div><p class="text-2xl font-black text-gray-900 counter">${value}</p><p class="text-xs text-gray-400 mt-1">${title}</p><p class="text-[11px] text-gray-400 mt-0.5">${subtitle}</p></div>`;
}

// ============================================================
// VENDORS
// ============================================================
async function loadVendors(page=1) {
  const el = document.getElementById('pageContent');
  el.innerHTML = '<div class="flex items-center justify-center h-64"><div class="w-10 h-10 border-3 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div></div>';
  const data = await api(`/vendors?page=${page}&limit=12`);
  el.innerHTML = `<div class="fade-in">
    <div class="flex items-center justify-between mb-6"><div><h2 class="text-2xl font-bold text-gray-900">Vendor Management</h2><p class="text-sm text-gray-500 mt-1">${data.total} registered vendors</p></div>
    ${canAccess(['admin'])?`<button onclick="showVendorForm()" class="btn-primary text-white px-5 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2"><i class="fas fa-plus"></i>Add Vendor</button>`:''}</div>
    <div class="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      <div class="overflow-x-auto"><table class="w-full text-sm"><thead class="bg-gray-50/80"><tr>
        <th class="text-left px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase">Company</th><th class="text-left px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase">Type</th><th class="text-left px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase">Contact</th><th class="text-left px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase">Location</th><th class="text-right px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase">Revenue</th><th class="text-center px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase">Rating</th><th class="text-center px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase">Status</th><th class="text-center px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase">Actions</th>
      </tr></thead><tbody>${data.vendors.map(v=>`<tr class="table-row border-b border-gray-50">
        <td class="px-5 py-3.5"><div class="flex items-center gap-3"><div class="w-9 h-9 bg-gradient-to-br from-indigo-100 to-purple-100 rounded-xl flex items-center justify-center"><i class="fas fa-building text-indigo-500 text-xs"></i></div><div><p class="font-semibold text-gray-800">${v.company_name}</p><p class="text-[11px] text-gray-400 font-mono">${v.gstin||'—'}</p></div></div></td>
        <td class="px-5 py-3.5">${badge(v.vendor_type, v.vendor_type==='manufacturer'?'indigo':v.vendor_type==='distributor'?'purple':'cyan')}</td>
        <td class="px-5 py-3.5"><p class="text-gray-700">${v.contact_person}</p><p class="text-[11px] text-gray-400">${v.email}</p></td>
        <td class="px-5 py-3.5 text-gray-500 text-xs">${v.city||'—'}, ${v.state||'—'}</td>
        <td class="px-5 py-3.5 text-right font-bold text-gray-800">${fmt(v.total_revenue)}</td>
        <td class="px-5 py-3.5 text-center"><span class="text-amber-500"><i class="fas fa-star text-xs"></i></span> <span class="font-semibold">${v.rating}</span></td>
        <td class="px-5 py-3.5 text-center">${statusBadge(v.status)}</td>
        <td class="px-5 py-3.5 text-center"><button onclick="viewVendor(${v.id})" class="text-indigo-500 hover:text-indigo-700 p-1.5 hover:bg-indigo-50 rounded-lg transition-all"><i class="fas fa-eye"></i></button></td>
      </tr>`).join('')}</tbody></table></div>
      ${paginationHtml(data.total, data.page, 12, 'loadVendors')}
    </div></div>`;
}

async function viewVendor(id) {
  const data = await api(`/vendors/${id}`); const v = data.vendor, s = data.stats;
  showModal(`<div class="p-8"><div class="flex items-center justify-between mb-6"><h3 class="text-xl font-bold text-gray-900">${v.company_name}</h3><button onclick="closeModal()" class="text-gray-400 hover:text-gray-600"><i class="fas fa-times text-lg"></i></button></div>
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">${statCard('Products',s.products,'fa-box','indigo','Listed','')}\n${statCard('Orders',s.totalOrders,'fa-receipt','blue',s.pendingOrders+' pending','')}\n${statCard('Revenue',fmt(s.revenue),'fa-indian-rupee-sign','emerald','Total','')}\n${statCard('Rating',v.rating+' ⭐','fa-star','amber',v.total_orders+' reviews','')}</div>
    <div class="grid grid-cols-2 gap-4 text-sm"><div class="p-3 bg-gray-50 rounded-xl"><span class="text-gray-400 text-xs">Type</span><p class="font-semibold capitalize mt-0.5">${v.vendor_type}</p></div><div class="p-3 bg-gray-50 rounded-xl"><span class="text-gray-400 text-xs">GSTIN</span><p class="font-semibold font-mono mt-0.5">${v.gstin||'—'}</p></div><div class="p-3 bg-gray-50 rounded-xl"><span class="text-gray-400 text-xs">Email</span><p class="font-medium mt-0.5">${v.email}</p></div><div class="p-3 bg-gray-50 rounded-xl"><span class="text-gray-400 text-xs">Phone</span><p class="font-medium mt-0.5">${v.phone||'—'}</p></div><div class="col-span-2 p-3 bg-gray-50 rounded-xl"><span class="text-gray-400 text-xs">Address</span><p class="font-medium mt-0.5">${[v.address_line1,v.city,v.state,v.pincode].filter(Boolean).join(', ')||'—'}</p></div></div></div>`);
}

function showVendorForm() {
  showModal(`<div class="p-8"><div class="flex items-center justify-between mb-6"><h3 class="text-xl font-bold">Add Vendor</h3><button onclick="closeModal()" class="text-gray-400 hover:text-gray-600"><i class="fas fa-times text-lg"></i></button></div>
    <form onsubmit="submitVendor(event)" class="grid grid-cols-2 gap-4">
      <div class="col-span-2"><label class="block text-xs font-semibold text-gray-600 mb-1.5">Company Name *</label><input name="company_name" required class="input-field w-full rounded-xl px-4 py-2.5 text-sm bg-gray-50 outline-none"></div>
      <div><label class="block text-xs font-semibold text-gray-600 mb-1.5">Type *</label><select name="vendor_type" required class="input-field w-full rounded-xl px-4 py-2.5 text-sm bg-gray-50 outline-none"><option value="manufacturer">Manufacturer</option><option value="distributor">Distributor</option><option value="retailer">Retailer</option></select></div>
      <div><label class="block text-xs font-semibold text-gray-600 mb-1.5">Contact Person *</label><input name="contact_person" required class="input-field w-full rounded-xl px-4 py-2.5 text-sm bg-gray-50 outline-none"></div>
      <div><label class="block text-xs font-semibold text-gray-600 mb-1.5">Email *</label><input type="email" name="email" required class="input-field w-full rounded-xl px-4 py-2.5 text-sm bg-gray-50 outline-none"></div>
      <div><label class="block text-xs font-semibold text-gray-600 mb-1.5">Phone</label><input name="phone" class="input-field w-full rounded-xl px-4 py-2.5 text-sm bg-gray-50 outline-none"></div>
      <div><label class="block text-xs font-semibold text-gray-600 mb-1.5">GSTIN</label><input name="gstin" class="input-field w-full rounded-xl px-4 py-2.5 text-sm bg-gray-50 outline-none"></div>
      <div><label class="block text-xs font-semibold text-gray-600 mb-1.5">City</label><input name="city" class="input-field w-full rounded-xl px-4 py-2.5 text-sm bg-gray-50 outline-none"></div>
      <div><label class="block text-xs font-semibold text-gray-600 mb-1.5">State</label><input name="state" class="input-field w-full rounded-xl px-4 py-2.5 text-sm bg-gray-50 outline-none"></div>
      <div><label class="block text-xs font-semibold text-gray-600 mb-1.5">Pincode</label><input name="pincode" class="input-field w-full rounded-xl px-4 py-2.5 text-sm bg-gray-50 outline-none"></div>
      <div class="col-span-2 flex justify-end gap-3 mt-4"><button type="button" onclick="closeModal()" class="px-5 py-2.5 border border-gray-200 rounded-xl text-sm font-medium hover:bg-gray-50">Cancel</button><button type="submit" class="btn-primary text-white px-6 py-2.5 rounded-xl text-sm font-bold">Create Vendor</button></div>
    </form></div>`);
}
async function submitVendor(e) { e.preventDefault(); const fd=new FormData(e.target); await api('/vendors',{method:'POST',body:Object.fromEntries(fd)}); showToast('Vendor created!'); closeModal(); loadVendors(); }

// ============================================================
// PRODUCTS
// ============================================================
async function loadProducts(page=1) {
  const el = document.getElementById('pageContent');
  el.innerHTML = '<div class="flex items-center justify-center h-64"><div class="w-10 h-10 border-3 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div></div>';
  const params = currentUser.role==='vendor'&&currentUser.vendor_id ? `&vendor_id=${currentUser.vendor_id}` : '';
  const data = await api(`/products?page=${page}&limit=12${params}`);
  el.innerHTML = `<div class="fade-in">
    <div class="flex items-center justify-between mb-6"><div><h2 class="text-2xl font-bold text-gray-900">${currentUser.role==='buyer'?'Product Catalog':'My Products'}</h2><p class="text-sm text-gray-500 mt-1">${data.total} products</p></div>
    ${canAccess(['admin','vendor'])?`<button onclick="showProductForm()" class="btn-primary text-white px-5 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2"><i class="fas fa-plus"></i>Add Product</button>`:''}</div>
    <div class="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      <div class="overflow-x-auto"><table class="w-full text-sm"><thead class="bg-gray-50/80"><tr>
        <th class="text-left px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase">Product</th><th class="text-left px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase">SKU</th><th class="text-left px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase">Vendor</th><th class="text-right px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase">Price</th><th class="text-right px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase">Stock</th><th class="text-center px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase">GST</th><th class="text-center px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase">Status</th><th class="text-center px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase">Actions</th>
      </tr></thead><tbody>${data.products.map(p=>`<tr class="table-row border-b border-gray-50">
        <td class="px-5 py-3.5"><p class="font-semibold text-gray-800">${p.name}</p><p class="text-[11px] text-gray-400">${p.category_name||'—'} · ${p.unit}</p></td>
        <td class="px-5 py-3.5 font-mono text-xs text-gray-500">${p.sku}</td>
        <td class="px-5 py-3.5 text-gray-600 text-xs">${p.vendor_name||'—'}</td>
        <td class="px-5 py-3.5 text-right font-bold text-gray-800">${fmt(p.base_price)}</td>
        <td class="px-5 py-3.5 text-right"><span class="${p.stock_quantity<=10?'text-red-600 font-bold':'text-gray-700'}">${fmtNum(p.stock_quantity)}</span></td>
        <td class="px-5 py-3.5 text-center text-gray-500">${p.gst_rate}%</td>
        <td class="px-5 py-3.5 text-center">${statusBadge(p.status)}</td>
        <td class="px-5 py-3.5 text-center flex items-center justify-center gap-1"><button onclick="viewProduct(${p.id})" class="text-indigo-500 hover:text-indigo-700 p-1.5 hover:bg-indigo-50 rounded-lg transition-all"><i class="fas fa-eye"></i></button><button onclick="showBulkPricingModal(${p.id},'${p.name.replace(/'/g,'')}')" class="text-amber-500 hover:text-amber-700 p-1.5 hover:bg-amber-50 rounded-lg transition-all"><i class="fas fa-tags"></i></button></td>
      </tr>`).join('')}</tbody></table></div>
      ${paginationHtml(data.total, data.page, 12, 'loadProducts')}
    </div></div>`;
}

async function viewProduct(id) {
  const data = await api(`/products/${id}`); const p = data.product, bp = data.bulkPricing;
  showModal(`<div class="p-8"><div class="flex items-center justify-between mb-4"><h3 class="text-xl font-bold">${p.name}</h3><button onclick="closeModal()" class="text-gray-400 hover:text-gray-600"><i class="fas fa-times text-lg"></i></button></div>
    <div class="grid grid-cols-2 gap-4 text-sm mb-5">
      <div class="p-3 bg-gray-50 rounded-xl"><span class="text-gray-400 text-xs">Price</span><p class="font-bold text-indigo-600 text-lg mt-0.5">${fmt(p.base_price)}<span class="text-xs text-gray-400 ml-1">/${p.unit}</span></p></div>
      <div class="p-3 bg-gray-50 rounded-xl"><span class="text-gray-400 text-xs">Stock</span><p class="font-bold text-lg mt-0.5">${fmtNum(p.stock_quantity)}</p></div>
      <div class="p-3 bg-gray-50 rounded-xl"><span class="text-gray-400 text-xs">SKU</span><p class="font-mono mt-0.5">${p.sku}</p></div>
      <div class="p-3 bg-gray-50 rounded-xl"><span class="text-gray-400 text-xs">HSN / GST</span><p class="font-mono mt-0.5">${p.hsn_code||'—'} / ${p.gst_rate}%</p></div>
      <div class="p-3 bg-gray-50 rounded-xl"><span class="text-gray-400 text-xs">MOQ</span><p class="font-medium mt-0.5">${p.min_order_qty} ${p.unit}</p></div>
      <div class="p-3 bg-gray-50 rounded-xl"><span class="text-gray-400 text-xs">Vendor</span><p class="font-medium mt-0.5">${p.vendor_name||'—'}</p></div>
    </div>
    ${bp.length?`<h4 class="font-bold text-sm text-gray-700 mb-2">Bulk Pricing Tiers</h4><div class="grid grid-cols-${Math.min(bp.length,4)} gap-2 mb-4">${bp.map(t=>`<div class="p-3 bg-indigo-50 rounded-xl text-center"><p class="text-[10px] text-indigo-600 font-bold">${fmtNum(t.min_qty)}${t.max_qty?'-'+fmtNum(t.max_qty):'+'}  units</p><p class="text-lg font-black text-indigo-700">${fmt(t.price_per_unit)}</p>${t.discount_percent?`<p class="text-[10px] text-emerald-600 font-bold">-${t.discount_percent}% off</p>`:''}</div>`).join('')}</div>`:''}
    <div class="flex items-end gap-3 mt-4 p-4 bg-gray-50 rounded-xl"><div class="flex-1"><label class="text-xs font-semibold text-gray-600">Calculate Bulk Price</label><input type="number" id="calcQty" value="${p.min_order_qty}" min="1" class="input-field w-full rounded-xl px-4 py-2.5 text-sm mt-1 bg-white outline-none"></div><button onclick="calcPrice(${p.id})" class="btn-primary text-white px-5 py-2.5 rounded-xl text-sm font-bold">Calculate</button></div><div id="priceResult" class="mt-3"></div>
  </div>`);
}

async function calcPrice(pid) { const qty=document.getElementById('calcQty').value; const d=await api(`/products/${pid}/price?quantity=${qty}`); document.getElementById('priceResult').innerHTML=`<div class="bg-emerald-50 border border-emerald-100 p-4 rounded-xl"><div class="flex items-center justify-between"><div><p class="text-xs text-gray-500">Unit: ${fmt(d.unit_price)} ${d.discount_percent?`<span class="text-emerald-600 font-bold">(-${d.discount_percent}%)</span>`:''}</p><p class="text-xs text-gray-500">Tax: ${fmt(d.tax_amount)} (${d.tax_rate}%)</p></div><p class="text-2xl font-black text-emerald-700">${fmt(d.total)}</p></div></div>`; }

function showBulkPricingModal(pid, name) { showModal(`<div class="p-8"><div class="flex items-center justify-between mb-4"><h3 class="text-lg font-bold">Bulk Pricing: ${name}</h3><button onclick="closeModal()" class="text-gray-400 hover:text-gray-600"><i class="fas fa-times"></i></button></div><div id="tierRows"><div class="grid grid-cols-4 gap-3 mb-2 tier-row"><input type="number" placeholder="Min Qty" class="tier-min input-field rounded-xl px-3 py-2 text-sm bg-gray-50 outline-none"><input type="number" placeholder="Max Qty" class="tier-max input-field rounded-xl px-3 py-2 text-sm bg-gray-50 outline-none"><input type="number" step="0.01" placeholder="Price" class="tier-price input-field rounded-xl px-3 py-2 text-sm bg-gray-50 outline-none"><input type="number" step="0.01" placeholder="Disc %" class="tier-discount input-field rounded-xl px-3 py-2 text-sm bg-gray-50 outline-none"></div></div><button onclick="document.getElementById('tierRows').insertAdjacentHTML('beforeend','<div class=\\'grid grid-cols-4 gap-3 mb-2 tier-row\\'><input type=\\'number\\' placeholder=\\'Min\\' class=\\'tier-min input-field rounded-xl px-3 py-2 text-sm bg-gray-50 outline-none\\'><input type=\\'number\\' placeholder=\\'Max\\' class=\\'tier-max input-field rounded-xl px-3 py-2 text-sm bg-gray-50 outline-none\\'><input type=\\'number\\' step=\\'0.01\\' placeholder=\\'Price\\' class=\\'tier-price input-field rounded-xl px-3 py-2 text-sm bg-gray-50 outline-none\\'><input type=\\'number\\' step=\\'0.01\\' placeholder=\\'Disc %\\' class=\\'tier-discount input-field rounded-xl px-3 py-2 text-sm bg-gray-50 outline-none\\'></div>')" class="text-indigo-600 text-sm mt-2 hover:underline font-medium"><i class="fas fa-plus mr-1"></i>Add Tier</button><div class="flex justify-end gap-3 mt-6"><button onclick="closeModal()" class="px-5 py-2.5 border border-gray-200 rounded-xl text-sm font-medium">Cancel</button><button onclick="saveBulkPricing(${pid})" class="btn-primary text-white px-6 py-2.5 rounded-xl text-sm font-bold">Save</button></div></div>`); }
async function saveBulkPricing(pid) { const rows=document.querySelectorAll('.tier-row'); const tiers=[]; rows.forEach(r=>{const min=r.querySelector('.tier-min').value,max=r.querySelector('.tier-max').value,price=r.querySelector('.tier-price').value,disc=r.querySelector('.tier-discount').value; if(min&&price) tiers.push({min_qty:+min,max_qty:max?+max:null,price_per_unit:+price,discount_percent:+disc||0});}); await api(`/products/${pid}/bulk-pricing`,{method:'POST',body:{tiers}}); showToast('Bulk pricing saved'); closeModal(); }

function showProductForm() { showModal(`<div class="p-8"><div class="flex items-center justify-between mb-6"><h3 class="text-xl font-bold">Add Product</h3><button onclick="closeModal()" class="text-gray-400 hover:text-gray-600"><i class="fas fa-times text-lg"></i></button></div><form onsubmit="submitProduct(event)" class="grid grid-cols-2 gap-4"><div class="col-span-2"><label class="block text-xs font-semibold text-gray-600 mb-1.5">Name *</label><input name="name" required class="input-field w-full rounded-xl px-4 py-2.5 text-sm bg-gray-50 outline-none"></div><div><label class="block text-xs font-semibold text-gray-600 mb-1.5">SKU *</label><input name="sku" required class="input-field w-full rounded-xl px-4 py-2.5 text-sm bg-gray-50 outline-none"></div><div><label class="block text-xs font-semibold text-gray-600 mb-1.5">Vendor ID *</label><input name="vendor_id" type="number" required value="${currentUser.vendor_id||''}" class="input-field w-full rounded-xl px-4 py-2.5 text-sm bg-gray-50 outline-none"></div><div><label class="block text-xs font-semibold text-gray-600 mb-1.5">Base Price *</label><input name="base_price" type="number" step="0.01" required class="input-field w-full rounded-xl px-4 py-2.5 text-sm bg-gray-50 outline-none"></div><div><label class="block text-xs font-semibold text-gray-600 mb-1.5">Unit</label><select name="unit" class="input-field w-full rounded-xl px-4 py-2.5 text-sm bg-gray-50 outline-none"><option>piece</option><option>kg</option><option>meter</option><option>liter</option><option>box</option><option>carton</option></select></div><div><label class="block text-xs font-semibold text-gray-600 mb-1.5">Stock</label><input name="stock_quantity" type="number" value="0" class="input-field w-full rounded-xl px-4 py-2.5 text-sm bg-gray-50 outline-none"></div><div><label class="block text-xs font-semibold text-gray-600 mb-1.5">MOQ</label><input name="min_order_qty" type="number" value="1" class="input-field w-full rounded-xl px-4 py-2.5 text-sm bg-gray-50 outline-none"></div><div><label class="block text-xs font-semibold text-gray-600 mb-1.5">HSN Code</label><input name="hsn_code" class="input-field w-full rounded-xl px-4 py-2.5 text-sm bg-gray-50 outline-none"></div><div><label class="block text-xs font-semibold text-gray-600 mb-1.5">GST %</label><input name="gst_rate" type="number" value="18" class="input-field w-full rounded-xl px-4 py-2.5 text-sm bg-gray-50 outline-none"></div><div class="col-span-2 flex justify-end gap-3 mt-4"><button type="button" onclick="closeModal()" class="px-5 py-2.5 border border-gray-200 rounded-xl text-sm font-medium">Cancel</button><button type="submit" class="btn-primary text-white px-6 py-2.5 rounded-xl text-sm font-bold">Create</button></div></form></div>`); }
async function submitProduct(e) { e.preventDefault(); const fd=new FormData(e.target); const body={}; fd.forEach((v,k)=>body[k]=['vendor_id','base_price','stock_quantity','min_order_qty','gst_rate'].includes(k)?+v:v); await api('/products',{method:'POST',body}); showToast('Product created'); closeModal(); loadProducts(); }

// ============================================================
// ORDERS, RFQS, SHIPMENTS, INVOICES, ANALYTICS, INVENTORY, USERS
// (Compact implementations with new styling)
// ============================================================
async function loadRFQs(page=1) { const el=document.getElementById('pageContent'); el.innerHTML='<div class="flex items-center justify-center h-64"><div class="w-10 h-10 border-3 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div></div>'; const data=await api(`/rfqs?page=${page}&limit=12`); el.innerHTML=`<div class="fade-in"><div class="flex items-center justify-between mb-6"><div><h2 class="text-2xl font-bold text-gray-900">RFQ Engine</h2><p class="text-sm text-gray-500 mt-1">${data.total} requests</p></div><button onclick="showRFQForm()" class="btn-primary text-white px-5 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2"><i class="fas fa-plus"></i>New RFQ</button></div><div class="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden"><div class="overflow-x-auto"><table class="w-full text-sm"><thead class="bg-gray-50/80"><tr><th class="text-left px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase">RFQ #</th><th class="text-left px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase">Product</th><th class="text-left px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase">Buyer</th><th class="text-right px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase">Qty</th><th class="text-right px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase">Target</th><th class="text-center px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase">Quotes</th><th class="text-center px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase">Status</th><th class="text-center px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase">Expires</th></tr></thead><tbody>${data.rfqs.map(r=>`<tr class="table-row border-b border-gray-50"><td class="px-5 py-3.5 font-mono text-xs font-bold text-indigo-600">${r.rfq_number}</td><td class="px-5 py-3.5 font-medium">${r.product_name||'—'}</td><td class="px-5 py-3.5 text-gray-600">${r.buyer_name||'—'}</td><td class="px-5 py-3.5 text-right font-semibold">${fmtNum(r.quantity)}</td><td class="px-5 py-3.5 text-right">${r.target_price?fmt(r.target_price):'—'}</td><td class="px-5 py-3.5 text-center">${badge(r.quote_count,r.quote_count>0?'blue':'gray')}</td><td class="px-5 py-3.5 text-center">${statusBadge(r.status)}</td><td class="px-5 py-3.5 text-center text-xs text-gray-400">${fmtDate(r.expires_at)}</td></tr>`).join('')}</tbody></table></div>${paginationHtml(data.total,data.page,12,'loadRFQs')}</div></div>`; }
function showRFQForm() { showModal(`<div class="p-8"><div class="flex items-center justify-between mb-6"><h3 class="text-xl font-bold">New RFQ</h3><button onclick="closeModal()" class="text-gray-400 hover:text-gray-600"><i class="fas fa-times text-lg"></i></button></div><form onsubmit="submitRFQ(event)" class="grid grid-cols-2 gap-4"><div class="col-span-2"><label class="block text-xs font-semibold text-gray-600 mb-1.5">Product Name *</label><input name="product_name" required class="input-field w-full rounded-xl px-4 py-2.5 text-sm bg-gray-50 outline-none"></div><div><label class="block text-xs font-semibold text-gray-600 mb-1.5">Buyer ID *</label><input name="buyer_vendor_id" type="number" required value="${currentUser.vendor_id||''}" class="input-field w-full rounded-xl px-4 py-2.5 text-sm bg-gray-50 outline-none"></div><div><label class="block text-xs font-semibold text-gray-600 mb-1.5">Quantity *</label><input name="quantity" type="number" required class="input-field w-full rounded-xl px-4 py-2.5 text-sm bg-gray-50 outline-none"></div><div><label class="block text-xs font-semibold text-gray-600 mb-1.5">Target Price</label><input name="target_price" type="number" step="0.01" class="input-field w-full rounded-xl px-4 py-2.5 text-sm bg-gray-50 outline-none"></div><div><label class="block text-xs font-semibold text-gray-600 mb-1.5">Delivery Date</label><input name="delivery_date" type="date" class="input-field w-full rounded-xl px-4 py-2.5 text-sm bg-gray-50 outline-none"></div><div class="col-span-2"><label class="block text-xs font-semibold text-gray-600 mb-1.5">Requirements</label><textarea name="requirements" rows="2" class="input-field w-full rounded-xl px-4 py-2.5 text-sm bg-gray-50 outline-none"></textarea></div><div class="col-span-2 flex justify-end gap-3 mt-2"><button type="button" onclick="closeModal()" class="px-5 py-2.5 border border-gray-200 rounded-xl text-sm font-medium">Cancel</button><button type="submit" class="btn-primary text-white px-6 py-2.5 rounded-xl text-sm font-bold">Submit RFQ</button></div></form></div>`); }
async function submitRFQ(e) { e.preventDefault(); const fd=new FormData(e.target); const body={}; fd.forEach((v,k)=>{if(v)body[k]=['buyer_vendor_id','quantity','target_price'].includes(k)?+v:v;}); await api('/rfqs',{method:'POST',body}); showToast('RFQ submitted'); closeModal(); loadRFQs(); }

async function loadOrders(page=1) { const el=document.getElementById('pageContent'); el.innerHTML='<div class="flex items-center justify-center h-64"><div class="w-10 h-10 border-3 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div></div>'; const data=await api(`/orders?page=${page}&limit=12`); el.innerHTML=`<div class="fade-in"><div class="flex items-center justify-between mb-6"><div><h2 class="text-2xl font-bold text-gray-900">Order Processing</h2><p class="text-sm text-gray-500 mt-1">${data.total} orders</p></div></div><div class="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden"><div class="overflow-x-auto"><table class="w-full text-sm"><thead class="bg-gray-50/80"><tr><th class="text-left px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase">Order #</th><th class="text-left px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase">Buyer</th><th class="text-left px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase">Seller</th><th class="text-center px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase">Items</th><th class="text-right px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase">Amount</th><th class="text-center px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase">Payment</th><th class="text-center px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase">Status</th><th class="text-center px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase">Date</th><th class="px-3 py-3.5"></th></tr></thead><tbody>${data.orders.map(o=>`<tr class="table-row border-b border-gray-50"><td class="px-5 py-3.5 font-mono text-xs font-bold text-indigo-600">${o.order_number}</td><td class="px-5 py-3.5 text-gray-700">${o.buyer_name||'—'}</td><td class="px-5 py-3.5 text-gray-700">${o.seller_name||'—'}</td><td class="px-5 py-3.5 text-center">${badge(o.item_count,'blue')}</td><td class="px-5 py-3.5 text-right font-bold">${fmt(o.total_amount)}</td><td class="px-5 py-3.5 text-center">${statusBadge(o.payment_status)}</td><td class="px-5 py-3.5 text-center">${statusBadge(o.order_status)}</td><td class="px-5 py-3.5 text-center text-xs text-gray-400">${fmtDate(o.created_at)}</td><td class="px-3 py-3.5"><button onclick="viewOrder(${o.id})" class="text-indigo-500 hover:text-indigo-700 p-1.5 hover:bg-indigo-50 rounded-lg"><i class="fas fa-eye"></i></button></td></tr>`).join('')}</tbody></table></div>${paginationHtml(data.total,data.page,12,'loadOrders')}</div></div>`; }

async function viewOrder(id) { const data=await api(`/orders/${id}`); const o=data.order,items=data.items; showModal(`<div class="p-8"><div class="flex items-center justify-between mb-6"><h3 class="text-xl font-bold">${o.order_number}</h3><button onclick="closeModal()" class="text-gray-400 hover:text-gray-600"><i class="fas fa-times text-lg"></i></button></div><div class="grid grid-cols-2 gap-4 text-sm mb-5"><div class="p-3 bg-gray-50 rounded-xl"><span class="text-xs text-gray-400">Buyer</span><p class="font-semibold mt-0.5">${o.buyer_name}</p></div><div class="p-3 bg-gray-50 rounded-xl"><span class="text-xs text-gray-400">Seller</span><p class="font-semibold mt-0.5">${o.seller_name}</p></div><div class="p-3 bg-gray-50 rounded-xl"><span class="text-xs text-gray-400">Status</span><p class="mt-0.5">${statusBadge(o.order_status)}</p></div><div class="p-3 bg-gray-50 rounded-xl"><span class="text-xs text-gray-400">Payment</span><p class="mt-0.5">${statusBadge(o.payment_status)}</p></div></div><table class="w-full text-sm border border-gray-100 rounded-xl overflow-hidden mb-4"><thead class="bg-gray-50"><tr><th class="px-3 py-2 text-left text-xs">Product</th><th class="px-3 py-2 text-right text-xs">Qty</th><th class="px-3 py-2 text-right text-xs">Price</th><th class="px-3 py-2 text-right text-xs">Total</th></tr></thead><tbody>${items.map(i=>`<tr class="border-b border-gray-50"><td class="px-3 py-2">${i.product_name}</td><td class="px-3 py-2 text-right">${fmtNum(i.quantity)}</td><td class="px-3 py-2 text-right">${fmt(i.unit_price)}</td><td class="px-3 py-2 text-right font-bold">${fmt(i.total_amount)}</td></tr>`).join('')}</tbody></table><div class="flex justify-between items-end"><div class="flex gap-2">${canAccess(['admin','vendor'])?`<select id="osSelect" class="input-field rounded-xl px-3 py-2 text-sm bg-gray-50 outline-none"><option value="">Update...</option><option value="confirmed">Confirmed</option><option value="processing">Processing</option><option value="shipped">Shipped</option><option value="delivered">Delivered</option></select><button onclick="updateOS(${o.id})" class="btn-primary text-white px-4 py-2 rounded-xl text-sm font-bold">Update</button>`:''}</div><div class="text-right"><p class="text-sm text-gray-500">Total</p><p class="text-2xl font-black text-gray-900">${fmt(o.total_amount)}</p></div></div>${!data.invoices?.length&&canAccess(['admin','vendor'])?`<button onclick="generateInvoice(${o.id})" class="mt-4 w-full py-3 bg-emerald-50 text-emerald-700 font-bold rounded-xl hover:bg-emerald-100 transition-colors"><i class="fas fa-file-invoice-dollar mr-2"></i>Generate GST Invoice</button>`:''}</div>`); }
async function updateOS(id){const s=document.getElementById('osSelect').value;if(!s)return;await api(`/orders/${id}/status`,{method:'PUT',body:{order_status:s}});showToast('Updated');viewOrder(id);}
async function generateInvoice(oid){await api('/invoices/generate',{method:'POST',body:{order_id:oid}});showToast('GST Invoice generated!');viewOrder(oid);}

async function loadShipments(page=1) { const el=document.getElementById('pageContent'); el.innerHTML='<div class="flex items-center justify-center h-64"><div class="w-10 h-10 border-3 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div></div>'; const data=await api(`/shipments?page=${page}&limit=12`); el.innerHTML=`<div class="fade-in"><div class="flex items-center justify-between mb-6"><div><h2 class="text-2xl font-bold text-gray-900">Shipment Tracking</h2><p class="text-sm text-gray-500 mt-1">${data.total} shipments</p></div></div><div class="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden"><div class="overflow-x-auto"><table class="w-full text-sm"><thead class="bg-gray-50/80"><tr><th class="text-left px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase">Shipment</th><th class="text-left px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase">Order</th><th class="text-left px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase">Carrier</th><th class="text-left px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase">Route</th><th class="text-center px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase">ETA</th><th class="text-center px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase">Status</th></tr></thead><tbody>${data.shipments.map(s=>`<tr class="table-row border-b border-gray-50"><td class="px-5 py-3.5 font-mono text-xs font-bold text-indigo-600">${s.shipment_number}</td><td class="px-5 py-3.5 font-mono text-xs">${s.order_number}</td><td class="px-5 py-3.5">${s.carrier||'—'}</td><td class="px-5 py-3.5 text-xs text-gray-500">${s.seller_name||'?'} → ${s.buyer_name||'?'}</td><td class="px-5 py-3.5 text-center text-xs">${fmtDate(s.estimated_delivery)}</td><td class="px-5 py-3.5 text-center">${statusBadge(s.status)}</td></tr>`).join('')}</tbody></table></div>${paginationHtml(data.total,data.page,12,'loadShipments')}</div></div>`; }

async function loadInvoices(page=1) { const el=document.getElementById('pageContent'); el.innerHTML='<div class="flex items-center justify-center h-64"><div class="w-10 h-10 border-3 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div></div>'; const data=await api(`/invoices?page=${page}&limit=12`); el.innerHTML=`<div class="fade-in"><div class="flex items-center justify-between mb-6"><div><h2 class="text-2xl font-bold text-gray-900">GST Invoices</h2><p class="text-sm text-gray-500 mt-1">${data.total} invoices · GST Compliant</p></div></div><div class="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden"><div class="overflow-x-auto"><table class="w-full text-sm"><thead class="bg-gray-50/80"><tr><th class="text-left px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase">Invoice #</th><th class="text-left px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase">Seller</th><th class="text-left px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase">Buyer</th><th class="text-right px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase">Amount</th><th class="text-right px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase">Tax</th><th class="text-right px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase">Balance</th><th class="text-center px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase">Status</th><th class="text-center px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase">Due</th><th class="px-3"></th></tr></thead><tbody>${data.invoices.map(i=>`<tr class="table-row border-b border-gray-50"><td class="px-5 py-3.5 font-mono text-xs font-bold text-indigo-600">${i.invoice_number}</td><td class="px-5 py-3.5 text-gray-700">${i.seller_name||'—'}</td><td class="px-5 py-3.5 text-gray-700">${i.buyer_name||'—'}</td><td class="px-5 py-3.5 text-right font-bold">${fmt(i.total_amount)}</td><td class="px-5 py-3.5 text-right text-gray-500">${fmt(i.total_tax)}</td><td class="px-5 py-3.5 text-right ${i.balance_due>0?'text-red-600 font-bold':'text-emerald-600 font-semibold'}">${fmt(i.balance_due)}</td><td class="px-5 py-3.5 text-center">${statusBadge(i.payment_status)}</td><td class="px-5 py-3.5 text-center text-xs text-gray-400">${fmtDate(i.due_date)}</td><td class="px-3 py-3.5"><button onclick="viewInvoice(${i.id})" class="text-indigo-500 hover:text-indigo-700 p-1.5 hover:bg-indigo-50 rounded-lg"><i class="fas fa-eye"></i></button></td></tr>`).join('')}</tbody></table></div>${paginationHtml(data.total,data.page,12,'loadInvoices')}</div></div>`; }

async function viewInvoice(id) { const data=await api(`/invoices/${id}`); const inv=data.invoice,items=data.items; showModal(`<div class="p-8"><div class="flex items-center justify-between mb-6"><div class="flex items-center gap-3"><div class="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center"><i class="fas fa-file-invoice-dollar text-indigo-600"></i></div><div><h3 class="text-xl font-bold">${inv.invoice_number}</h3><p class="text-xs text-gray-400">GST Tax Invoice</p></div></div><div class="flex gap-2"><button onclick="printInvoice(${id})" class="text-indigo-600 hover:text-indigo-800 bg-indigo-50 px-3 py-2 rounded-lg text-sm font-semibold hover:bg-indigo-100"><i class="fas fa-print mr-1"></i>Print</button><button onclick="closeModal()" class="text-gray-400 hover:text-gray-600 p-2"><i class="fas fa-times text-lg"></i></button></div></div><div class="grid grid-cols-2 gap-4 mb-5"><div class="p-4 bg-indigo-50 rounded-xl border border-indigo-100"><p class="text-[10px] font-bold text-indigo-600 uppercase mb-1">Seller</p><p class="font-bold text-sm">${inv.seller_name}</p><p class="text-xs text-gray-500 mt-0.5">${[inv.seller_address,inv.seller_city,inv.seller_state].filter(Boolean).join(', ')}</p><p class="text-xs font-mono text-gray-500 mt-1">GSTIN: ${inv.seller_gstin||'—'}</p></div><div class="p-4 bg-purple-50 rounded-xl border border-purple-100"><p class="text-[10px] font-bold text-purple-600 uppercase mb-1">Buyer</p><p class="font-bold text-sm">${inv.buyer_name}</p><p class="text-xs text-gray-500 mt-0.5">${[inv.buyer_address,inv.buyer_city,inv.buyer_state].filter(Boolean).join(', ')}</p><p class="text-xs font-mono text-gray-500 mt-1">GSTIN: ${inv.buyer_gstin||'—'}</p></div></div><div class="flex gap-4 mb-4 text-xs"><div class="bg-gray-50 px-3 py-2 rounded-lg"><span class="text-gray-400">Date:</span> <span class="font-medium">${fmtDate(inv.invoice_date)}</span></div><div class="bg-gray-50 px-3 py-2 rounded-lg"><span class="text-gray-400">Due:</span> <span class="font-medium">${fmtDate(inv.due_date)}</span></div><div class="bg-gray-50 px-3 py-2 rounded-lg"><span class="text-gray-400">Type:</span> <span class="font-medium">${inv.is_igst?'IGST':'CGST+SGST'}</span></div></div><table class="w-full text-xs border border-gray-100 rounded-xl overflow-hidden mb-5"><thead class="bg-gray-50"><tr><th class="px-3 py-2.5 text-left">Item</th><th class="px-3 py-2.5">HSN</th><th class="px-3 py-2.5 text-right">Qty</th><th class="px-3 py-2.5 text-right">Rate</th><th class="px-3 py-2.5 text-right">Taxable</th>${inv.is_igst?'<th class="px-3 py-2.5 text-right">IGST</th>':'<th class="px-3 py-2.5 text-right">CGST</th><th class="px-3 py-2.5 text-right">SGST</th>'}<th class="px-3 py-2.5 text-right">Total</th></tr></thead><tbody>${items.map(i=>`<tr class="border-b border-gray-50"><td class="px-3 py-2">${i.product_name}</td><td class="px-3 py-2 text-center font-mono">${i.hsn_code||'—'}</td><td class="px-3 py-2 text-right">${fmtNum(i.quantity)}</td><td class="px-3 py-2 text-right">${fmt(i.unit_price)}</td><td class="px-3 py-2 text-right">${fmt(i.taxable_amount)}</td>${inv.is_igst?`<td class="px-3 py-2 text-right">${fmt(i.igst_amount)}</td>`:`<td class="px-3 py-2 text-right">${fmt(i.cgst_amount)}</td><td class="px-3 py-2 text-right">${fmt(i.sgst_amount)}</td>`}<td class="px-3 py-2 text-right font-bold">${fmt(i.total_amount)}</td></tr>`).join('')}</tbody></table><div class="flex justify-end"><div class="w-64 space-y-1 text-sm"><div class="flex justify-between"><span class="text-gray-500">Subtotal</span><span>${fmt(inv.subtotal)}</span></div>${inv.is_igst?`<div class="flex justify-between"><span class="text-gray-500">IGST</span><span>${fmt(inv.igst_amount)}</span></div>`:`<div class="flex justify-between"><span class="text-gray-500">CGST</span><span>${fmt(inv.cgst_amount)}</span></div><div class="flex justify-between"><span class="text-gray-500">SGST</span><span>${fmt(inv.sgst_amount)}</span></div>`}<div class="flex justify-between font-black text-lg border-t border-gray-200 pt-2 mt-2"><span>Total</span><span class="text-indigo-700">${fmt(inv.total_amount)}</span></div><div class="flex justify-between text-emerald-600"><span>Paid</span><span>${fmt(inv.amount_paid)}</span></div><div class="flex justify-between text-red-600 font-bold"><span>Balance</span><span>${fmt(inv.balance_due)}</span></div></div></div>${inv.payment_status!=='paid'?`<div class="flex items-center gap-3 mt-5 pt-5 border-t border-gray-100"><input id="payAmt" type="number" step="0.01" placeholder="Amount" class="input-field flex-1 rounded-xl px-4 py-2.5 text-sm bg-gray-50 outline-none"><button onclick="recordPay(${inv.id})" class="btn-primary text-white px-5 py-2.5 rounded-xl text-sm font-bold"><i class="fas fa-indian-rupee-sign mr-1"></i>Record Payment</button></div>`:''}</div>`); }
async function recordPay(id){const a=+document.getElementById('payAmt').value;if(!a||a<=0){showToast('Enter valid amount','error');return;}await api(`/invoices/${id}/payment`,{method:'PUT',body:{amount:a}});showToast('Payment recorded');viewInvoice(id);}

async function printInvoice(id) { const data=await api(`/invoices/${id}`); const inv=data.invoice,items=data.items; const w=window.open('','_blank'); w.document.write(`<!DOCTYPE html><html><head><title>${inv.invoice_number}</title><style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:Arial,sans-serif;padding:40px;color:#1f2937;font-size:12px}h1{color:#4f46e5;font-size:24px}table{width:100%;border-collapse:collapse;margin:16px 0}th,td{border:1px solid #e5e7eb;padding:10px;text-align:right}th{background:#f9fafb;font-size:11px;text-transform:uppercase;color:#6b7280}td:first-child,th:first-child{text-align:left}.total{font-size:18px;font-weight:bold;color:#4f46e5}.box{border:1px solid #e5e7eb;border-radius:8px;padding:16px}</style></head><body><div style="display:flex;justify-content:space-between;margin-bottom:32px"><div><h1>TAX INVOICE</h1><p style="color:#6b7280;margin-top:4px">GST Compliant Invoice</p></div><div style="text-align:right"><p style="font-size:20px;font-weight:bold;color:#4f46e5">${inv.invoice_number}</p><p>Date: ${inv.invoice_date}</p><p>Due: ${inv.due_date||'—'}</p></div></div><div style="display:flex;gap:20px;margin-bottom:24px"><div class="box" style="flex:1"><p style="font-weight:bold;color:#4f46e5;margin-bottom:8px">FROM (SELLER)</p><p style="font-weight:bold;font-size:14px">${inv.seller_name}</p><p>${[inv.seller_address,inv.seller_city,inv.seller_state,inv.seller_pincode].filter(Boolean).join(', ')}</p><p style="margin-top:4px">GSTIN: ${inv.seller_gstin||'—'}</p></div><div class="box" style="flex:1"><p style="font-weight:bold;color:#7c3aed;margin-bottom:8px">TO (BUYER)</p><p style="font-weight:bold;font-size:14px">${inv.buyer_name}</p><p>${[inv.buyer_address,inv.buyer_city,inv.buyer_state,inv.buyer_pincode].filter(Boolean).join(', ')}</p><p style="margin-top:4px">GSTIN: ${inv.buyer_gstin||'—'}</p></div></div><p style="margin-bottom:12px"><strong>Place of Supply:</strong> ${inv.place_of_supply||'—'} | <strong>Type:</strong> ${inv.is_igst?'Inter-State (IGST)':'Intra-State (CGST+SGST)'}</p><table><thead><tr><th>Item</th><th>HSN</th><th>Qty</th><th>Rate (₹)</th><th>Taxable (₹)</th>${inv.is_igst?'<th>IGST (₹)</th>':'<th>CGST (₹)</th><th>SGST (₹)</th>'}<th>Total (₹)</th></tr></thead><tbody>${items.map(i=>`<tr><td>${i.product_name}</td><td style="text-align:center">${i.hsn_code||'—'}</td><td>${i.quantity}</td><td>${i.unit_price.toFixed(2)}</td><td>${i.taxable_amount.toFixed(2)}</td>${inv.is_igst?`<td>${i.igst_amount.toFixed(2)} (${i.igst_rate}%)</td>`:`<td>${i.cgst_amount.toFixed(2)} (${i.cgst_rate}%)</td><td>${i.sgst_amount.toFixed(2)} (${i.sgst_rate}%)</td>`}<td style="font-weight:bold">${i.total_amount.toFixed(2)}</td></tr>`).join('')}</tbody></table><div style="text-align:right;margin-top:16px"><p>Subtotal: ₹${inv.subtotal.toFixed(2)}</p>${inv.is_igst?`<p>IGST: ₹${inv.igst_amount.toFixed(2)}</p>`:`<p>CGST: ₹${inv.cgst_amount.toFixed(2)}</p><p>SGST: ₹${inv.sgst_amount.toFixed(2)}</p>`}<p class="total" style="margin-top:8px;border-top:2px solid #4f46e5;padding-top:8px">Grand Total: ₹${inv.total_amount.toFixed(2)}</p></div><div style="margin-top:60px;padding-top:16px;border-top:1px solid #e5e7eb;color:#9ca3af;font-size:10px"><p>This is a computer-generated invoice and does not require signature.</p><p>Generated by TradeFlow Pro — B2B Wholesale Marketplace Platform</p></div></body></html>`); w.document.close(); setTimeout(()=>w.print(),300); }

async function loadAnalytics() { const el=document.getElementById('pageContent'); el.innerHTML='<div class="flex items-center justify-center h-64"><div class="w-10 h-10 border-3 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div></div>'; const [rev,ord]=await Promise.all([api('/analytics/revenue'),api('/analytics/orders')]); el.innerHTML=`<div class="fade-in"><div class="mb-6"><h2 class="text-2xl font-bold text-gray-900">Analytics & Insights</h2><p class="text-sm text-gray-500 mt-1">Revenue, orders, and performance data</p></div><div class="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6"><div class="bg-white rounded-2xl border border-gray-100 shadow-sm p-6"><h3 class="font-bold text-sm text-gray-700 mb-4">Revenue by Vendor</h3><canvas id="ch1" height="220"></canvas></div><div class="bg-white rounded-2xl border border-gray-100 shadow-sm p-6"><h3 class="font-bold text-sm text-gray-700 mb-4">Order Status</h3><canvas id="ch2" height="220"></canvas></div></div><div class="bg-white rounded-2xl border border-gray-100 shadow-sm p-6"><h3 class="font-bold text-sm text-gray-700 mb-4">Top Buyers</h3><div class="space-y-3">${ord.topBuyers.map((b,i)=>`<div class="flex items-center gap-3"><span class="w-7 h-7 rounded-lg ${i<3?'bg-indigo-600 text-white':'bg-gray-100 text-gray-600'} flex items-center justify-center text-xs font-bold">${i+1}</span><div class="flex-1"><div class="flex justify-between"><span class="font-medium text-sm">${b.company_name}</span><span class="text-sm font-bold">${fmt(b.total_spent)}</span></div><div class="w-full bg-gray-100 rounded-full h-1.5 mt-1"><div class="bg-indigo-500 h-1.5 rounded-full" style="width:${Math.min(100,(b.total_spent/Math.max(...ord.topBuyers.map(x=>x.total_spent)))*100)}%"></div></div></div></div>`).join('')}</div></div></div>`; const colors=['#6366f1','#8b5cf6','#06b6d4','#10b981','#f59e0b','#ef4444','#ec4899','#f97316']; if(rev.byVendor.length)charts.c1=new Chart(document.getElementById('ch1'),{type:'bar',data:{labels:rev.byVendor.map(v=>v.company_name?.substring(0,12)),datasets:[{label:'Revenue',data:rev.byVendor.map(v=>v.revenue),backgroundColor:colors,borderRadius:8}]},options:{responsive:true,plugins:{legend:{display:false}},scales:{y:{ticks:{callback:v=>fmt(v)}}}}}); if(ord.statusDistribution.length)charts.c2=new Chart(document.getElementById('ch2'),{type:'doughnut',data:{labels:ord.statusDistribution.map(s=>s.order_status),datasets:[{data:ord.statusDistribution.map(s=>s.count),backgroundColor:colors}]},options:{responsive:true,plugins:{legend:{position:'bottom'}}}}); }

async function loadInventory() { const el=document.getElementById('pageContent'); el.innerHTML='<div class="flex items-center justify-center h-64"><div class="w-10 h-10 border-3 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div></div>'; const data=await api('/analytics/inventory'); const s=data.summary; el.innerHTML=`<div class="fade-in"><div class="mb-6"><h2 class="text-2xl font-bold text-gray-900">Inventory Management</h2><p class="text-sm text-gray-500 mt-1">Stock levels and movements</p></div><div class="grid grid-cols-1 md:grid-cols-4 gap-5 mb-6">${statCard('Total Value',fmt(s?.total_value),'fa-indian-rupee-sign','indigo',fmtNum(s?.total_units)+' units','')}\n${statCard('Low Stock',s?.low_stock_count||0,'fa-triangle-exclamation','amber','Below reorder','')}\n${statCard('Out of Stock',s?.out_of_stock_count||0,'fa-circle-xmark','red','Zero stock','')}\n${statCard('Categories',data.byCategory.length,'fa-layer-group','purple','Active','')}</div><div class="bg-white rounded-2xl border border-gray-100 shadow-sm p-6"><h3 class="font-bold text-sm text-gray-700 mb-4">Recent Movements</h3><div class="space-y-2 max-h-[400px] overflow-y-auto">${data.recentMovements.map(m=>`<div class="flex items-center gap-3 text-sm p-3 rounded-xl hover:bg-gray-50"><div class="w-9 h-9 rounded-xl ${m.change_type==='restock'?'bg-emerald-50 text-emerald-600':m.change_type==='sale'?'bg-red-50 text-red-600':'bg-amber-50 text-amber-600'} flex items-center justify-center"><i class="fas ${m.change_type==='restock'?'fa-arrow-up':m.change_type==='sale'?'fa-arrow-down':'fa-arrows-rotate'} text-xs"></i></div><div class="flex-1"><p class="font-medium">${m.product_name} <span class="text-xs font-mono text-gray-400 ml-1">${m.sku}</span></p><p class="text-xs text-gray-400">${m.change_type}${m.notes?' · '+m.notes:''}</p></div><div class="text-right"><span class="font-bold ${m.quantity_change>0?'text-emerald-600':'text-red-600'}">${m.quantity_change>0?'+':''}${fmtNum(m.quantity_change)}</span><p class="text-[10px] text-gray-400">${fmtNum(m.new_quantity)} left</p></div></div>`).join('')}</div></div></div>`; }

async function loadUsers() { if(!canAccess(['admin'])){document.getElementById('pageContent').innerHTML='<div class="text-center py-20"><i class="fas fa-lock text-4xl text-gray-300 mb-4"></i><p class="text-gray-500">Admin access required</p></div>';return;} const el=document.getElementById('pageContent'); el.innerHTML='<div class="flex items-center justify-center h-64"><div class="w-10 h-10 border-3 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div></div>'; const data=await api('/auth/users'); el.innerHTML=`<div class="fade-in"><div class="flex items-center justify-between mb-6"><div><h2 class="text-2xl font-bold text-gray-900">Users & RBAC</h2><p class="text-sm text-gray-500 mt-1">${data.users.length} registered users</p></div></div><div class="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden"><div class="overflow-x-auto"><table class="w-full text-sm"><thead class="bg-gray-50/80"><tr><th class="text-left px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase">User</th><th class="text-left px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase">Email</th><th class="text-center px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase">Role</th><th class="text-left px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase">Company</th><th class="text-center px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase">Status</th><th class="text-center px-5 py-3.5 text-xs font-semibold text-gray-400 uppercase">Last Login</th></tr></thead><tbody>${data.users.map(u=>`<tr class="table-row border-b border-gray-50"><td class="px-5 py-3.5"><div class="flex items-center gap-3"><div class="w-8 h-8 bg-gradient-to-br ${u.role==='admin'?'from-indigo-500 to-purple-600':u.role==='vendor'?'from-purple-500 to-pink-600':'from-cyan-500 to-blue-600'} rounded-lg flex items-center justify-center"><i class="fas fa-user text-white text-[10px]"></i></div><span class="font-semibold">${u.full_name}</span></div></td><td class="px-5 py-3.5 text-gray-500">${u.email}</td><td class="px-5 py-3.5 text-center">${badge(u.role, u.role==='admin'?'indigo':u.role==='vendor'?'purple':'cyan')}</td><td class="px-5 py-3.5 text-gray-600">${u.company_name||'—'}</td><td class="px-5 py-3.5 text-center">${u.is_active?badge('Active','green'):badge('Disabled','red')}</td><td class="px-5 py-3.5 text-center text-xs text-gray-400">${fmtDate(u.last_login)}</td></tr>`).join('')}</tbody></table></div></div></div>`; }

// ---- Pagination ----
function paginationHtml(total, page, limit, fn) {
  const pages = Math.ceil(total / limit);
  if (pages <= 1) return '';
  return `<div class="flex items-center justify-between px-5 py-4 border-t border-gray-100"><span class="text-xs text-gray-400">Showing ${(page-1)*limit+1}–${Math.min(page*limit,total)} of ${total}</span><div class="flex gap-1">${Array.from({length:Math.min(pages,7)},(_,i)=>`<button onclick="${fn}(${i+1})" class="w-8 h-8 rounded-lg text-xs font-medium ${i+1===page?'bg-indigo-600 text-white':'text-gray-600 hover:bg-gray-100'}">${i+1}</button>`).join('')}</div></div>`;
}

// ---- Browser Navigation ----
window.addEventListener('popstate', () => renderApp());

// ---- Initialize ----
renderApp();
