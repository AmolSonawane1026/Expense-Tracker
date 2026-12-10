export type TransactionType = 'expense' | 'income';
export type TransactionStatus = 'paid' | 'pending' | 'note';

export type PaymentMethod = 
  | 'cash' 
  | 'credit_card' 
  | 'debit_card' 
  | 'upi' 
  | 'bank_transfer' 
  | 'other';

export interface IExpense {
  _id: string;
  userId?: string;
  title: string;
  amount: number;
  type: TransactionType;
  category: string;
  paymentMethod: PaymentMethod;
  status: TransactionStatus;
  date: string | Date;
  notes?: string;
  createdAt?: string | Date;
  updatedAt?: string | Date;
}

export interface IBudget {
  _id: string;
  userId?: string;
  category: string;
  subCategory?: string;
  monthlyLimit: number;
  spent?: number;
  percentage?: number;
  createdAt?: string | Date;
  updatedAt?: string | Date;
}

export interface BudgetSummary {
  inHandSalary: number;
  hasCycleSalary: boolean;
  isUsingDefaultSalary: boolean;
  salaryCreditDay: number;
  cycleKey: string;
  cycleLabel: string;
  totalBudgetCap: number;
  totalBudgetSpent: number;
  totalCapRemaining: number;
  unbudgetedSpent: number;
  totalCommitted: number;
  remainingAfterBudgets: number;
  salaryAllocationRate: number;
}

export interface AnalyticsSummary {
  grossSalary: number;
  inHandSalary: number;
  hasCycleSalary: boolean;
  isUsingDefaultSalary: boolean;
  salaryCreditDay: number;
  cycleKey: string;
  cycleLabel: string;
  totalPaid: number;
  totalPending: number;
  totalNotes: number;
  remainingSalary: number;
  totalBalance: number;
  totalIncome: number;
  totalExpense: number;
  savingsRate: number;
  utilizationRate: number;
  transactionCount: number;
  categoryBreakdown: {
    category: string;
    amount: number;
    count: number;
    percentage: number;
    color: string;
  }[];
  monthlyTrends: {
    month: string;
    income: number;
    expense: number;
    net: number;
  }[];
  paymentDistribution: {
    method: PaymentMethod;
    amount: number;
    percentage: number;
  }[];
}

export const EXPENSE_CATEGORIES = [
  { name: 'Housing & Rent', color: '#6366f1', icon: 'Home' },
  { name: 'Food & Dining', color: '#f59e0b', icon: 'Utensils' },
  { name: 'Groceries', color: '#10b981', icon: 'ShoppingCart' },
  { name: 'Transportation', color: '#3b82f6', icon: 'Car' },
  { name: 'Utilities & Bills', color: '#eab308', icon: 'Zap' },
  { name: 'Entertainment', color: '#ec4899', icon: 'Film' },
  { name: 'Healthcare & Medical', color: '#ef4444', icon: 'HeartPulse' },
  { name: 'Shopping & Apparel', color: '#8b5cf6', icon: 'ShoppingBag' },
  { name: 'Education & Courses', color: '#14b8a6', icon: 'GraduationCap' },
  { name: 'Travel & Vacation', color: '#06b6d4', icon: 'Plane' },
  { name: 'Personal Care', color: '#d946ef', icon: 'Sparkles' },
  { name: 'Miscellaneous Expense', color: '#a855f7', icon: 'Package' },
  { name: 'Other Expense', color: '#64748b', icon: 'HelpCircle' },
] as const;

export const INCOME_CATEGORIES = [
  { name: 'Salary', color: '#10b981', icon: 'Briefcase' },
  { name: 'Freelance & Side Gig', color: '#06b6d4', icon: 'Laptop' },
  { name: 'Investments & Dividends', color: '#6366f1', icon: 'TrendingUp' },
  { name: 'Business Income', color: '#3b82f6', icon: 'Building' },
  { name: 'Gifts & Grants', color: '#f59e0b', icon: 'Gift' },
  { name: 'Other Income', color: '#14b8a6', icon: 'PlusCircle' },
] as const;

export const PAYMENT_METHODS: { value: PaymentMethod; label: string }[] = [
  { value: 'upi', label: 'UPI / Google Pay / PhonePe' },
  { value: 'credit_card', label: 'Credit Card' },
  { value: 'debit_card', label: 'Debit Card' },
  { value: 'bank_transfer', label: 'Bank Transfer / Net Banking' },
  { value: 'cash', label: 'Cash' },
  { value: 'other', label: 'Other' },
];

export const STATUS_OPTIONS: { value: TransactionStatus; label: string }[] = [
  { value: 'paid', label: 'Paid / Settled' },
  { value: 'pending', label: 'Pending / Due' },
  { value: 'note', label: 'Note / Projected' },
];
