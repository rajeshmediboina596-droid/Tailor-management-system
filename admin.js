/* =====================================================
   TAILOR SHOP MANAGER – script.js
   Vanilla JS, LocalStorage, no dependencies
   ===================================================== */

'use strict';

// ─────────────────────────────────────────────────────────
//  CONSTANTS & STATE
// ─────────────────────────────────────────────────────────
const LS_KEY      = 'tailorShopOrders_v1';
const LS_SHOP_KEY = 'tailorShopInfo_v1';
let pendingDeleteId = null;

// ─────────────────────────────────────────────────────────
//  SHOP INFO  HELPERS
// ─────────────────────────────────────────────────────────
function getShopInfo() {
  try {
    return JSON.parse(localStorage.getItem(LS_SHOP_KEY)) || null;
  } catch {
    return null;
  }
}

function saveShopInfo(info) {
  localStorage.setItem(LS_SHOP_KEY, JSON.stringify(info));
}

// Apply saved shop info to the header
function applyShopInfo() {
  const info = getShopInfo();
  if (!info) return;
  document.getElementById('headerShopName').textContent =
    info.shopName || 'Tailor Shop';
  document.getElementById('headerOwnerName').textContent =
    info.ownerName ? info.ownerName : 'Order Manager';
}

// ─────────────────────────────────────────────────────────
//  SETUP SCREEN
// ─────────────────────────────────────────────────────────
function openSetup() {
  const info = getShopInfo();
  // Pre-fill with existing values
  if (info) {
    document.getElementById('setupShopName').value  = info.shopName  || '';
    document.getElementById('setupOwnerName').value = info.ownerName || '';
    document.getElementById('setupPhone').value     = info.phone     || '';
    document.getElementById('setupAddress').value   = info.address   || '';
    // Change title to 'Edit Shop Info'
    document.getElementById('setupTitle').textContent    = 'Edit Shop Info';
    document.getElementById('setupTitle').style.fontSize = '1.35rem';
  } else {
    document.getElementById('setupTitle').textContent    = 'Welcome!';
    document.getElementById('setupTitle').style.fontSize = '';
  }
  document.getElementById('setupScreen').classList.remove('hidden');
}

function closeSetup() {
  document.getElementById('setupScreen').classList.add('hidden');
}

function handleSetupSubmit(e) {
  e.preventDefault();
  const shopName = document.getElementById('setupShopName').value.trim();

  if (!shopName) {
    document.getElementById('errSetupShop').textContent = 'Shop name is required.';
    document.getElementById('setupShopName').classList.add('error');
    return;
  }
  document.getElementById('errSetupShop').textContent = '';
  document.getElementById('setupShopName').classList.remove('error');

  const info = {
    shopName  : shopName,
    ownerName : document.getElementById('setupOwnerName').value.trim(),
    phone     : document.getElementById('setupPhone').value.trim(),
    address   : document.getElementById('setupAddress').value.trim(),
  };

  saveShopInfo(info);
  applyShopInfo();
  closeSetup();

  // Seed demo data only on very first run (before any orders exist)
  if (getOrders().length === 0) {
    seedDemoData();
  }
  renderOrders();
  showToast('🏪 Shop info saved!', 'success');
}

// ─────────────────────────────────────────────────────────
//  LOCAL STORAGE  HELPERS
// ─────────────────────────────────────────────────────────
function getOrders() {
  try {
    return JSON.parse(localStorage.getItem(LS_KEY)) || [];
  } catch {
    return [];
  }
}

function saveOrders(orders) {
  localStorage.setItem(LS_KEY, JSON.stringify(orders));
}

function addOrder(order) {
  const orders = getOrders();
  order.id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  order.createdAt = new Date().toISOString();
  orders.unshift(order); // newest first
  saveOrders(orders);
  return order;
}

function updateOrder(id, updatedFields) {
  const orders = getOrders();
  const idx = orders.findIndex(o => o.id === id);
  if (idx === -1) return false;
  orders[idx] = { ...orders[idx], ...updatedFields };
  saveOrders(orders);
  return true;
}

