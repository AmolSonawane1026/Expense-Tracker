import * as Yup from 'yup';

export const loginYupSchema = Yup.object().shape({
  email: Yup.string()
    .trim()
    .email('Please enter a valid email address')
    .required('Email is required'),
  password: Yup.string()
    .required('Password is required'),
});

export const registerYupSchema = Yup.object().shape({
  name: Yup.string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(50, 'Name cannot exceed 50 characters')
    .required('Name is required'),
  email: Yup.string()
    .trim()
    .email('Please enter a valid email address')
    .required('Email is required'),
  password: Yup.string()
    .min(6, 'Password must be at least 6 characters')
    .required('Password is required'),
  confirmPassword: Yup.string()
    .oneOf([Yup.ref('password')], 'Passwords must match')
    .required('Please confirm your password'),
});

export const transactionYupSchema = Yup.object().shape({
  title: Yup.string()
    .trim()
    .min(1, 'Title is required')
    .max(120, 'Title cannot exceed 120 characters')
    .required('Title is required'),
  amount: Yup.number()
    .typeError('Amount must be a number')
    .positive('Amount must be greater than zero')
    .required('Amount is required'),
  type: Yup.string()
    .oneOf(['expense', 'income'])
    .required('Transaction type is required'),
  category: Yup.string()
    .trim()
    .required('Category is required'),
  paymentMethod: Yup.string()
    .required('Payment method is required'),
  date: Yup.string()
    .required('Date is required'),
  notes: Yup.string()
    .trim()
    .max(500, 'Notes cannot exceed 500 characters'),
});

export const budgetYupSchema = Yup.object().shape({
  category: Yup.string()
    .trim()
    .required('Category is required'),
  monthlyLimit: Yup.number()
    .typeError('Monthly limit must be a number')
    .positive('Limit must be greater than zero')
    .required('Monthly limit is required'),
});

