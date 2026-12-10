'use client';

import React, { useId, useSyncExternalStore } from 'react';
import Select, { Props as SelectProps, GroupBase } from 'react-select';
import CreatableSelect, { CreatableProps } from 'react-select/creatable';
import { useTheme } from '@/context/ThemeContext';

export interface OptionType {
  value: string;
  label: string;
  color?: string;
  icon?: React.ReactNode;
}

const emptySubscribe = () => () => {};

function useIsMounted() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

export function getSelectStyles(
  isDark: boolean,
  hasError?: boolean,
  size: 'sm' | 'md' = 'sm'
) {
  return {
    control: (base: Record<string, unknown>, state: { isFocused: boolean }) => ({
      ...base,
      backgroundColor: isDark ? '#181B20' : '#FFFFFF',
      borderColor: hasError
        ? '#e11d48'
        : state.isFocused
        ? isDark
          ? '#71717a'
          : '#52525b'
        : isDark
        ? '#262A33'
        : '#e5e7eb',
      boxShadow: hasError
        ? '0 0 0 2px rgba(225, 29, 72, 0.16)'
        : state.isFocused
        ? isDark
          ? '0 0 0 2px rgba(255, 255, 255, 0.08)'
          : '0 0 0 2px rgba(24, 24, 27, 0.08)'
        : '0 1px 2px rgba(0, 0, 0, 0.03)',
      borderRadius: '0.5rem',
      padding: size === 'md' ? '0 4px' : '0 2px',
      fontSize: size === 'md' ? '0.875rem' : '0.8125rem',
      cursor: 'pointer',
      height: size === 'md' ? '42px' : '36px',
      minHeight: size === 'md' ? '42px' : '36px',
      '&:hover': {
        borderColor: hasError
          ? '#e11d48'
          : state.isFocused
          ? isDark
            ? '#71717a'
            : '#52525b'
          : isDark
          ? '#383E4A'
          : '#d1d5db',
      },
    }),
    valueContainer: (base: Record<string, unknown>) => ({
      ...base,
      padding: size === 'md' ? '0 10px' : '0 8px',
      height: '100%',
      cursor: 'pointer',
    }),
    singleValue: (base: Record<string, unknown>) => ({
      ...base,
      color: isDark ? '#f4f4f5' : '#18181b',
      fontWeight: 500,
      margin: 0,
    }),
    input: (base: Record<string, unknown>) => ({
      ...base,
      color: isDark ? '#f4f4f5' : '#18181b',
      cursor: 'text',
      margin: 0,
      padding: 0,
    }),
    placeholder: (base: Record<string, unknown>) => ({
      ...base,
      color: isDark ? '#71717a' : '#9ca3af',
      fontSize: '0.8125rem',
    }),
    menu: (base: Record<string, unknown>) => ({
      ...base,
      backgroundColor: isDark ? '#15181E' : '#ffffff',
      border: `1px solid ${isDark ? '#262A33' : '#e5e7eb'}`,
      borderRadius: '0.5rem',
      boxShadow: isDark
        ? '0 12px 28px -4px rgba(0, 0, 0, 0.6)'
        : '0 10px 25px -5px rgba(0, 0, 0, 0.08), 0 4px 10px -4px rgba(0, 0, 0, 0.04)',
      zIndex: 9999,
      overflow: 'hidden',
      padding: '4px',
    }),
    menuPortal: (base: Record<string, unknown>) => ({
      ...base,
      zIndex: 9999,
    }),
    menuList: (base: Record<string, unknown>) => ({
      ...base,
      padding: 0,
      maxHeight: '220px',
    }),
    option: (
      base: Record<string, unknown>,
      state: { isSelected: boolean; isFocused: boolean }
    ) => ({
      ...base,
      borderRadius: '0.375rem',
      backgroundColor: state.isSelected
        ? isDark
          ? '#27272a'
          : '#18181b'
        : state.isFocused
        ? isDark
          ? '#1E222A'
          : '#f4f4f5'
        : 'transparent',
      color: state.isSelected ? '#ffffff' : isDark ? '#e4e4e7' : '#27272a',
      fontSize: '0.8125rem',
      padding: '7px 10px',
      cursor: 'pointer',
      fontWeight: state.isSelected ? 600 : 400,
      '&:active': {
        backgroundColor: isDark ? '#3f3f46' : '#27272a',
        color: '#ffffff',
      },
    }),
    indicatorSeparator: () => ({
      display: 'none',
    }),
    indicatorsContainer: (base: Record<string, unknown>) => ({
      ...base,
      height: size === 'md' ? '40px' : '34px',
    }),
    dropdownIndicator: (
      base: Record<string, unknown>,
      state: { selectProps: { menuIsOpen?: boolean } }
    ) => ({
      ...base,
      color: isDark ? '#71717a' : '#6b7280',
      cursor: 'pointer',
      padding: size === 'md' ? '0 8px' : '0 6px',
      transform: state.selectProps.menuIsOpen ? 'rotate(180deg)' : 'none',
      '&:hover': {
        color: isDark ? '#e4e4e7' : '#18181b',
      },
    }),
    clearIndicator: (base: Record<string, unknown>) => ({
      ...base,
      color: isDark ? '#71717a' : '#6b7280',
      cursor: 'pointer',
      padding: '4px',
      '&:hover': {
        color: '#e11d48',
      },
    }),
  };
}

