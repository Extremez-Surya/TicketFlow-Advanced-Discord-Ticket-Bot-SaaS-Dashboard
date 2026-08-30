import React from 'react';
import clsx from 'clsx';

export function Input({
  label,
  error,
  helperText,
  icon: Icon,
  className = '',
  id,
  ...props
}) {
  const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

  return (
    <div className="w-full">
      {label && (
        <label htmlFor={inputId} className="block text-xs font-semibold text-text-secondary mb-1.5 tracking-wide">
          {label}
        </label>
      )}
      <div className="relative">
        {Icon && (
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-text-muted">
            <Icon className="w-4 h-4" />
          </div>
        )}
        <input
          id={inputId}
          className={clsx(
            'w-full bg-surface-secondary border rounded-xl px-3.5 py-2.5 text-xs text-text-primary placeholder:text-text-muted transition-all focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent focus:bg-surface shadow-inner',
            Icon ? 'pl-10' : '',
            error ? 'border-danger focus:ring-danger' : 'border-border',
            className
          )}
          {...props}
        />
      </div>
      {error ? (
        <p className="text-xs text-danger mt-1 font-medium">{error}</p>
      ) : helperText ? (
        <p className="text-[11px] text-text-muted mt-1">{helperText}</p>
      ) : null}
    </div>
  );
}

export function Textarea({
  label,
  error,
  helperText,
  className = '',
  id,
  rows = 3,
  ...props
}) {
  const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

  return (
    <div className="w-full">
      {label && (
        <label htmlFor={inputId} className="block text-xs font-semibold text-text-secondary mb-1.5 tracking-wide">
          {label}
        </label>
      )}
      <textarea
        id={inputId}
        rows={rows}
        className={clsx(
          'w-full bg-surface-secondary border rounded-xl px-3.5 py-2.5 text-xs text-text-primary placeholder:text-text-muted transition-all focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent focus:bg-surface shadow-inner',
          error ? 'border-danger focus:ring-danger' : 'border-border',
          className
        )}
        {...props}
      />
      {error ? (
        <p className="text-xs text-danger mt-1 font-medium">{error}</p>
      ) : helperText ? (
        <p className="text-[11px] text-text-muted mt-1">{helperText}</p>
      ) : null}
    </div>
  );
}
