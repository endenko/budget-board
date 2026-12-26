// BudgetBoard — seed data (sample categories + transactions for the current month)
export const SEED_CATEGORIES = [
  { id: 'food', name: 'Ăn uống', emoji: '🍜', color: '#e8743b', limit: 5000000 },
  { id: 'transport', name: 'Di chuyển', emoji: '🚗', color: '#3a9d5c', limit: 3000000 },
  { id: 'shopping', name: 'Mua sắm', emoji: '🛍️', color: '#d14ba0', limit: 4000000 },
  { id: 'fun', name: 'Giải trí', emoji: '🎬', color: '#7a5ac7', limit: 2000000 },
];

export const SEED_TRANSACTIONS_TEMPLATE = [
  { categoryId: 'food', amount: 1200000, note: 'Cơm gà buổi trưa', dayOffset: -2 },
  { categoryId: 'transport', amount: 320000, note: 'Grab về nhà', dayOffset: -1 },
  { categoryId: 'shopping', amount: 850000, note: 'Giày thể thao', dayOffset: -3 },
  { categoryId: 'fun', amount: 250000, note: 'Xem phim', dayOffset: -5 },
  { categoryId: 'food', amount: 680000, note: 'Cà phê + bánh', dayOffset: -4 },
  { categoryId: 'transport', amount: 180000, note: 'Xăng xe', dayOffset: 0 },
];
