'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useFormik } from 'formik';
import { useTheme } from '@/context/ThemeContext';
import { useAuth } from '@/context/AuthContext';
import { registerYupSchema } from '@/lib/yupSchemas';
import { Wallet, User as UserIcon, Mail, Lock, Eye, EyeOff, ArrowRight, Sun, Moon } from 'lucide-react';

function RegisterForm() {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const { refetchUser } = useAuth();

  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const formik = useFormik({
    initialValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
    validationSchema: registerYupSchema,
    onSubmit: async (values, { setSubmitting }) => {
      setServerError(null);
      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: values.name.trim(),
            email: values.email.trim(),
            password: values.password,
          }),
        });

        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.error || 'Failed to create account');
        }

        await refetchUser();
        router.push('/');
        router.refresh();
      } catch (err) {
        setServerError(err instanceof Error ? err.message : 'Registration failed');
      } finally {
        setSubmitting(false);
      }
    },
  });

  return (
    <div className="min-h-screen bg-[#F8F9FA] dark:bg-[#0B0C0E] flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      {/* Top right theme toggle */}
      <div className="absolute top-4 right-4">
        <button
          type="button"
          onClick={toggleTheme}
          className="h-8 w-8 rounded-lg text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200/70 dark:hover:bg-[#1B1F27] border border-neutral-200 dark:border-[#262A33] flex items-center justify-center cursor-pointer"
          title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} theme`}
          aria-label="Toggle theme"
        >
          {theme === 'light' ? (
            <Moon className="h-3.5 w-3.5 text-neutral-700" />
          ) : (
            <Sun className="h-3.5 w-3.5 text-neutral-300" />
          )}
        </button>
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-sm text-center px-4">
        <div className="inline-flex h-10 w-10 rounded-lg bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-950 items-center justify-center mb-4">
          <Wallet className="h-5 w-5 stroke-[2]" />
        </div>
        <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-50">
          Create your RupeeWise account
        </h2>
        <p className="mt-1 text-xs sm:text-sm text-neutral-500 dark:text-neutral-400">
          Start tracking monthly salary, budgets, and expenses
        </p>
      </div>

      <div className="mt-7 sm:mx-auto sm:w-full sm:max-w-sm px-4">
        <div className="bg-white dark:bg-[#121417] border border-neutral-200 dark:border-[#22262E] py-7 px-6 rounded-xl shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
          <form onSubmit={formik.handleSubmit} noValidate className="space-y-4">
            {serverError && (
              <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 text-xs text-rose-700 dark:text-rose-400 font-medium">
                {serverError}
              </div>
            )}

            {/* Name Field */}
            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                Full Name
              </label>
              <div className="relative">
                <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
                <input
                  type="text"
                  name="name"
                  value={formik.values.name}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  placeholder="John Doe"
                  className={`w-full h-9 pl-9 pr-3 rounded-lg bg-white dark:bg-[#181B20] border text-sm text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 focus:outline-none focus:ring-2 ${
                    formik.touched.name && formik.errors.name
                      ? 'border-rose-500 focus:ring-rose-500/20'
                      : 'border-neutral-200 dark:border-[#262A33] focus:ring-neutral-900/10 dark:focus:ring-white/10 focus:border-neutral-400 dark:focus:border-neutral-500'
                  }`}
                />
              </div>
              {formik.touched.name && formik.errors.name ? (
                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400 font-medium">
                  {formik.errors.name}
                </p>
              ) : null}
            </div>

            {/* Email Field */}
            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
                <input
                  type="text"
                  name="email"
                  value={formik.values.email}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  placeholder="name@example.com"
                  className={`w-full h-9 pl-9 pr-3 rounded-lg bg-white dark:bg-[#181B20] border text-sm text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 focus:outline-none focus:ring-2 ${
                    formik.touched.email && formik.errors.email
                      ? 'border-rose-500 focus:ring-rose-500/20'
                      : 'border-neutral-200 dark:border-[#262A33] focus:ring-neutral-900/10 dark:focus:ring-white/10 focus:border-neutral-400 dark:focus:border-neutral-500'
                  }`}
                  autoComplete="email"
                />
              </div>
              {formik.touched.email && formik.errors.email ? (
                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400 font-medium">
                  {formik.errors.email}
                </p>
              ) : null}
            </div>

            {/* Password Field */}
            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={formik.values.password}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  placeholder="At least 6 characters"
                  className={`w-full h-9 pl-9 pr-9 rounded-lg bg-white dark:bg-[#181B20] border text-sm text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 focus:outline-none focus:ring-2 ${
                    formik.touched.password && formik.errors.password
                      ? 'border-rose-500 focus:ring-rose-500/20'
                      : 'border-neutral-200 dark:border-[#262A33] focus:ring-neutral-900/10 dark:focus:ring-white/10 focus:border-neutral-400 dark:focus:border-neutral-500'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {formik.touched.password && formik.errors.password ? (
                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400 font-medium">
                  {formik.errors.password}
                </p>
              ) : null}
            </div>

            {/* Confirm Password Field */}
            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="confirmPassword"
                  value={formik.values.confirmPassword}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  placeholder="Repeat your password"
                  className={`w-full h-9 pl-9 pr-3 rounded-lg bg-white dark:bg-[#181B20] border text-sm text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 focus:outline-none focus:ring-2 ${
                    formik.touched.confirmPassword && formik.errors.confirmPassword
                      ? 'border-rose-500 focus:ring-rose-500/20'
                      : 'border-neutral-200 dark:border-[#262A33] focus:ring-neutral-900/10 dark:focus:ring-white/10 focus:border-neutral-400 dark:focus:border-neutral-500'
                  }`}
                />
              </div>
              {formik.touched.confirmPassword && formik.errors.confirmPassword ? (
                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400 font-medium">
                  {formik.errors.confirmPassword}
                </p>
              ) : null}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={formik.isSubmitting}
              className="w-full h-9 mt-2 flex items-center justify-center gap-2 px-4 rounded-lg text-xs font-medium bg-neutral-900 hover:bg-neutral-800 text-white dark:bg-neutral-100 dark:hover:bg-neutral-200 dark:text-neutral-950 disabled:opacity-50 cursor-pointer"
            >
              <span>{formik.isSubmitting ? 'Creating account...' : 'Create Account'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-neutral-200 dark:border-[#22262E] text-center text-xs text-neutral-500 dark:text-neutral-400">
            Already have an account?{' '}
            <Link
              href="/login"
              className="font-medium text-neutral-900 dark:text-neutral-100 hover:underline cursor-pointer"
            >
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return <RegisterForm />;
}
