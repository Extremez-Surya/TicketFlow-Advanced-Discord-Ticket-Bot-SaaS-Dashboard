import React from 'react';
import clsx from 'clsx';

export function Tabs({ tabs, activeTab, onChange, className = '' }) {
  return (
    <div
      className={clsx(
        'flex items-center gap-1 p-1 bg-surface-secondary rounded-full border border-border overflow-x-auto select-none',
        className
      )}
    >
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            onClick={() => onChange(tab.id)}
            type="button"
            className={clsx(
              'flex items-center gap-2 px-4 py-1.5 text-xs font-semibold rounded-full transition-all duration-200 shrink-0',
              isActive
                ? 'bg-surface text-primary shadow-sm border border-border/80'
                : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover/60'
            )}
          >
            {Icon && <Icon className="w-3.5 h-3.5" />}
            <span>{tab.label}</span>
            {tab.badge !== undefined && (
              <span
                className={clsx(
                  'px-1.5 py-0.2 text-[10px] rounded-full font-bold',
                  isActive ? 'bg-primary/15 text-primary' : 'bg-surface text-text-muted'
                )}
              >
                {tab.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
