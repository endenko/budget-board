// BudgetBoard — app logic
import {
  STORAGE_KEY, dateStr, addDays, formatVND, formatVNDShort, monthKey, monthRange,
  transactionsInMonth, totalSpent, totalBudget, remaining, categorySpent,
  categoryUsage, savingsRate, isOverBudget, normalizeCategory, normalizeTransaction,
  normalizeState, sortByDateDesc, searchTransactions, genId,
} from './js/utils.js';
import { SEED_CATEGORIES, SEED_TRANSACTIONS_TEMPLATE } from './js/data.js';

const $ = id => document.getElementById(id);
let state = load();
let currentMonth = monthKey(dateStr());
let txFilter = { query: '', categoryId: '' };

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return seed();
    const parsed = JSON.parse(raw);
    const normalized = normalizeState(parsed);
    if (!normalized.categories.length) return seed();
    return normalized;
  } catch {
    return seed();
  }
}

function seed() {
  const today = new Date();
  const cats = SEED_CATEGORIES.map(c => normalizeCategory(c));
  const txs = SEED_TRANSACTIONS_TEMPLATE.map(t => normalizeTransaction({
    id: genId('tx'),
    categoryId: t.categoryId,
    amount: t.amount,
    note: t.note,
    date: dateStr(addDays(today, t.dayOffset || 0)),
  })).filter(Boolean);
  const s = normalizeState({ categories: cats, transactions: txs });
  save(s);
  return s;
}

function save(s = state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
}

function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove('show'), 2200);
}

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

function monthLabel(month) {
  const [y, m] = month.split('-');
  return `Tháng ${Number(m)} / ${y}`;
}

function setView(name) {
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.view === name));
  document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === `view-${name}`));
  if (name === 'overview') renderOverview();
  if (name === 'transactions') renderTransactions();
  if (name === 'categories') renderCategories();
}

function monthTransactions() {
  return transactionsInMonth(state.transactions, currentMonth);
}

// ---------- overview ----------
function renderOverview() {
  const month = monthTransactions();
  const budget = totalBudget(state.categories);
  const spent = totalSpent(month);
  const left = remaining(state.categories, month);
  const rate = savingsRate(state.categories, month);
  const over = isOverBudget(state.categories, month);

  $('statsGrid').innerHTML = `
    <div class="stat-card"><div class="label">Ngân sách</div><div class="value big">${formatVNDShort(budget)}</div><div class="sub">${monthLabel(currentMonth)}</div></div>
    <div class="stat-card"><div class="label">Đã chi</div><div class="value ${over ? 'red' : ''}">${formatVNDShort(spent)}</div><div class="sub">${over ? '⚠️ Vượt ngân sách' : 'Trong ngân sách'}</div></div>
    <div class="stat-card"><div class="label">Còn lại</div><div class="value ${left < 0 ? 'red' : 'green'}">${formatVNDShort(left)}</div><div class="sub">dự phòng</div></div>
    <div class="stat-card"><div class="label">Tỉ lệ tiết kiệm</div><div class="value ${rate >= 20 ? 'green' : ''}">${rate}%</div><div class="sub">${month.length} giao dịch</div></div>
  `;

  $('categoryBars').innerHTML = state.categories.map(cat => {
    const usage = categoryUsage(cat.id, month, state.categories);
    const color = cat.color;
    return `
      <div class="cat-bar-row">
        <div class="cat-bar-head">
          <span class="emoji">${escapeHtml(cat.emoji)}</span>
          <span class="name">${escapeHtml(cat.name)}</span>
          <span class="amount ${usage.over ? 'over' : ''}">${formatVNDShort(usage.spent)} / ${formatVNDShort(usage.limit)}</span>
        </div>
        <div class="bar-outer"><div class="bar-inner" style="width:${usage.pct}%; background:linear-gradient(90deg, ${color}cc, ${color});"></div></div>
      </div>`;
  }).join('');

  const recent = sortByDateDesc(month).slice(0, 5);
  $('recentTx').innerHTML = recent.length
    ? recent.map(tx => recentTxHtml(tx)).join('')
    : '<div class="empty">Chưa có giao dịch trong tháng</div>';
}

function recentTxHtml(tx) {
  const cat = state.categories.find(c => c.id === tx.categoryId);
  return `
    <div class="tx-item">
      <div class="tx-emoji">${escapeHtml(cat?.emoji || '📦')}</div>
      <div class="tx-info">
        <div class="tx-note">${escapeHtml(tx.note || '(không ghi chú)')}</div>
        <div class="tx-meta">${escapeHtml(tx.date)} · ${escapeHtml(cat?.name || '')}</div>
      </div>
      <div class="tx-amount">${formatVND(tx.amount)}</div>
    </div>`;
}

// ---------- transactions view ----------
function fillSelects() {
  const opts = state.categories.map(c => `<option value="${c.id}">${escapeHtml(c.emoji)} ${escapeHtml(c.name)}</option>`).join('');
  $('tCategory').innerHTML = opts;
  const filter = $('filterCategory');
  filter.innerHTML = `<option value="">Tất cả nhóm</option>${opts}`;
  filter.value = txFilter.categoryId;
}

