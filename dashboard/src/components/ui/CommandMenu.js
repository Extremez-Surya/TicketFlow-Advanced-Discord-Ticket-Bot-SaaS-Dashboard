import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { Search, LayoutDashboard, Ticket, Layers, FileText, Users, Cpu, HelpCircle, MessageSquare, Ban, Settings, BarChart2 } from 'lucide-react';

export function CommandMenu({ isOpen, onClose, guildId }) {
  const [query, setQuery] = useState('');
  const router = useRouter();

  const navigationItems = [
    { label: 'Overview', path: `/guild/${guildId}`, icon: LayoutDashboard, category: 'Navigation' },
    { label: 'Tickets', path: `/guild/${guildId}/tickets`, icon: Ticket, category: 'Navigation' },
    { label: 'Panels & Builder', path: `/guild/${guildId}/panels`, icon: Layers, category: 'Navigation' },
    { label: 'Form Builder', path: `/guild/${guildId}/forms`, icon: FileText, category: 'Navigation' },
    { label: 'Staff & Team', path: `/guild/${guildId}/staff`, icon: Users, category: 'Navigation' },
    { label: 'Automation & SLA', path: `/guild/${guildId}/automation`, icon: Cpu, category: 'Navigation' },
    { label: 'FAQ Knowledge', path: `/guild/${guildId}/faq`, icon: HelpCircle, category: 'Navigation' },
    { label: 'Quick Replies (/tag)', path: `/guild/${guildId}/quick-replies`, icon: MessageSquare, category: 'Navigation' },
    { label: 'Blacklist', path: `/guild/${guildId}/blacklist`, icon: Ban, category: 'Navigation' },
    { label: 'Analytics & CSAT', path: `/guild/${guildId}/analytics`, icon: BarChart2, category: 'Navigation' },
    { label: 'Server Settings', path: `/guild/${guildId}/settings`, icon: Settings, category: 'Navigation' },
  ];

  const filtered = navigationItems.filter(item =>
    item.label.toLowerCase().includes(query.toLowerCase())
  );

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        onClose(!isOpen);
      }
      if (e.key === 'Escape' && isOpen) {
        onClose(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSelect = (path) => {
    router.push(path);
    onClose(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-24 p-4">
      <div className="fixed inset-0 bg-black/75 backdrop-blur-sm" onClick={() => onClose(false)} />

      <div className="relative w-full max-w-xl bg-surface border border-border rounded-2xl shadow-2xl overflow-hidden z-10 animate-in fade-in zoom-in-95 duration-100">
        <div className="flex items-center gap-3 px-4 border-b border-border bg-surface-secondary/40">
          <Search className="w-4 h-4 text-text-muted shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tickets, panels, settings, commands... (Esc to close)"
            className="w-full bg-transparent py-4 text-sm text-text-primary placeholder:text-text-muted focus:outline-none"
          />
        </div>

        <div className="p-2 max-h-80 overflow-y-auto">
          {filtered.length > 0 ? (
            <div className="space-y-1">
              <div className="px-3 py-1.5 text-[11px] font-semibold text-text-muted uppercase tracking-wider">
                Quick Navigation
              </div>
              {filtered.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.path}
                    onClick={() => handleSelect(item.path)}
                    className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-medium text-text-secondary hover:text-text-primary hover:bg-surface-hover transition-colors text-left"
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-1.5 rounded-md bg-surface-secondary text-primary">
                        <Icon className="w-4 h-4" />
                      </div>
                      <span>{item.label}</span>
                    </div>
                    <span className="text-[10px] text-text-muted bg-surface-secondary px-2 py-0.5 rounded border border-border">Jump</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="py-8 text-center text-xs text-text-muted">
              No results found for &ldquo;{query}&rdquo;
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
