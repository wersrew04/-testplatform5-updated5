const API_BASE = '/api';

// Telegram Web App helpers
function getTelegramInitData() {
  return window.Telegram?.WebApp?.initData || '';
}

function getTelegramUser() {
  return window.Telegram?.WebApp?.initDataUnsafe?.user || null;
}

function isTelegramWebApp() {
  return !!window.Telegram?.WebApp?.initData;
}

function getToken() {
  return localStorage.getItem('token');
}

function getUser() {
  const raw = localStorage.getItem('user');
  return raw ? JSON.parse(raw) : null;
}

function setSession(token, user) {
  localStorage.setItem('token', token);
  localStorage.setItem('user', JSON.stringify(user));
}

function clearSession() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
}

async function apiRequest(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && getToken()) {
      // Token is stale (e.g. pointed at a user that no longer exists) or expired.
      clearSession();
      showToast("Sessiyangiz eskirgan, qaytadan kiring", 'error');
      setTimeout(() => { window.location.href = 'login.html'; }, 1200);
    }
    throw new Error(data.error || 'Xatolik yuz berdi');
  }
  return data;
}

// Adds a 👁 show/hide toggle to every password input on the page automatically.
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('input[type="password"]').forEach((input) => {
    if (input.dataset.toggleAdded) return;
    input.dataset.toggleAdded = 'true';

    const wrap = document.createElement('div');
    wrap.style.position = 'relative';
    input.parentNode.insertBefore(wrap, input);
    wrap.appendChild(input);
    input.style.paddingRight = '42px';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = '👁';
    btn.setAttribute('aria-label', "Parolni ko'rsatish/yashirish");
    btn.style.cssText = 'position:absolute;right:8px;top:50%;transform:translateY(-50%);background:none;border:none;cursor:pointer;font-size:16px;opacity:0.6;padding:4px;';
    btn.addEventListener('click', () => {
      const isHidden = input.type === 'password';
      input.type = isHidden ? 'text' : 'password';
      btn.style.opacity = isHidden ? '1' : '0.6';
    });
    wrap.appendChild(btn);
  });
});

function initials(fullName) {
  if (!fullName) return '?';
  return fullName.trim().split(/\s+/).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
}

function renderNavbar() {
  const user = getUser();
  const nav = document.getElementById('navbar');
  if (!nav) return;

  const path = window.location.pathname.split('/').pop() || 'index.html';
  const isActive = (page) => (path === page ? 'style="color:var(--primary);font-weight:700;"' : '');

  let rightSide = '';
  if (user) {
    const adminLink = user.role === 'admin' ? `<a href="admin.html" ${isActive('admin.html')}>Admin panel</a>` : '';
    rightSide = `
      <a href="index.html" ${isActive('index.html')}>Testlar</a>
      <a href="history.html" ${isActive('history.html')}>Natijalarim</a>
      <a href="profile.html" ${isActive('profile.html')}>Profil</a>
      <a href="leaderboard.html" ${isActive('leaderboard.html')}>Reyting</a>
      ${adminLink}
      <button id="themeToggleBtn" class="theme-toggle-btn" title="Tungi rejim" style="margin-left:6px;"></button>
      <span class="user-chip"><span class="avatar">${initials(user.full_name)}</span><span>${user.full_name.split(' ')[0]}</span></span>
      <button id="logoutBtn">Chiqish</button>
    `;
  } else {
    rightSide = `
      <button id="themeToggleBtn" class="theme-toggle-btn" title="Tungi rejim"></button>
      <a href="login.html">Kirish</a>
      <a href="register.html" class="primary-btn">Ro'yxatdan o'tish</a>
    `;
  }

  nav.innerHTML = `
    <a href="index.html" class="logo">✦ TestPlatform</a>
    <button id="navToggleBtn" class="nav-toggle-btn" aria-label="Menyu" title="Menyu">☰</button>
    <nav id="navLinks">${rightSide}</nav>
  `;

  const navLinks = document.getElementById('navLinks');
  const navToggleBtn = document.getElementById('navToggleBtn');
  if (navToggleBtn && navLinks) {
    navToggleBtn.addEventListener('click', () => {
      const isOpen = navLinks.classList.toggle('open');
      navToggleBtn.textContent = isOpen ? '✕' : '☰';
    });
    // Close the mobile menu after tapping a link
    navLinks.querySelectorAll('a, button').forEach((el) => {
      el.addEventListener('click', () => {
        navLinks.classList.remove('open');
        navToggleBtn.textContent = '☰';
      });
    });
  }

  const themeBtn = document.getElementById('themeToggleBtn');
  if (themeBtn) {
    themeBtn.textContent = (localStorage.getItem('theme') || 'light') === 'dark' ? '☀️' : '🌙';
    themeBtn.addEventListener('click', toggleTheme);
  }

  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      clearSession();
      window.location.href = 'index.html';
    });
  }
}

function requireAuth() {
  if (!getToken()) {
    window.location.href = 'login.html';
  }
}

/* ---------- Dark mode ---------- */
function initTheme() {
  const saved = localStorage.getItem('theme') || 'light';
  document.documentElement.setAttribute('data-theme', saved);
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') || 'light';
  const next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('theme', next);
  const btn = document.getElementById('themeToggleBtn');
  if (btn) btn.textContent = next === 'dark' ? '☀️' : '🌙';
}

initTheme();

/* ---------- Toast notifications ---------- */
function ensureToastContainer() {
  let el = document.getElementById('toastContainer');
  if (!el) {
    el = document.createElement('div');
    el.id = 'toastContainer';
    document.body.appendChild(el);
  }
  return el;
}

function showToast(message, type = 'info') {
  const container = ensureToastContainer();
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  const icon = type === 'success' ? '✓' : type === 'error' ? '✕' : 'ℹ';
  toast.innerHTML = `<span>${icon}</span><span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.transition = 'opacity 0.2s ease';
    toast.style.opacity = '0';
    setTimeout(() => toast.remove(), 200);
  }, 3200);
}

/* ---------- Confirm modal (replaces window.confirm) ---------- */
function confirmDialog(message, { title = "Tasdiqlang", confirmLabel = "Ha, davom etish", danger = true } = {}) {
  return new Promise((resolve) => {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.innerHTML = `
      <div class="modal-box" style="max-width:400px;">
        <div class="modal-header"><h2>${title}</h2></div>
        <p style="color:var(--text-muted);font-size:14.5px;">${message}</p>
        <div class="modal-actions">
          <button class="btn secondary" data-action="cancel">Bekor qilish</button>
          <button class="btn ${danger ? 'danger' : ''}" data-action="confirm">${confirmLabel}</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);

    function close(result) {
      overlay.remove();
      resolve(result);
    }
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) close(false);
    });
    overlay.querySelector('[data-action="cancel"]').addEventListener('click', () => close(false));
    overlay.querySelector('[data-action="confirm"]').addEventListener('click', () => close(true));
  });
}
