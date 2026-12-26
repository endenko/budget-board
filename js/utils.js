// BudgetBoard — pure helpers
export const STORAGE_KEY = 'budget-board:state:v1';

export function dateStr(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDays(d, n) {
  const out = new Date(d);
  out.setDate(out.getDate() + n);
  return out;
}

export function formatVND(amount) {
  const n = Math.round(Number(amount) || 0);
  return n.toLocaleString('vi-VN') + ' ₫';
}

export function formatVNDShort(amount) {
  const n = Math.round(Number(amount) || 0);
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1) + ' Tr ₫';
  if (n >= 1_000) return Math.round(n / 1_000) + 'K ₫';
  return n + ' ₫';
}

export function monthKey(date) {
  return String(date || '').slice(0, 7); // YYYY-MM
}

export function monthRange(month) {
  const [y, m] = month.split('-').map(Number);
  const start = new Date(y, m - 1, 1);
  const end = new Date(y, m, 0);
  return { start: dateStr(start), end: dateStr(end) };
}

export function transactionsInMonth(transactions, month) {
  const { start, end } = monthRange(month);
  return (transactions || []).filter(t => t.date >= start && t.date <= end);
}

export function totalSpent(transactions) {
  return (transactions || []).reduce((s, t) => s + (Math.round(Number(t.amount) || 0)), 0);
}

export function totalBudget(categories) {
  return (categories || []).reduce((s, c) => s + (Math.round(Number(c.limit) || 0)), 0);
}

export function remaining(categories, transactions) {
  return totalBudget(categories) - totalSpent(transactions);
}

export function categorySpent(transactions, categoryId) {
  return (transactions || [])
    .filter(t => t.categoryId === categoryId)
    .reduce((s, t) => s + (Math.round(Number(t.amount) || 0)), 0);
}

export function categoryUsage(categoryId, transactions, categories) {
  const cat = (categories || []).find(c => c.id === categoryId);
  if (!cat) return { limit: 0, spent: 0, pct: 0 };
  const spent = categorySpent(transactions, categoryId);
  const limit = Math.max(0, Math.round(Number(cat.limit) || 0));
  const pct = limit > 0 ? Math.min(100, Math.round((spent / limit) * 100)) : 0;
  return { limit, spent, pct, over: spent > limit && limit > 0 };
}

export function savingsRate(categories, transactions) {
  const budget = totalBudget(categories);
  if (budget <= 0) return 0;
  const spent = totalSpent(transactions);
  return Math.round(((budget - spent) / budget) * 100);
}

export function isOverBudget(categories, transactions) {
  return totalSpent(transactions) > totalBudget(categories) && totalBudget(categories) > 0;
}

export function normalizeCategory(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const name = String(raw.name || '').trim().slice(0, 60) || 'Nhóm chưa đặt tên';
  return {
    id: raw.id || genId('cat'),
    name,
    emoji: raw.emoji || '📦',
    color: /^#[0-9a-fA-F]{6}$/.test(raw.color || '') ? raw.color : '#e8743b',
    limit: Math.max(0, Math.round(Number(raw.limit) || 0)),
  };
}

export function normalizeTransaction(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const amount = Math.round(Number(raw.amount) || 0);
  if (amount <= 0) return null;
  const date = /^\d{4}-\d{2}-\d{2}$/.test(raw.date || '') ? raw.date : dateStr();
  return {
    id: raw.id || genId('tx'),
    categoryId: String(raw.categoryId || ''),
    amount,
    note: String(raw.note || '').trim().slice(0, 200),
    date,
    createdAt: raw.createdAt || new Date().toISOString(),
  };
}

export function genId(prefix = 'id') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function normalizeState(raw) {
  const base = { version: 1, categories: [], transactions: [] };
  if (!raw || typeof raw !== 'object') return base;
  const categories = Array.isArray(raw.categories) ? raw.categories.map(normalizeCategory).filter(Boolean) : [];
  const catIds = new Set(categories.map(c => c.id));
  const transactions = Array.isArray(raw.transactions)
    ? raw.transactions.map(normalizeTransaction).filter(t => t && catIds.has(t.categoryId))
    : [];
  return { version: 1, categories, transactions };
}

export function sortByDateDesc(transactions) {
  return [...(transactions || [])].sort((a, b) => {
    if (b.date !== a.date) return b.date < a.date ? -1 : 1;
    return String(a.createdAt || '') < String(b.createdAt || '') ? 1 : -1;
  });
}

export function searchTransactions(transactions, categories, { query = '', categoryId = '' } = {}) {
  const q = String(query || '').trim().toLowerCase();
  const catMap = new Map((categories || []).map(c => [c.id, c]));
  return (transactions || []).filter(t => {
    if (categoryId && t.categoryId !== categoryId) return false;
    if (!q) return true;
    const cat = catMap.get(t.categoryId);
    return (t.note || '').toLowerCase().includes(q)
      || (cat?.name || '').toLowerCase().includes(q)
      || (t.date || '').includes(q);
  });
}

export function validateState(raw) {
  return normalizeState(raw);
}
