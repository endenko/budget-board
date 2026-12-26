# 💰 BudgetBoard

**Quản lý ngân sách cá nhân** — Dashboard tổng quan, theo dõi giao dịch và nhóm ngân sách.

## Tính năng

### 📊 Tổng quan (Overview)
- 4 thẻ thống kê: Ngân sách / Đã chi / Còn lại / Tỉ lệ tiết kiệm
- Thanh tiến độ ngân sách theo nhóm (có trạng thái vượt ngưỡng)
- 🧾 Giao dịch gần đây

### 💸 Giao dịch (Transactions)
- Thêm giao dịch (nhóm, số tiền, ngày, ghi chú)
- 🔍 Tìm kiếm + lọc theo nhóm
- 🗑️ Xóa giao dịch
- Hiển thị tháng hiện tại + điều hướng cũ/mới

### 🏷️ Ngân sách (Categories)
- Danh sách nhóm với hạn mức + tiến độ + % đã dùng
- Thêm nhóm mới (tên, emoji, hạn mức)
- Xóa nhóm (kèm giao dịch liên quan)

## Cấu trúc
```
budget-board/
├── index.html        # SPA 3 views (Overview / Transactions / Categories)
├── style.css         # Design system (blue-tech)
├── app.js            # State machine, render, localStorage
├── js/
│   ├── utils.js      # Pure helpers (currency, totals, filters, validation)
│   └── data.js       # Seed data (4 nhóm + 6 giao dịch)
├── tests/            # 16 tests (node:test)
├── package.json
├── LICENSE
├── .gitignore
└── README.md
```

## Chạy test
```bash
npm test
```

**16 tests pass** ✓

## Dữ liệu localStorage
Key `budget-board:state:v1` — JSON: `{ version, categories[], transactions[] }`.

## License
MIT — xem file [LICENSE](./LICENSE).
