import React, { useState } from 'react';
import { useRouter } from 'next/router';
import {
  LayoutDashboard,
  Ticket,
  Layers,
  FileText,
  Users,
  Cpu,
  HelpCircle,
  MessageSquare,
  Ban,
  FileCode,
  BarChart2,
  Settings,
  ChevronDown,
  LogOut,
  Sparkles,
  Server
} from 'lucide-react';
import clsx from 'clsx';
import { useAuth } from '../../context/AuthContext';

export function Sidebar({ guildId, collapsed, setCollapsed }) {
  const router = useRouter();
  const { user, guilds, logout } = useAuth();
  const [serverDropdownOpen, setServerDropdownOpen] = useState(false);

  const currentGuild = guilds.find((g) => g.id === guildId) || {
    name: 'Discord Server',
    id: guildId,
  };

  const navGroups = [
    {
      title: 'Support Desk',
      items: [
        { label: 'Overview', href: `/guild/${guildId}`, icon: LayoutDashboard },
        { label: 'Tickets', href: `/guild/${guildId}/tickets`, icon: Ticket },
        { label: 'Panels & Builder', href: `/guild/${guildId}/panels`, icon: Layers },
        { label: 'Form Builder', href: `/guild/${guildId}/forms`, icon: FileText },
        { label: 'Staff & Team', href: `/guild/${guildId}/staff`, icon: Users },
        { label: 'Transcripts', href: `/guild/${guildId}/transcripts`, icon: FileCode },
      ],
    },
    {
      title: 'Automation & SLA',
      items: [
        { label: 'Automations', href: `/guild/${guildId}/automation`, icon: Cpu },
      ],
    },
    {
      title: 'Knowledge Base',
      items: [
        { label: 'FAQ', href: `/guild/${guildId}/faq`, icon: HelpCircle },
        { label: 'Quick Replies', href: `/guild/${guildId}/quick-replies`, icon: MessageSquare },
        { label: 'Blacklist', href: `/guild/${guildId}/blacklist`, icon: Ban },
      ],
    },
    {
      title: 'Intelligence',
      items: [
        { label: 'Analytics & CSAT', href: `/guild/${guildId}/analytics`, icon: BarChart2 },
        { label: 'Server Settings', href: `/guild/${guildId}/settings`, icon: Settings },
      ],
    },
  ];

  const handleGuildSwitch = (newGuildId) => {
    setServerDropdownOpen(false);
    router.push(`/guild/${newGuildId}`);
  };

  return (
    <aside
      className={clsx(
        'h-screen bg-surface border-r border-border flex flex-col justify-between transition-all duration-200 z-30 shrink-0 select-none shadow-sm',
        collapsed ? 'w-18' : 'w-64'
      )}
    >
      {/* Top Section */}
      <div className="flex flex-col h-full overflow-hidden">
        {/* Brand Header */}
        <div className="h-16 flex items-center justify-between px-5 border-b border-border bg-surface-secondary/40 shrink-0">
          <div
            className="flex items-center gap-3 overflow-hidden cursor-pointer"
            onClick={() => router.push(`/guild/${guildId}`)}
          >
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-primary to-primary-light flex items-center justify-center text-white shadow-google-sm font-black text-sm shrink-0">
              TF
            </div>
            {!collapsed && (
              <div className="flex flex-col">
                <span className="font-bold text-sm text-text-primary tracking-tight">TicketFlow</span>
                <span className="text-[10px] text-google-blue font-semibold uppercase tracking-wider">
                  Enterprise Suite
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Server Selector Button */}
        {!collapsed && (
          <div className="p-3 border-b border-border shrink-0 relative">
            <button
              onClick={() => setServerDropdownOpen(!serverDropdownOpen)}
              className="w-full flex items-center justify-between p-2 rounded-2xl bg-surface-secondary hover:bg-surface-hover border border-border transition-all duration-200 shadow-sm"
            >
              <div className="flex items-center gap-2.5 overflow-hidden">
                {currentGuild.icon ? (
                  <img src={currentGuild.icon} alt="" className="w-7 h-7 rounded-xl object-cover" />
                ) : (
                  <div className="w-7 h-7 rounded-xl bg-primary/15 text-primary flex items-center justify-center font-bold text-xs shrink-0">
                    {currentGuild.name.charAt(0)}
                  </div>
                )}
                <div className="truncate text-left">
                  <div className="text-xs font-semibold text-text-primary truncate">{currentGuild.name}</div>
                  <div className="text-[10px] text-text-muted">Connected Guild</div>
                </div>
              </div>
              <ChevronDown
                className={clsx(
                  'w-3.5 h-3.5 text-text-muted transition-transform duration-200',
                  serverDropdownOpen && 'rotate-180'
                )}
              />
            </button>

            {/* Server Dropdown */}
            {serverDropdownOpen && (
              <div className="absolute top-16 left-3 right-3 bg-surface border border-border rounded-3xl shadow-google-modal z-50 p-2 space-y-1 animate-in fade-in zoom-in-95">
                <div className="px-3 py-1.5 text-[10px] font-bold text-text-muted uppercase tracking-wider">
                  Switch Server
                </div>
                {guilds.map((g) => (
                  <button
                    key={g.id}
                    onClick={() => handleGuildSwitch(g.id)}
                    className={clsx(
                      'w-full flex items-center gap-2.5 p-2 rounded-xl text-left text-xs transition-colors',
                      g.id === guildId
                        ? 'bg-primary/15 text-primary font-bold'
                        : 'text-text-secondary hover:bg-surface-hover hover:text-text-primary'
                    )}
                  >
                    {g.icon ? (
                      <img src={g.icon} alt="" className="w-6 h-6 rounded-lg object-cover" />
                    ) : (
                      <div className="w-6 h-6 rounded-lg bg-surface-secondary flex items-center justify-center text-[10px] font-bold">
                        {g.name.charAt(0)}
                      </div>
                    )}
                    <span className="truncate">{g.name}</span>
                  </button>
                ))}
                <button
                  onClick={() => router.push('/guilds')}
                  className="w-full flex items-center gap-2 p-2 mt-1 rounded-xl text-left text-xs text-text-muted hover:text-text-primary hover:bg-surface-hover border-t border-border"
                >
                  <Server className="w-3.5 h-3.5 text-primary" />
                  <span>Manage All Servers</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Navigation Groups */}
        <div className="flex-1 overflow-y-auto p-3 space-y-4">
          {navGroups.map((group, gIdx) => (
            <div key={gIdx} className="space-y-1">
              {!collapsed && (
                <div className="px-3 py-1 text-[10px] font-bold text-text-muted uppercase tracking-wider">
                  {group.title}
                </div>
              )}
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive =
                  router.asPath === item.href ||
                  (item.href !== `/guild/${guildId}` && router.asPath.startsWith(item.href));

                return (
                  <button
                    key={item.href}
                    onClick={() => router.push(item.href)}
                    className={clsx(
                      'w-full flex items-center gap-3 px-3.5 py-2.5 rounded-full text-xs font-semibold transition-all duration-200 group text-left',
                      isActive
                        ? 'bg-primary/15 text-primary shadow-sm font-bold'
                        : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover',
                      collapsed && 'justify-center px-0'
                    )}
                    title={collapsed ? item.label : undefined}
                  >
                    <Icon
                      className={clsx(
                        'w-4 h-4 shrink-0 transition-colors',
                        isActive ? 'text-primary' : 'text-text-muted group-hover:text-text-primary'
                      )}
                    />
                    {!collapsed && <span>{item.label}</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* User Footer Profile */}
      <div className="p-3 border-t border-border bg-surface-secondary/40 shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5 overflow-hidden">
            {user?.avatar ? (
              <img
                src={`https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png`}
                alt=""
                className="w-8 h-8 rounded-full object-cover shrink-0 ring-1 ring-border"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-xs shrink-0 ring-1 ring-border">
                {user?.username?.charAt(0) || 'U'}
              </div>
            )}
            {!collapsed && (
              <div className="truncate">
                <div className="text-xs font-bold text-text-primary truncate">
                  {user?.global_name || user?.username || 'Administrator'}
                </div>
                <div className="text-[10px] text-text-muted truncate">
                  {user?.isDemo ? 'Demo Mode' : 'Superadmin'}
                </div>
              </div>
            )}
          </div>
          {!collapsed && (
            <button
              onClick={logout}
              className="p-2 text-text-muted hover:text-danger hover:bg-danger/10 rounded-full transition-colors"
              title="Logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
