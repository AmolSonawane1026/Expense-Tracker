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
  monthlyLimit: z.coerce
    .number()
    .positive({ message: 'Monthly limit must be greater than zero' }),
});

