import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  dateStr, addDays, formatVND, formatVNDShort, monthKey, monthRange,
  transactionsInMonth, totalSpent, totalBudget, remaining,
  categorySpent, categoryUsage, savingsRate, isOverBudget,
  normalizeCategory, normalizeTransaction, normalizeState,
  sortByDateDesc, searchTransactions,
} from '../js/utils.js';
import { SEED_CATEGORIES, SEED_TRANSACTIONS_TEMPLATE } from '../js/data.js';

test('dateStr and addDays', () => {
  assert.equal(dateStr(new Date(2026, 11, 26)), '2026-12-26');
  assert.equal(dateStr(addDays(new Date(2026, 0, 31), 1)), '2026-02-01');
});

test('formatVND renders Vietnamese-style number', () => {
  assert.equal(formatVND(1500000), '1.500.000 ₫');
  assert.equal(formatVND(0), '0 ₫');
});

test('formatVNDShort picks Tr or K', () => {
  assert.equal(formatVNDShort(5_000_000), '5 Tr ₫');
  assert.equal(formatVNDShort(1500), '2K ₫');
  assert.equal(formatVNDShort(500), '500 ₫');
});

test('monthKey and monthRange', () => {
  assert.equal(monthKey('2026-12-15'), '2026-12');
  const { start, end } = monthRange('2026-12');
  assert.equal(start, '2026-12-01');
  assert.equal(end, '2026-12-31');
});

test('transactionsInMonth filters correctly', () => {
  const txs = [
    { date: '2026-12-05', amount: 100 },
    { date: '2026-11-30', amount: 200 },
    { date: '2026-12-31', amount: 300 },
  ];
  assert.equal(transactionsInMonth(txs, '2026-12').length, 2);
});

test('totalSpent and totalBudget', () => {
  const cats = [{ limit: 1000000 }, { limit: 500000 }];
  const txs = [{ amount: 400000 }, { amount: 250000 }];
  assert.equal(totalBudget(cats), 1500000);
  assert.equal(totalSpent(txs), 650000);
  assert.equal(remaining(cats, txs), 850000);
});

test('categorySpent filters by id', () => {
  const txs = [
    { categoryId: 'food', amount: 100 },
    { categoryId: 'fun', amount: 50 },
    { categoryId: 'food', amount: 75 },
  ];
  assert.equal(categorySpent(txs, 'food'), 175);
});

test('categoryUsage computes pct and over flag', () => {
  const cats = [{ id: 'food', limit: 1000 }];
  const txs = [{ categoryId: 'food', amount: 800 }];
  assert.deepEqual(categoryUsage('food', txs, cats), { limit: 1000, spent: 800, pct: 80, over: false });
  const over = categoryUsage('food', [{ categoryId: 'food', amount: 1200 }], cats);
  assert.equal(over.over, true);
  assert.equal(over.pct, 100);
});

test('savingsRate returns percentage saved', () => {
  const cats = [{ limit: 1000 }];
  const txs = [{ amount: 600 }];
  assert.equal(savingsRate(cats, txs), 40);
});

test('isOverBudget detects over-budget', () => {
  const cats = [{ limit: 1000 }];
  assert.equal(isOverBudget(cats, [{ amount: 1200 }]), true);
  assert.equal(isOverBudget(cats, [{ amount: 500 }]), false);
});

test('normalizeCategory validates + coerces', () => {
  const c = normalizeCategory({ name: '  Dùng tiền  ', color: 'bogus', limit: 1500000.7, emoji: '🍜' });
  assert.equal(c.name, 'Dùng tiền');
  assert.equal(c.color, '#e8743b'); // invalid → default
  assert.equal(c.limit, 1500001);
});

test('normalizeTransaction rejects invalid amounts and bad dates', () => {
  assert.equal(normalizeTransaction({ amount: 0 }), null);
  assert.equal(normalizeTransaction({ amount: -50 }), null);
  const t = normalizeTransaction({ amount: 250000, note: 'Grab', date: 'bogus' });
  assert.equal(t.date, dateStr());
});

test('normalizeState drops transactions for unknown categories', () => {
  const s = normalizeState({
    categories: [{ id: 'a', name: 'A', limit: 1000 }],
    transactions: [
      { id: 't1', categoryId: 'a', amount: 100, date: '2026-12-01' },
      { id: 't2', categoryId: 'missing', amount: 200, date: '2026-12-02' },
    ],
  });
  assert.equal(s.transactions.length, 1);
  assert.equal(s.transactions[0].id, 't1');
});

test('sortByDateDesc sorts newest first', () => {
  const txs = [{ date: '2026-12-01' }, { date: '2026-12-10' }, { date: '2026-11-15' }];
  const sorted = sortByDateDesc(txs);
  assert.equal(sorted[0].date, '2026-12-10');
  assert.equal(sorted[2].date, '2026-11-15');
});

test('searchTransactions filters by note/category name/date', () => {
  const cats = [{ id: 'food', name: 'Ăn uống' }];
  const txs = [
    { categoryId: 'food', note: 'Cà phê buổi sáng', date: '2026-12-01' },
    { categoryId: 'food', note: 'Vé xem phim', date: '2026-12-02' },
    { categoryId: 'food', note: 'Bánh mì', date: '2026-12-10' },
  ];
  assert.equal(searchTransactions(txs, cats, { query: 'cà phê' }).length, 1);
  assert.equal(searchTransactions(txs, cats, { query: 'uống' }).length, 3);
  assert.equal(searchTransactions(txs, cats, { categoryId: 'food' }).length, 3);
});

test('seed structure', () => {
  SEED_CATEGORIES.forEach(c => {
    assert.ok(c.limit > 0 && c.name && /^#/.test(c.color));
  });
  SEED_TRANSACTIONS_TEMPLATE.forEach(t => {
    assert.ok(SEED_CATEGORIES.some(c => c.id === t.categoryId));
  });
});
