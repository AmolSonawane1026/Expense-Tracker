# RupeeWise — Personal Expense & Budget Tracker

A full-stack Personal Expense & Finance Tracker built with **Next.js (App Router)**, **Tailwind CSS**, **TypeScript**, and **MongoDB (Mongoose)**. It features unified frontend views and backend REST API route handlers.

---

## ✨ Features

- **Dashboard & Analytics**:
  - **Net Balance, Total Income, Total Expenses, and Savings Rate %** summary cards.
  - **Interactive Category Spending Donut Chart** with percentage breakdowns and hover tooltips.
  - **Monthly Income vs Expense Comparison Bar Chart** (6-month history).
  - **Category Budgets & Progress Indicators**: Track spending limits per category with dynamic warning states (Green < 75%, Amber 75-99%, Red >= 100% exceeded).
- **Transaction Management**:
  - Log both **Expenses** and **Incomes**.
  - Categorization (Housing, Groceries, Dining, Utilities, Transportation, Salary, Freelance, etc.).
  - Payment method tags (UPI / Google Pay, Credit Card, Debit Card, Bank Transfer, Cash).
  - Search transactions by title or remarks.
  - Filter by transaction type (All, Expense, Income) and category.
  - Sort by date (newest/oldest) or amount (highest/lowest).
  - Full CRUD: Add, View, Edit, and Delete transactions.
  - **Export to CSV**: Export your filtered transactions directly into spreadsheet-ready CSV files.
- **Developer & User Experience**:
  - **1-Click Demo Data Seeding**: Quickly test the app with realistic sample transactions and budgets.
  - **Real-time MongoDB Connection Indicator**: Live connection health check badge in the header.
  - Fully responsive fintech-inspired dark mode UI.

---

## 🚀 Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Database**: MongoDB with Mongoose
- **Icons**: Lucide React
- **Date Handling**: date-fns

---

## 🛠️ Getting Started

### 1. Prerequisites
Ensure you have Node.js (v18+) and MongoDB installed locally, or obtain a connection string from [MongoDB Atlas](https://www.mongodb.com/atlas).

### 2. Configure Environment Variables
A `.env.local` file has been created with default local MongoDB settings:

```env
MONGODB_URI=mongodb://localhost:27017/expense_tracker
```

For MongoDB Atlas (cloud), update `.env.local` to:
```env
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/expense_tracker?retryWrites=true&w=majority
```

### 3. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🔌 Backend API Endpoints

All backend APIs are located in `src/app/api/...`:

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Checks MongoDB connection status |
| `GET` | `/api/expenses` | Fetches transactions (filters: `search`, `type`, `category`, `sort`, `limit`) |
| `POST` | `/api/expenses` | Creates a new expense or income transaction |
| `GET` | `/api/expenses/:id` | Fetches a single transaction |
| `PUT` | `/api/expenses/:id` | Updates an existing transaction |
| `DELETE` | `/api/expenses/:id` | Deletes a transaction |
| `GET` | `/api/analytics` | Returns aggregated metrics, category breakdown, monthly trends |
| `GET` | `/api/budgets` | Returns category budget limits with current monthly spending |
| `POST` | `/api/budgets` | Creates or updates a monthly budget limit |
| `DELETE` | `/api/budgets?id=:id` | Deletes a category budget |
| `POST` | `/api/seed` | Seeds realistic sample transactions and budgets for instant testing |

---

## 📦 Project Structure

```text
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── analytics/route.ts      # Metrics & chart aggregations
│   │   │   ├── budgets/route.ts        # Budget limits & month tracking
│   │   │   ├── expenses/
│   │   │   │   ├── route.ts            # GET & POST transactions
│   │   │   │   └── [id]/route.ts       # GET, PUT, DELETE by id
│   │   │   ├── health/route.ts         # Database connection check
│   │   │   └── seed/route.ts           # Demo data generator
│   │   ├── globals.css                 # Global Tailwind CSS styles
│   │   ├── layout.tsx                  # Root layout & page metadata
│   │   └── page.tsx                    # Main Dashboard page
│   ├── components/
│   │   ├── BudgetModal.tsx             # Modal to set category spending limits
│   │   ├── BudgetTracker.tsx           # Category budget progress bars
│   │   ├── CategoryChart.tsx           # Interactive SVG Donut chart
│   │   ├── Navbar.tsx                  # Header with status & action buttons
│   │   ├── SummaryCards.tsx            # Top KPI metrics cards
│   │   ├── TransactionList.tsx         # Searchable, filterable table
│   │   ├── TransactionModal.tsx        # Add / Edit transaction modal
│   │   └── TrendChart.tsx              # Monthly comparison bar chart
│   ├── lib/
│   │   ├── mongodb.ts                  # Cached Mongoose connection helper
│   │   └── utils.ts                    # Formatters & CSV exporter
│   ├── models/
│   │   ├── Budget.ts                   # Mongoose Budget model
│   │   └── Expense.ts                  # Mongoose Expense model
│   └── types/
│       └── expense.ts                  # TypeScript types & category data
├── .env.example
├── .env.local
├── package.json
└── tsconfig.json
```