function renderTransactions() {
  if (!$('tDate').value) $('tDate').value = dateStr();

  const filtered = searchTransactions(monthTransactions(), state.categories, txFilter);
  const sorted = sortByDateDesc(filtered);

  $('txCount').textContent = `${sorted.length} giao dịch`;
  $('txList').innerHTML = sorted.length
    ? sorted.map(tx => txHtml(tx)).join('')
    : '<div class="empty">Không tìm thấy giao dịch nào</div>';

  $('txList').querySelectorAll('[data-action="delete"]').forEach(btn => {
    btn.addEventListener('click', () => deleteTx(btn.dataset.id));
  });
}

function txHtml(tx) {
  const cat = state.categories.find(c => c.id === tx.categoryId);
  return `
    <div class="tx-item">
      <div class="tx-emoji">${escapeHtml(cat?.emoji || '📦')}</div>
      <div class="tx-info">
        <div class="tx-note">${escapeHtml(tx.note || '(không ghi chú)')}</div>
        <div class="tx-meta">${escapeHtml(tx.date)} · ${escapeHtml(cat?.name || '')}</div>
      </div>
      <div class="tx-amount">${formatVND(tx.amount)}</div>
      <button class="tx-del" data-action="delete" data-id="${tx.id}" aria-label="Xóa">✕</button>
    </div>`;
}

function deleteTx(id) {
  const tx = state.transactions.find(t => t.id === id);
  state.transactions = state.transactions.filter(t => t.id !== id);
  save();
  renderTransactions();
  renderOverview();
  toast(`Đã xóa giao dịch ${tx ? `"${tx.note || tx.date}"` : ''}`);
}

function addTransaction(e) {
  e.preventDefault();
  const amount = Math.round(Number($('tAmount').value) || 0);
  if (amount <= 0) { toast('Số tiền phải lớn hơn 0'); return; }
  const tx = normalizeTransaction({
    id: genId('tx'),
    categoryId: $('tCategory').value,
    amount,
    note: $('tNote').value,
    date: $('tDate').value || dateStr(),
  });
  if (!tx) { toast('Không hợp lệ'); return; }
  state.transactions.push(tx);
  save();
  $('tAmount').value = '';
  $('tNote').value = '';
  toast(`Đã thêm giao dịch ${formatVNDShort(amount)}`);
  setView('transactions');
  renderTransactions();
}

// ---------- categories view ----------
function renderCategories() {
  const month = monthTransactions();
  $('categoryList').innerHTML = state.categories.map(cat => {
    const usage = categoryUsage(cat.id, month, state.categories);
    return `
      <div class="cat-row">
        <span class="emoji">${escapeHtml(cat.emoji)}</span>
        <div class="name">${escapeHtml(cat.name)}</div>
        <div class="meta">${formatVNDShort(usage.spent)} / ${formatVNDShort(usage.limit)} · ${usage.pct}%</div>
        <button class="del" data-action="delete-cat" data-id="${cat.id}">✕ Xóa</button>
      </div>`;
  }).join('');

  $('categoryList').querySelectorAll('[data-action="delete-cat"]').forEach(btn => {
    btn.addEventListener('click', () => deleteCategory(btn.dataset.id));
  });
}

function addCategory(e) {
  e.preventDefault();
  const name = $('cName').value.trim();
  const limit = Math.round(Number($('cLimit').value) || 0);
  if (!name) { toast('Nhập tên nhóm'); return; }
  if (limit <= 0) { toast('Hạn mức phải lớn hơn 0'); return; }
  const cat = normalizeCategory({ id: genId('cat'), name, emoji: $('cEmoji').value || '📦', limit });
  state.categories.push(cat);
  save();
  $('cName').value = ''; $('cEmoji').value = ''; $('cLimit').value = '';
  toast(`Đã thêm nhóm "${cat.name}"`);
  fillSelects();
  renderCategories();
}

function deleteCategory(id) {
  const cat = state.categories.find(c => c.id === id);
  state.categories = state.categories.filter(c => c.id !== id);
  state.transactions = state.transactions.filter(t => t.categoryId !== id);
  save();
  fillSelects();
  renderCategories();
  toast(`Đã xóa nhóm "${cat?.name || ''}" và giao dịch liên quan`);
}

// ---------- month nav ----------
function changeMonth(delta) {
  const [y, m] = currentMonth.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  currentMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  $('monthLabel').textContent = monthLabel(currentMonth);
  renderOverview();
  renderTransactions();
  renderCategories();
}

// ---------- init ----------
document.addEventListener('DOMContentLoaded', () => {
  $('monthLabel').textContent = monthLabel(currentMonth);
  fillSelects();
  document.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => setView(t.dataset.view)));
  $('btnPrevMonth').addEventListener('click', () => changeMonth(-1));
  $('btnNextMonth').addEventListener('click', () => changeMonth(1));
  $('txForm').addEventListener('submit', addTransaction);
  $('catForm').addEventListener('submit', addCategory);
  $('searchTx').addEventListener('input', e => { txFilter.query = e.target.value; renderTransactions(); });
  $('filterCategory').addEventListener('change', e => { txFilter.categoryId = e.target.value; renderTransactions(); });
  renderOverview();
});
