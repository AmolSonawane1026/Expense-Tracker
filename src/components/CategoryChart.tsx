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
  isLoading?: boolean;
}

export default function CategoryChart({ categories, totalExpense, isLoading = false }: CategoryChartProps) {
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  if (isLoading) {
    return (
      <div className="bg-white dark:bg-[#121417] border border-neutral-200 dark:border-[#22262E] rounded-xl p-5 flex flex-col justify-between min-h-[290px] shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="space-y-1.5">
          <div className="h-4 w-36 rounded bg-neutral-100 dark:bg-[#1B1F27]" />
          <div className="h-3 w-48 rounded bg-neutral-100 dark:bg-[#1B1F27]" />
        </div>
        <div className="flex-1 flex items-center justify-center text-xs text-neutral-400 dark:text-neutral-500">
          Loading category breakdown...
        </div>
      </div>
    );
  }

  if (!categories || categories.length === 0) {
    return (
      <div className="bg-white dark:bg-[#121417] border border-neutral-200 dark:border-[#22262E] rounded-xl p-6 flex flex-col items-center justify-center min-h-[290px] text-center shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="p-2.5 bg-neutral-100 dark:bg-[#181B20] border border-neutral-200 dark:border-[#262A33] rounded-lg mb-3 text-neutral-400">
          <PieIcon className="h-5 w-5" />
        </div>
        <h4 className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
          No Expense Data Yet
        </h4>
        <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 max-w-xs">
          Add your first expense to view the category breakdown.
        </p>
      </div>
    );
  }

  // SVG Donut calculation
  const size = 176;
  const strokeWidth = 17;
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
    <div className="bg-white dark:bg-[#121417] border border-neutral-200 dark:border-[#22262E] rounded-xl p-4 sm:p-5 flex flex-col justify-between shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            Expense by Category
          </h3>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Distribution across active categories
          </p>
        </div>
        <span className="text-[11px] px-2 py-0.5 rounded-md bg-neutral-100 dark:bg-[#1A1D24] border border-neutral-200/80 dark:border-[#262A33] text-neutral-600 dark:text-neutral-300 font-medium tabular-nums shrink-0">
          {categories.length} {categories.length === 1 ? 'Category' : 'Categories'}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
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
                  strokeWidth={isHovered ? strokeWidth + 3 : strokeWidth}
                  strokeDasharray={cat.strokeDasharray}
                  strokeDashoffset={cat.strokeDashoffset}
                  className="cursor-pointer"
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
                <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 max-w-[100px] truncate">
                  {currentHovered.category}
                </span>
                <span className="text-lg font-semibold tabular-nums text-neutral-900 dark:text-white">
                  {currentHovered.percentage}%
                </span>
                <span className="text-[11px] text-neutral-600 dark:text-neutral-300 font-medium tabular-nums">
                  {formatCurrency(currentHovered.amount)}
                </span>
              </>
            ) : (
              <>
                <span className="text-[10px] text-neutral-400 dark:text-neutral-500 uppercase tracking-wider font-medium">
                  Total
                </span>
                <span className="text-base font-semibold tabular-nums text-neutral-900 dark:text-white">
                  {formatCurrency(totalExpense)}
                </span>
                <span className="text-[10px] text-neutral-500 dark:text-neutral-400">Spent</span>
              </>
            )}
          </div>
        </div>

        {/* Categories Legend List */}
        <div className="md:col-span-7 space-y-1 max-h-[210px] overflow-y-auto pr-1">
          {categories.map((cat) => {
            const isHovered = activeCategory === cat.category;

            return (
              <div
                key={cat.category}
                onMouseEnter={() => setActiveCategory(cat.category)}
                onMouseLeave={() => setActiveCategory(null)}
                className={`flex items-center justify-between px-2.5 py-2 rounded-lg text-xs cursor-pointer border ${
                  isHovered
                    ? 'bg-neutral-50 dark:bg-[#181B20] border-neutral-200 dark:border-[#2A2F3A]'
                    : 'bg-transparent border-transparent hover:bg-neutral-50 dark:hover:bg-[#181B20]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="h-2 w-2 rounded-full flex-shrink-0"
                    style={{ backgroundColor: cat.color }}
                  />
                  <span className="font-medium text-neutral-800 dark:text-neutral-200 truncate">
                    {cat.category}
                  </span>
                </div>
                <div className="flex items-center gap-2.5 flex-shrink-0 tabular-nums">
                  <span className="font-medium text-neutral-900 dark:text-neutral-100">
                    {formatCurrency(cat.amount)}
                  </span>
                  <span className="w-9 text-right text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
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
