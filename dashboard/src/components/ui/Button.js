import React from 'react';
import clsx from 'clsx';

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  className = '',
  icon: Icon,
  ...props
}) {
  const baseStyles =
    'inline-flex items-center justify-center font-medium rounded-full transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-background disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98] select-none';

  const variants = {
    // Google Blue Filled Button
    primary:
      'bg-primary hover:bg-primary-hover text-white shadow-google-sm hover:shadow-google-md focus:ring-primary',
    // Discord Blurple Button
    discord:
      'bg-primary-discord hover:bg-primary-discord-hover text-white shadow-google-sm hover:shadow-google-md focus:ring-primary-discord',
    // Material 3 Tonal Button
    tonal:
      'bg-primary/10 hover:bg-primary/20 text-primary font-semibold border border-primary/20 focus:ring-primary',
    // Google Outlined / Secondary Button
    secondary:
      'bg-surface hover:bg-surface-hover text-text-primary border border-border hover:border-primary/40 shadow-sm focus:ring-border',
    // Danger Action Button
    danger:
      'bg-danger hover:bg-red-700 text-white shadow-google-sm hover:shadow-google-md focus:ring-danger',
    // Success Button
    success:
      'bg-success hover:bg-green-700 text-white shadow-google-sm hover:shadow-google-md focus:ring-success',
    // Text / Ghost Button
    ghost:
      'bg-transparent hover:bg-surface-hover text-text-secondary hover:text-text-primary focus:ring-border',
  };

  const sizes = {
    sm: 'px-3 py-1.5 text-xs gap-1.5',
    md: 'px-4.5 py-2 text-xs font-semibold gap-2',
    lg: 'px-6 py-2.5 text-sm font-semibold gap-2.5',
  };

  return (
    <button
      disabled={disabled || loading}
      className={clsx(baseStyles, variants[variant] || variants.primary, sizes[size], className)}
      {...props}
    >
      {loading ? (
        <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-current" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
      ) : Icon ? (
        <Icon className="w-4 h-4 shrink-0" />
      ) : null}
      {children}
    </button>
  );
}
