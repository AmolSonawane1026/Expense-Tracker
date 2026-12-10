import { z } from 'zod';

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, { message: 'Name must be at least 2 characters' })
    .max(50, { message: 'Name cannot exceed 50 characters' }),
  email: z
    .string()
    .trim()
    .email({ message: 'Please provide a valid email address' })
    .toLowerCase(),
  password: z
    .string()
    .min(6, { message: 'Password must be at least 6 characters' })
    .max(100, { message: 'Password cannot exceed 100 characters' }),
});

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .email({ message: 'Please provide a valid email address' })
    .toLowerCase(),
  password: z
    .string()
    .min(1, { message: 'Password is required' }),
});

export const expenseCreateSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, { message: 'Title is required' })
    .max(120, { message: 'Title cannot exceed 120 characters' }),
  amount: z.coerce
    .number()
    .positive({ message: 'Amount must be greater than zero' }),
  type: z.enum(['expense', 'income'], {
    message: 'Type must be expense or income',
  }),
  category: z
    .string()
    .trim()
    .min(1, { message: 'Category is required' })
    .max(60, { message: 'Category cannot exceed 60 characters' }),
  paymentMethod: z.enum(
    ['cash', 'credit_card', 'debit_card', 'upi', 'bank_transfer', 'other'],
    {
      message: 'Invalid payment method',
    }
  ),
  status: z.enum(['paid', 'pending', 'note']).default('paid'),
  date: z.union([z.string(), z.date()]).optional(),
  notes: z
    .string()
    .trim()
    .max(500, { message: 'Notes cannot exceed 500 characters' })
    .optional(),
});

export const budgetCreateSchema = z.object({
  category: z
    .string()
    .trim()
    .min(1, { message: 'Category is required' })
    .max(60, { message: 'Category cannot exceed 60 characters' }),
  subCategory: z
    .string()
    .trim()
    .max(120, { message: 'Miscellaneous details cannot exceed 120 characters' })
    .optional(),
  monthlyLimit: z.coerce
    .number()
    .positive({ message: 'Monthly limit must be greater than zero' }),
});

export const salaryUpdateSchema = z
  .object({
    inHandSalary: z.coerce
      .number()
      .min(0, { message: 'In-hand salary cannot be negative' })
      .optional(),
    monthlySalary: z.coerce
      .number()
      .min(0, { message: 'Monthly salary cannot be negative' })
      .optional(),
    salaryCreditDay: z.coerce
      .number()
      .int()
      .min(1, { message: 'Salary credit day must be between 1 and 31' })
      .max(31, { message: 'Salary credit day must be between 1 and 31' })
      .optional(),
    cycleKey: z
      .string()
      .regex(/^\d{4}-\d{2}$/, { message: 'Cycle key must be in YYYY-MM format' })
      .optional(),
    applyAsDefault: z.boolean().optional(),
  })
  .refine(
    (data) => data.inHandSalary !== undefined || data.monthlySalary !== undefined,
    { message: 'In-hand salary amount is required' }
  );