function deleteOrder(id) {
  const orders = getOrders().filter(o => o.id !== id);
  saveOrders(orders);
}

// ─────────────────────────────────────────────────────────
//  DATE UTILITIES
// ─────────────────────────────────────────────────────────
function todayStr() {
  const d = new Date();
  return d.toISOString().split('T')[0]; // YYYY-MM-DD
}

function isOverdue(order) {
  if (!order.deliveryDate) return false;
  if (order.status === 'Delivered') return false;
  return order.deliveryDate < todayStr();
}

function isDueToday(order) {
  if (!order.deliveryDate) return false;
  return order.deliveryDate === todayStr();
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  const [y, m, d] = dateStr.split('-');
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  return `${d} ${months[parseInt(m, 10) - 1]} ${y}`;
}

// ─────────────────────────────────────────────────────────
//  RENDER ORDERS
// ─────────────────────────────────────────────────────────
function renderOrders() {
  const container = document.getElementById('ordersContainer');
  const emptyState = document.getElementById('emptyState');
  const searchVal = document.getElementById('searchInput').value.trim().toLowerCase();
  const filterStatus = document.getElementById('filterStatus').value;
  const clearBtn = document.getElementById('clearSearchBtn');

  clearBtn.style.display = searchVal ? 'flex' : 'none';

  let orders = getOrders();

  // Filter
  if (searchVal) {
    orders = orders.filter(o =>
      o.customerName.toLowerCase().includes(searchVal) ||
      o.phone.includes(searchVal)
    );
  }
  if (filterStatus) {
    orders = orders.filter(o => o.status === filterStatus);
  }

  // Update header stats (always from full list)
  updateStats();

  if (orders.length === 0) {
    container.innerHTML = '';
    emptyState.classList.remove('hidden');
    return;
  }

  emptyState.classList.add('hidden');
  container.innerHTML = orders.map(orderCard).join('');

  // Bind status change listeners
  container.querySelectorAll('.status-select').forEach(sel => {
    sel.addEventListener('change', function () {
      const id = this.closest('.order-card').dataset.id;
      handleStatusChange(id, this.value);
      this.dataset.status = this.value;
      // Update card class
      const card = this.closest('.order-card');
      card.dataset.status = this.value;
      updateStats();
    });
  });

  // Bind measurements expand
  container.querySelectorAll('.card-measurements').forEach(el => {
    el.addEventListener('click', () => el.classList.toggle('expanded'));
  });
}

function orderCard(order) {
  const overdue  = isOverdue(order);
  const today    = isDueToday(order);
  let extraClass = overdue ? 'overdue' : (today ? 'due-today' : '');

  const alertBadge = overdue
    ? `<span class="badge badge-alert">🔴 Overdue</span>`
    : today
      ? `<span class="badge badge-today">🟡 Due Today</span>`
      : '';

  const measurementsHtml = order.measurements
    ? `<div class="card-measurements" title="Tap to expand">${escHtml(order.measurements)}</div>`
    : '';

  const price = order.price ? `₹${Number(order.price).toLocaleString('en-IN')}` : '—';

  const customerBadge = order.source === 'customer'
    ? `<span class="badge badge-customer">🌐 Online Order</span>`
    : '';

  return `
<div class="order-card ${extraClass}" data-id="${order.id}" data-status="${order.status}">
  <div class="card-top">
    <div class="card-customer">
      <div class="card-name">${escHtml(order.customerName)}</div>
      <div class="card-phone">📞 ${escHtml(order.phone)}</div>
    </div>
    <div class="card-badges">
      <span class="badge badge-dress">👗 ${escHtml(order.dressType)}</span>
      ${customerBadge}
      ${alertBadge}
    </div>
  </div>

  <div class="card-info">
    <div class="info-item">
      <span class="info-label">📅 Delivery</span>
      <span class="info-value">${formatDate(order.deliveryDate)}</span>
    </div>
    <div class="info-item">
      <span class="info-label">💰 Price</span>
      <span class="info-value price">${price}</span>
    </div>
    <div class="info-item">
      <span class="info-label">🗓 Added</span>
      <span class="info-value">${formatDate(order.createdAt ? order.createdAt.split('T')[0] : '')}</span>
    </div>
  </div>

  ${measurementsHtml}

  <div class="card-bottom">
    <select class="status-select" data-status="${order.status}" aria-label="Order Status">
      ${statusOptions(order.status)}
    </select>
    <div class="card-actions">
      <button class="btn-icon btn-print" onclick="openPrintModal('${order.id}')" title="Print Slip">🖨️</button>
      <button class="btn-icon btn-edit" onclick="openEditForm('${order.id}')" title="Edit Order">✏️</button>
      <button class="btn-icon btn-delete" onclick="openDeleteModal('${order.id}', '${escAttr(order.customerName)}')" title="Delete Order">🗑️</button>
    </div>
  </div>
</div>`;
}

