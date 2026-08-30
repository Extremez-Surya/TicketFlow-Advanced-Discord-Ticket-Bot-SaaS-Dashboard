import React from 'react';
import clsx from 'clsx';

export function Badge({ children, variant = 'default', size = 'md', className = '' }) {
  const variants = {
    default: 'bg-surface-secondary text-text-secondary border border-border',
    primary: 'bg-primary/10 text-primary border border-primary/25 font-semibold',
    discord: 'bg-primary-discord/15 text-primary-discord border border-primary-discord/30 font-semibold',
    success: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25 font-medium',
    warning: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/25 font-medium',
    danger: 'bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/25 font-medium',
    open: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25 font-semibold',
    claimed: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/25 font-semibold',
    closed: 'bg-slate-500/10 text-slate-600 dark:text-slate-400 border border-slate-500/25 font-medium',
    urgent: 'bg-red-500/15 text-red-600 dark:text-red-400 border border-red-500/35 font-bold',
    high: 'bg-orange-500/15 text-orange-600 dark:text-orange-400 border border-orange-500/30 font-semibold',
    medium: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/25 font-medium',
    low: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25 font-medium',
  };

  const sizes = {
    sm: 'px-2 py-0.5 text-[10px]',
    md: 'px-2.5 py-1 text-xs',
    lg: 'px-3 py-1.5 text-sm',
  };

  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1 rounded-full font-sans tracking-wide',
        variants[variant.toLowerCase()] || variants.default,
        sizes[size],
        className
      )}
    >
      {children}
    </span>
  );
}
