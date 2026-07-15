'use strict';

// ─────────────────────────────────────────────────────────
//  CONSTANTS
// ─────────────────────────────────────────────────────────
const LS_CUSTOMER_ORDERS = 'tailorCustomerOrders_v1';
const LS_SHOP_KEY        = 'tailorShopInfo_v1';

let selectedStyle = '';

// ─────────────────────────────────────────────────────────
//  SHOP INFO — show real shop name in header / footer
// ─────────────────────────────────────────────────────────
function getShopInfo() {
  try { return JSON.parse(localStorage.getItem(LS_SHOP_KEY)) || null; } catch { return null; }
}

function applyShopBranding() {
  const info = getShopInfo();
  const name = (info && info.shopName) ? info.shopName : 'Tailor Shop';
  const tagline = (info && info.ownerName) ? `by ${info.ownerName}` : 'Expert tailoring, delivered to your door.';

  const headerBrand = document.getElementById('headerBrandName');
  const heroTitle   = document.getElementById('heroShopName');
  const footerBrand = document.getElementById('footerBrandName');
  const footerTag   = document.getElementById('footerTagline');

  if (headerBrand) headerBrand.textContent = name;
  if (footerBrand) footerBrand.textContent = name;
  if (footerTag)   footerTag.textContent   = tagline;

  if (heroTitle) {
    heroTitle.innerHTML = `Your Perfect Fit,<br/><span class="gradient-text">Stitched with Love</span>`;
  }

  // Update page title
  document.title = `✂️ ${name} — Order From Home`;
}