export interface CustomSelectProps<
  Option = OptionType,
  IsMulti extends boolean = false,
  Group extends GroupBase<Option> = GroupBase<Option>
> extends SelectProps<Option, IsMulti, Group> {
  hasError?: boolean;
  size?: 'sm' | 'md';
}

export function CustomSelect<
  Option = OptionType,
  IsMulti extends boolean = false,
  Group extends GroupBase<Option> = GroupBase<Option>
>({ hasError, size = 'sm', ...props }: CustomSelectProps<Option, IsMulti, Group>) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const instanceId = useId();
  const isMounted = useIsMounted();

  if (!isMounted) {
    return (
      <div
        className={`${size === 'md' ? 'h-[42px]' : 'h-9'} w-full rounded-lg bg-white dark:bg-[#181B20] border border-neutral-200 dark:border-[#262A33]`}
      />
    );
  }

  return (
    <Select
      instanceId={props.id || instanceId}
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      styles={getSelectStyles(isDark, hasError, size) as any}
      menuPortalTarget={typeof document !== 'undefined' ? document.body : null}
      menuPosition="fixed"
      {...props}
    />
  );
}

export interface CustomCreatableSelectProps<
  Option = OptionType,
  IsMulti extends boolean = false,
  Group extends GroupBase<Option> = GroupBase<Option>
> extends CreatableProps<Option, IsMulti, Group> {
  hasError?: boolean;
  size?: 'sm' | 'md';
}

export function CustomCreatableSelect<
  Option = OptionType,
  IsMulti extends boolean = false,
  Group extends GroupBase<Option> = GroupBase<Option>
>({ hasError, size = 'sm', ...props }: CustomCreatableSelectProps<Option, IsMulti, Group>) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const instanceId = useId();
  const isMounted = useIsMounted();

  if (!isMounted) {
    return (
      <div
        className={`${size === 'md' ? 'h-[42px]' : 'h-9'} w-full rounded-lg bg-white dark:bg-[#181B20] border border-neutral-200 dark:border-[#262A33]`}
      />
    );
  }

  return (
    <CreatableSelect
      instanceId={props.id || instanceId}
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      styles={getSelectStyles(isDark, hasError, size) as any}
      menuPortalTarget={typeof document !== 'undefined' ? document.body : null}
      menuPosition="fixed"
      formatCreateLabel={(inputValue) => `+ Create "${inputValue}"`}
      {...props}
    />
  );
}
