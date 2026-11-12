'use client';

import React, { useState } from 'react';
import { formatCurrency } from '@/lib/utils';
import { PieChart as PieIcon } from 'lucide-react';

interface CategoryItem {
  category: string;
  amount: number;
  count: number;
  percentage: number;
  color: string;
}

interface CategoryChartProps {
  categories: CategoryItem[];
  totalExpense: number;
}

export default function CategoryChart({ categories, totalExpense }: CategoryChartProps) {
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  if (!categories || categories.length === 0) {
    return (
      <div className="bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 rounded-2xl p-6 flex flex-col items-center justify-center min-h-[300px] text-center shadow-sm">
        <div className="p-3 bg-slate-100 dark:bg-zinc-800 rounded-full mb-3 text-slate-400">
          <PieIcon className="h-6 w-6" />
        </div>
        <h4 className="text-sm font-semibold text-slate-800 dark:text-zinc-200">No Expense Data Yet</h4>
        <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1 max-w-xs">
          Add your first expense or load demo data to view the category breakdown.
        </p>
      </div>
    );
  }

  // SVG Donut calculation
  const size = 180;
  const strokeWidth = 22;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const slices = categories.map((cat, index) => {
    const strokeLength = (cat.percentage / 100) * circumference;
    const strokeDasharray = `${strokeLength} ${circumference - strokeLength}`;
    const offset = categories
      .slice(0, index)
      .reduce((sum, item) => sum + (item.percentage / 100) * circumference, 0);
    return {
      ...cat,
      strokeDasharray,
      strokeDashoffset: -offset,
    };
  });

  const currentHovered = categories.find((c) => c.category === activeCategory);

  return (
    <div className="bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 rounded-2xl p-6 flex flex-col justify-between shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">Expense by Category</h3>
          <p className="text-xs text-slate-500 dark:text-zinc-400">Current spending distribution</p>
        </div>
        <span className="text-xs px-2.5 py-1 rounded-full bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 font-medium">
          {categories.length} Categories
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        {/* Donut graphic */}
        <div className="md:col-span-5 flex flex-col items-center justify-center relative">
          <svg width={size} height={size} className="transform -rotate-90">
            {slices.map((cat) => {
              const isHovered = activeCategory === cat.category;

              return (
                <circle
                  key={cat.category}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="transparent"
                  stroke={cat.color}
                  strokeWidth={isHovered ? strokeWidth + 4 : strokeWidth}
                  strokeDasharray={cat.strokeDasharray}
                  strokeDashoffset={cat.strokeDashoffset}
                  className="transition-all duration-300 cursor-pointer"
                  onMouseEnter={() => setActiveCategory(cat.category)}
                  onMouseLeave={() => setActiveCategory(null)}
                />
              );
            })}
          </svg>

          {/* Center text in donut */}
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
            {currentHovered ? (
              <>
                <span className="text-xs font-semibold text-slate-500 dark:text-zinc-400 max-w-[100px] truncate">
                  {currentHovered.category}
                </span>
                <span className="text-lg font-bold text-slate-900 dark:text-white">
                  {currentHovered.percentage}%
                </span>
                <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
                  {formatCurrency(currentHovered.amount)}
                </span>
              </>
            ) : (
              <>
                <span className="text-[11px] text-slate-400 dark:text-zinc-500 uppercase tracking-wider">Total</span>
                <span className="text-base font-bold text-slate-900 dark:text-white">
                  {formatCurrency(totalExpense)}
                </span>
                <span className="text-[10px] text-slate-500 dark:text-zinc-400">Spent</span>
              </>
            )}
          </div>
        </div>

        {/* Categories Legend List */}
        <div className="md:col-span-7 space-y-1.5 max-h-[220px] overflow-y-auto pr-1">
          {categories.map((cat) => {
            const isHovered = activeCategory === cat.category;

            return (
              <div
                key={cat.category}
                onMouseEnter={() => setActiveCategory(cat.category)}
                onMouseLeave={() => setActiveCategory(null)}
                className={`flex items-center justify-between p-2 rounded-xl text-xs transition cursor-pointer border ${
                  isHovered
                    ? 'bg-slate-50 dark:bg-zinc-800/80 border-slate-300 dark:border-zinc-700 shadow-xs'
                    : 'bg-white dark:bg-zinc-900 border-transparent hover:bg-slate-50 dark:hover:bg-zinc-800/50'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="h-2.5 w-2.5 rounded-full flex-shrink-0"
                    style={{ backgroundColor: cat.color }}
                  />
                  <span className="font-medium text-slate-800 dark:text-zinc-200 truncate">{cat.category}</span>
                </div>
                <div className="flex items-center gap-2.5 flex-shrink-0">
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {formatCurrency(cat.amount)}
                  </span>
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300">
                    {cat.percentage}%
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