// ─────────────────────────────────────────────────────────
//  PAGE NAVIGATION
// ─────────────────────────────────────────────────────────
function goTo(pageId) {
  const pages = document.querySelectorAll('.page');
  pages.forEach(p => {
    p.classList.remove('active');
    // Keep display:block briefly for fade-out if needed
  });

  const target = document.getElementById(`page-${pageId}`);
  if (!target) return;

  // Small delay for transition feel
  requestAnimationFrame(() => {
    target.classList.add('active');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

function goToStylesAndSelect(style) {
  goTo('styles');
  setTimeout(() => {
    const card = document.querySelector(`.style-card[data-style="${style}"]`);
    if (card) {
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      card.style.border = '2px solid rgba(168,85,247,.8)';
      setTimeout(() => { card.style.border = ''; }, 2000);
    }
  }, 400);
}

function scrollToHow() {
  const el = document.getElementById('howItWorks');
  if (el) el.scrollIntoView({ behavior: 'smooth' });
}

// ─────────────────────────────────────────────────────────
//  STYLE SELECTION
// ─────────────────────────────────────────────────────────

// Measurement hints per style
const MEASUREMENT_HINTS = {
  'Blouse': {
    chips: ['Bust', 'Waist', 'Shoulder', 'Sleeve Length', 'Back Length', 'Neck Design'],
    placeholder: 'e.g. Bust: 36, Waist: 28, Shoulder: 13, Sleeve: 7, Length: 15, Neck: Round/Square/Boat...',
    hint: 'Provide measurements in inches. Mention the neck design and sleeve style you prefer.'
  },
  'Chudi / Salwar Kameez': {
    chips: ['Bust', 'Waist', 'Hip', 'Kameez Length', 'Sleeve Length', 'Salwar Length'],
    placeholder: 'e.g. Bust: 36, Waist: 30, Hip: 38, Kameez Length: 44, Sleeve: 21, Salwar: 38...',
    hint: 'Mention style preference: Anarkali, Straight Cut, or Palazzo.'
  },
  'Saree Blouse': {
    chips: ['Bust', 'Waist', 'Shoulder', 'Sleeve Length', 'Blouse Length', 'Back Design'],
    placeholder: 'e.g. Bust: 36, Waist: 28, Shoulder: 13, Sleeve: 7, Length: 15, Back: Open/Closed...',
    hint: 'Mention saree type (Silk/Cotton/Silk-Cotton) and preferred blouse design.'
  },
  'Lehenga / Bridal Wear': {
    chips: ['Bust', 'Waist', 'Hip', 'Skirt Length', 'Choli Length', 'Dupatta Size'],
    placeholder: 'e.g. Bust: 34, Waist: 28, Hip: 36, Skirt Length: 42, Choli: 13...',
    hint: 'For bridal wear, please share a reference image or describe your design vision.'
  },
  'Shirt': {
    chips: ['Chest', 'Waist', 'Shoulder', 'Sleeve Length', 'Shirt Length', 'Collar Size'],
    placeholder: 'e.g. Chest: 40, Shoulder: 17, Sleeve: 25, Length: 30, Collar: 15...',
    hint: 'Mention fit preference: Slim Fit, Regular Fit, or Loose. Full or half sleeves?'
  },
  'Pant': {
    chips: ['Waist', 'Hip', 'Length', 'Thigh', 'Bottom Width', 'Rise'],
    placeholder: 'e.g. Waist: 32, Hip: 38, Length: 42, Thigh: 24, Bottom: 16...',
    hint: 'Mention style: Slim Fit, Straight Cut, Bootcut, or Formal. Include rise preference if any.'
  },
  'Other / Custom Design': {
    chips: ['Your Measurements', 'Design Description'],
    placeholder: 'Describe your design or list all relevant measurements for the garment...',
    hint: 'Describe your design idea in detail, share a reference image link, or list all measurements needed.'
  },
};

function selectStyle(card) {
  const style = card.dataset.style;
  if (!style) return;
  selectedStyle = style;

  // Navigate to order form
  goTo('order');

  // Update banner
  document.getElementById('selectedStyleName').textContent = style;

  // Update measurements helper
  const info = MEASUREMENT_HINTS[style] || MEASUREMENT_HINTS['Other / Custom Design'];
  const helper = document.getElementById('measurementsHelper');
  helper.innerHTML = info.chips.map(c => `<span class="m-chip">📐 ${c}</span>`).join('');

  const textArea = document.getElementById('cMeasurements');
  textArea.placeholder = info.placeholder;

  const hint = document.getElementById('measurementHint');
  hint.textContent = info.hint;
}

// ─────────────────────────────────────────────────────────
//  STYLE FILTER
// ─────────────────────────────────────────────────────────
function filterStyles(btn, filter) {
  // Update active pill
  document.querySelectorAll('.pill').forEach(p => p.classList.remove('active'));
  btn.classList.add('active');

  // Show/hide cards
  document.querySelectorAll('.style-card').forEach(card => {
    if (filter === 'all') {
      card.classList.remove('hidden-by-filter');
    } else {
      const cats = (card.dataset.category || '').split(/\s+/);
      card.classList.toggle('hidden-by-filter', !cats.includes(filter));
    }
  });
}

// ─────────────────────────────────────────────────────────
//  CUSTOMER ORDER SUBMISSION
// ─────────────────────────────────────────────────────────
function getCustomerOrders() {
  try { return JSON.parse(localStorage.getItem(LS_CUSTOMER_ORDERS)) || []; } catch { return []; }
}

function saveCustomerOrders(orders) {
  localStorage.setItem(LS_CUSTOMER_ORDERS, JSON.stringify(orders));
}

function generateOrderId() {
  const prefix = 'ORD';
  const ts = Date.now().toString(36).toUpperCase().slice(-4);
  const rnd = Math.random().toString(36).toUpperCase().slice(2, 5);
  return `${prefix}-${ts}${rnd}`;
}

function handleCustomerOrder(e) {
  e.preventDefault();

  const name  = document.getElementById('cName').value.trim();
  const phone = document.getElementById('cPhone').value.trim();
  let valid = true;

  if (!name) {
    document.getElementById('errCName').textContent = 'Please enter your name.';
    document.getElementById('cName').classList.add('error');
    valid = false;
  } else {
    document.getElementById('errCName').textContent = '';
    document.getElementById('cName').classList.remove('error');
  }

  if (!phone || !/^[0-9+\-\s]{6,15}$/.test(phone)) {
    document.getElementById('errCPhone').textContent = 'Please enter a valid phone number.';
    document.getElementById('cPhone').classList.add('error');
    valid = false;
  } else {
    document.getElementById('errCPhone').textContent = '';
    document.getElementById('cPhone').classList.remove('error');
  }

  if (!valid) return;

  const orderId = generateOrderId();
  const order = {
    id            : orderId,
    source        : 'customer',   // differentiates from admin-added orders
    customerName  : name,
    phone         : phone,
    dressType     : selectedStyle || 'Other',
    measurements  : document.getElementById('cMeasurements').value.trim(),
    notes         : document.getElementById('cNotes').value.trim(),
    deliveryDate  : document.getElementById('cDelivery').value,
    price         : document.getElementById('cBudget').value,
    status        : 'Pending',
    createdAt     : new Date().toISOString(),
  };

  // Save to customer orders list
  const orders = getCustomerOrders();
  orders.unshift(order);
  saveCustomerOrders(orders);

  // ALSO save to the shared admin orders list so tailor sees it immediately
  try {
    const adminOrders = JSON.parse(localStorage.getItem('tailorShopOrders_v1')) || [];
    adminOrders.unshift(order);
    localStorage.setItem('tailorShopOrders_v1', JSON.stringify(adminOrders));
  } catch (err) { /* silent */ }

  // Show confirmation
  showConfirmation(order);
  goTo('confirm');

  // Reset form
  document.getElementById('customerOrderForm').reset();
}

// ─────────────────────────────────────────────────────────
//  CONFIRMATION PAGE
// ─────────────────────────────────────────────────────────
function showConfirmation(order) {
  const formatDate = (str) => {
    if (!str) return '—';
    const [y, m, d] = str.split('-');
    const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    return `${d} ${months[parseInt(m,10)-1]} ${y}`;
  };

  const rows = [
    ['Order ID',      `<span class="confirm-order-id">${order.id}</span>`],
    ['Name',          escHtml(order.customerName)],
    ['Phone',         escHtml(order.phone)],
    ['Style',         escHtml(order.dressType)],
    ['Delivery Date', formatDate(order.deliveryDate)],
    ['Budget',        order.price ? `₹${Number(order.price).toLocaleString('en-IN')}` : 'To be discussed'],
    ['Status',        '<span style="color:#10b981;font-weight:700">✅ Confirmed</span>'],
  ];

  document.getElementById('confirmCard').innerHTML = rows.map(([l, v]) => `
    <div class="confirm-row">
      <span class="confirm-lbl">${l}</span>
      <span class="confirm-val">${v}</span>
    </div>`).join('');
}

// ─────────────────────────────────────────────────────────
//  SECURITY HELPERS
// ─────────────────────────────────────────────────────────
function escHtml(str) {
  return String(str)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;').replace(/'/g,'&#039;');
}

// ─────────────────────────────────────────────────────────
//  TOAST
// ─────────────────────────────────────────────────────────
let toastTimer = null;
function showToast(msg, type = '') {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.className = `toast ${type}`;
  toast.classList.remove('hidden');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.add('hidden'), 3000);
}

// ─────────────────────────────────────────────────────────
//  STICKY HEADER SCROLL EFFECT
// ─────────────────────────────────────────────────────────
window.addEventListener('scroll', () => {
  const header = document.getElementById('siteHeader');
  if (window.scrollY > 30) {
    header.style.background = 'rgba(7,7,15,0.96)';
    header.style.boxShadow = '0 2px 20px rgba(0,0,0,.5)';
  } else {
    header.style.background = 'rgba(7,7,15,0.85)';
    header.style.boxShadow = 'none';
  }
});

// ─────────────────────────────────────────────────────────
//  INIT
// ─────────────────────────────────────────────────────────
(function init() {
  applyShopBranding();
  goTo('home');

  // Set minimum delivery date to tomorrow
  const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
  const deliveryInput = document.getElementById('cDelivery');
  if (deliveryInput) deliveryInput.min = tomorrow;
})();
