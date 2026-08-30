import React from 'react';
import clsx from 'clsx';

export function Card({ children, className = '', hover = false, ...props }) {
  return (
    <div
      className={clsx(
        'bg-surface border border-border rounded-2xl p-5 shadow-sm transition-all duration-200',
        hover &&
          'hover:border-primary/40 hover:shadow-google-md hover:-translate-y-0.5 cursor-pointer',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ children, className = '', ...props }) {
  return (
    <div
      className={clsx('flex items-center justify-between pb-4 border-b border-border/70 mb-4', className)}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardTitle({ children, className = '', ...props }) {
  return (
    <h3 className={clsx('text-sm font-semibold text-text-primary tracking-tight', className)} {...props}>
      {children}
    </h3>
  );
}

export function CardDescription({ children, className = '', ...props }) {
  return (
    <p className={clsx('text-xs text-text-secondary mt-0.5', className)} {...props}>
      {children}
    </p>
  );
}
