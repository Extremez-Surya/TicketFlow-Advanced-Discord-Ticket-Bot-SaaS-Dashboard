import React from 'react';
import clsx from 'clsx';
import { ChevronDown } from 'lucide-react';

export function Select({
  label,
  options = [],
  error,
  helperText,
  className = '',
  id,
  ...props
}) {
  const selectId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

  return (
    <div className="w-full">
      {label && (
        <label htmlFor={selectId} className="block text-xs font-semibold text-text-secondary mb-1.5 tracking-wide">
          {label}
        </label>
      )}
      <div className="relative">
        <select
          id={selectId}
          className={clsx(
            'w-full appearance-none bg-surface-secondary border rounded-xl pl-3.5 pr-10 py-2.5 text-xs font-medium text-text-primary transition-all focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent focus:bg-surface cursor-pointer shadow-inner',
            error ? 'border-danger focus:ring-danger' : 'border-border',
            className
          )}
          {...props}
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value} className="bg-surface text-text-primary">
              {opt.label}
            </option>
          ))}
        </select>
        <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-text-muted">
          <ChevronDown className="w-4 h-4" />
        </div>
      </div>
      {error ? (
        <p className="text-xs text-danger mt-1 font-medium">{error}</p>
      ) : helperText ? (
        <p className="text-[11px] text-text-muted mt-1">{helperText}</p>
      ) : null}
    </div>
  );
}