function statusOptions(current) {
  const statuses = ['Pending', 'Stitching', 'Completed', 'Delivered'];
  const icons = { Pending: '🟡', Stitching: '🔵', Completed: '🟢', Delivered: '⚫' };
  return statuses.map(s =>
    `<option value="${s}" ${s === current ? 'selected' : ''}>${icons[s]} ${s}</option>`
  ).join('');
}

// ─────────────────────────────────────────────────────────
//  HEADER STATS
// ─────────────────────────────────────────────────────────
function updateStats() {
  const orders = getOrders();
  document.getElementById('totalCount').textContent   = orders.length;
  document.getElementById('pendingCount').textContent = orders.filter(o => ['Pending','Stitching'].includes(o.status)).length;
  document.getElementById('overdueCount').textContent = orders.filter(o => isOverdue(o)).length;
}

// ─────────────────────────────────────────────────────────
//  FORM – ADD / EDIT
// ─────────────────────────────────────────────────────────
function handleFormSubmit(e) {
  e.preventDefault();

  const name  = document.getElementById('custName').value.trim();
  const phone = document.getElementById('custPhone').value.trim();
  const editId = document.getElementById('editOrderId').value;

  let valid = true;

  // Validate name
  if (!name) {
    setFieldError('custName', 'errName', 'Customer name is required.');
    valid = false;
  } else {
    clearFieldError('custName', 'errName');
  }

  // Validate phone
  if (!phone) {
    setFieldError('custPhone', 'errPhone', 'Phone number is required.');
    valid = false;
  } else if (!/^[0-9+\-\s]{6,15}$/.test(phone)) {
    setFieldError('custPhone', 'errPhone', 'Enter a valid phone number (digits only).');
    valid = false;
  } else {
    clearFieldError('custPhone', 'errPhone');
  }

  if (!valid) return;

  const orderData = {
    customerName : name,
    phone        : phone,
    dressType    : document.getElementById('dressType').value,
    measurements : document.getElementById('measurements').value.trim(),
    deliveryDate : document.getElementById('deliveryDate').value,
    price        : document.getElementById('price').value,
    status       : editId ? undefined : 'Pending',
  };

  if (editId) {
    delete orderData.status; // keep existing status on edit
    updateOrder(editId, orderData);
    showToast('✅ Order updated!', 'success');
  } else {
    addOrder(orderData);
    showToast('✅ Order saved!', 'success');
  }

  resetForm();
  switchTab('orders');
  renderOrders();
}

function openEditForm(id) {
  const order = getOrders().find(o => o.id === id);
  if (!order) return;

  document.getElementById('editOrderId').value  = order.id;
  document.getElementById('custName').value     = order.customerName;
  document.getElementById('custPhone').value    = order.phone;
  document.getElementById('dressType').value    = order.dressType;
  document.getElementById('measurements').value = order.measurements || '';
  document.getElementById('deliveryDate').value = order.deliveryDate || '';
  document.getElementById('price').value        = order.price || '';

  document.getElementById('formTitle').textContent  = 'Edit Order';
  document.getElementById('saveBtn').textContent     = '💾 Update Order';
  document.getElementById('cancelEditBtn').style.display = 'flex';

  switchTab('add');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function cancelEdit() {
  resetForm();
  switchTab('orders');
}

function resetForm() {
  document.getElementById('orderForm').reset();
  document.getElementById('editOrderId').value = '';
  document.getElementById('formTitle').textContent = 'New Order';
  document.getElementById('saveBtn').innerHTML = '💾 Save Order';
  document.getElementById('cancelEditBtn').style.display = 'none';
  clearFieldError('custName', 'errName');
  clearFieldError('custPhone', 'errPhone');
}

// ─────────────────────────────────────────────────────────
//  FIELD VALIDATION HELPERS
// ─────────────────────────────────────────────────────────
function setFieldError(inputId, errId, msg) {
  document.getElementById(inputId).classList.add('error');
  document.getElementById(errId).textContent = msg;
}

function clearFieldError(inputId, errId) {
  document.getElementById(inputId).classList.remove('error');
  document.getElementById(errId).textContent = '';
}

// ─────────────────────────────────────────────────────────
//  STATUS CHANGE
// ─────────────────────────────────────────────────────────
function handleStatusChange(id, newStatus) {
  updateOrder(id, { status: newStatus });
  renderOrders();
  showToast(`Status → ${newStatus}`, 'success');
}

// ─────────────────────────────────────────────────────────
//  DELETE
// ─────────────────────────────────────────────────────────
function openDeleteModal(id, name) {
  pendingDeleteId = id;
  document.getElementById('deleteModalMsg').textContent =
    `Are you sure you want to delete the order for "${name}"? This cannot be undone.`;
  document.getElementById('deleteModal').classList.remove('hidden');
}

function closeDeleteModal() {
  pendingDeleteId = null;
  document.getElementById('deleteModal').classList.add('hidden');
}

function confirmDelete() {
  if (!pendingDeleteId) return;
  deleteOrder(pendingDeleteId);
  closeDeleteModal();
  renderOrders();
  showToast('🗑️ Order deleted.', 'error');
}

// Click outside modal to close
document.getElementById('deleteModal').addEventListener('click', function (e) {
  if (e.target === this) closeDeleteModal();
});

// ─────────────────────────────────────────────────────────
//  PRINT SLIP
// ─────────────────────────────────────────────────────────
function openPrintModal(id) {
  const order = getOrders().find(o => o.id === id);
  if (!order) return;

  const price = order.price ? `₹${Number(order.price).toLocaleString('en-IN')}` : '—';

  const rows = [
    ['Customer Name', order.customerName],
    ['Phone',         order.phone],
    ['Dress Type',    order.dressType],
    ['Delivery Date', formatDate(order.deliveryDate)],
    ['Price',         price],
    ['Status',        order.status],
    ['Measurements',  order.measurements || '—'],
    ['Notes',         order.notes || '—'],
    ['Order Source',  order.source === 'customer' ? '🌐 Online Order' : '🏪 Walk-in / Shop'],
    ['Order Date',    formatDate(order.createdAt ? order.createdAt.split('T')[0] : '')],
  ];

  const rowsHtml = rows.map(([l, v]) => `
    <div class="print-slip-row">
      <span class="print-slip-lbl">${l}</span>
      <span class="print-slip-val">${escHtml(String(v))}</span>
    </div>`).join('');

  const shopInfo = getShopInfo();
  const slipShopName = (shopInfo && shopInfo.shopName) ? shopInfo.shopName : 'Tailor Shop';
  const slipAddress  = (shopInfo && shopInfo.address)  ? `<p style="font-size:0.75rem;color:#666;margin-top:3px">${escHtml(shopInfo.address)}</p>` : '';

  document.getElementById('printSlipContent').innerHTML = `
    <div class="print-slip">
      <div class="print-slip-header">
        <h2>✂️ ${escHtml(slipShopName)}</h2>
        <p>Order Slip</p>
        ${slipAddress}
      </div>
      ${rowsHtml}
      <div class="print-slip-footer">
        Thank you for choosing ${escHtml(slipShopName)}! 🙏
      </div>
    </div>`;

  document.getElementById('printModal').classList.remove('hidden');
}

function closePrintModal() {
  document.getElementById('printModal').classList.add('hidden');
}

document.getElementById('printModal').addEventListener('click', function (e) {
  if (e.target === this) closePrintModal();
});

// ─────────────────────────────────────────────────────────
//  TAB SWITCHING
// ─────────────────────────────────────────────────────────
function switchTab(tab) {
  const isOrders = tab === 'orders';

  document.getElementById('section-orders').classList.toggle('hidden', !isOrders);
  document.getElementById('section-add').classList.toggle('hidden', isOrders);

  document.getElementById('tab-orders').classList.toggle('active', isOrders);
  document.getElementById('tab-add').classList.toggle('active', !isOrders);

  document.getElementById('tab-orders').setAttribute('aria-selected', String(isOrders));
  document.getElementById('tab-add').setAttribute('aria-selected', String(!isOrders));

  if (isOrders) renderOrders();
  else if (!document.getElementById('editOrderId').value) resetForm();
}

// ─────────────────────────────────────────────────────────
//  SEARCH HELPERS
// ─────────────────────────────────────────────────────────
function clearSearch() {
  document.getElementById('searchInput').value = '';
  renderOrders();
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
  toastTimer = setTimeout(() => toast.classList.add('hidden'), 2800);
}

// ─────────────────────────────────────────────────────────
//  SECURITY: Escape helpers
// ─────────────────────────────────────────────────────────
function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function escAttr(str) {
  return String(str).replace(/'/g, "\\'").replace(/"/g, '&quot;');
}

// ─────────────────────────────────────────────────────────
//  KEYBOARD SHORTCUTS
// ─────────────────────────────────────────────────────────
document.addEventListener('keydown', function (e) {
  // Escape closes modals
  if (e.key === 'Escape') {
    closeDeleteModal();
    closePrintModal();
    // Only allow closing setup if shop already configured
    if (getShopInfo()) closeSetup();
  }
});

// ─────────────────────────────────────────────────────────
//  SEED DEMO DATA (first run only)
// ─────────────────────────────────────────────────────────
function seedDemoData() {
  if (getOrders().length > 0) return; // don't overwrite real data

  const today = todayStr();
  const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
  const tomorrow  = new Date(Date.now() + 86400000).toISOString().split('T')[0];
  const nextWeek  = new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0];

  const demos = [
    { customerName: 'Priya Sharma',   phone: '9876543210', dressType: 'Blouse',  measurements: 'Bust: 36, Waist: 28, Length: 15', deliveryDate: today,     price: '350',  status: 'Pending'   },
    { customerName: 'Ravi Kumar',     phone: '9123456789', dressType: 'Shirt',   measurements: 'Chest: 40, Waist: 36, Length: 28', deliveryDate: yesterday, price: '450',  status: 'Stitching' },
    { customerName: 'Meena Reddy',    phone: '8012345678', dressType: 'Chudi',   measurements: 'Bust: 34, Waist: 26, Hip: 36',     deliveryDate: nextWeek,  price: '600',  status: 'Completed' },
    { customerName: 'Suresh Naidu',   phone: '7890123456', dressType: 'Pant',    measurements: 'Waist: 32, Length: 40',             deliveryDate: tomorrow,  price: '300',  status: 'Pending'   },
    { customerName: 'Lakshmi Devi',   phone: '9988776655', dressType: 'Other',   measurements: 'Custom anarkali – full details attached', deliveryDate: yesterday, price: '850', status: 'Pending' },
  ];

  const orders = [];
  demos.forEach((d, i) => {
    const created = new Date(Date.now() - i * 2 * 86400000).toISOString();
    orders.push({
      ...d,
      id: Date.now().toString(36) + i,
      createdAt: created,
    });
  });

  localStorage.setItem(LS_KEY, JSON.stringify(orders));
}

// ─────────────────────────────────────────────────────────
//  INIT
// ─────────────────────────────────────────────────────────
(function init() {
  const shopInfo = getShopInfo();

  if (!shopInfo) {
    // First launch – show onboarding setup screen
    openSetup();
    // Don't seed or render yet; handleSetupSubmit() will do it after name is entered
  } else {
    // Returning user – apply shop info and show orders
    applyShopInfo();
    seedDemoData(); // no-op if orders already exist
    renderOrders();
  }
})();
