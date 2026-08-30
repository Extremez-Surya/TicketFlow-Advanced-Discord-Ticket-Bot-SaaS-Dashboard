import React, { useState, useEffect } from 'react';
import { Search, Bell, Menu, Sparkles, CheckCheck, Trash2 } from 'lucide-react';
import clsx from 'clsx';
import { useAuth } from '../../context/AuthContext';
import { ThemeToggle } from '../ui/ThemeToggle';
import { getSocket } from '../../lib/socket';

export function Navbar({ guildId, onOpenCommandMenu, onToggleSidebar }) {
  const { user } = useAuth();
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState([
    {
      id: '1',
      title: 'TicketFlow Intelligence Active',
      desc: 'Real-time WebSocket connection synchronized.',
      time: 'Just now',
      unread: true,
      type: 'info',
    },
  ]);
  const [isLive, setIsLive] = useState(true);

  useEffect(() => {
    const socket = getSocket(guildId);
    if (!socket) return;

    socket.on('connect', () => setIsLive(true));
    socket.on('disconnect', () => setIsLive(false));

    socket.on('ticket.created', (data) => {
      setNotifications((prev) => [
        {
          id: Date.now().toString(),
          title: '🎫 New Ticket Opened',
          desc: `Ticket #${data.ticketId} created.`,
          time: 'Just now',
          unread: true,
          type: 'ticket',
        },
        ...prev,
      ]);
    });

    socket.on('ticket.claimed', (data) => {
      setNotifications((prev) => [
        {
          id: Date.now().toString(),
          title: '🙋 Ticket Claimed',
          desc: `${data.staffName} claimed ${data.ticketId}`,
          time: 'Just now',
          unread: true,
          type: 'claim',
        },
        ...prev,
      ]);
    });

    socket.on('ticket.closed', (data) => {
      setNotifications((prev) => [
        {
          id: Date.now().toString(),
          title: '🔒 Ticket Resolved',
          desc: `Ticket ${data.ticketId} closed (${data.reason})`,
          time: 'Just now',
          unread: true,
          type: 'close',
        },
        ...prev,
      ]);
    });

    return () => {
      socket.off('connect');
      socket.off('disconnect');
      socket.off('ticket.created');
      socket.off('ticket.claimed');
      socket.off('ticket.closed');
    };
  }, [guildId]);

  const unreadCount = notifications.filter((n) => n.unread).length;

  const markAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  };

  const clearAll = () => {
    setNotifications([]);
  };

  return (
    <header className="h-16 bg-surface/85 backdrop-blur-md border-b border-border flex items-center justify-between px-6 shrink-0 z-20 transition-colors duration-200">
      {/* Left: Mobile toggle + Google-style Search Box */}
      <div className="flex items-center gap-4 flex-1 max-w-lg">
        <button
          onClick={onToggleSidebar}
          className="p-2 rounded-full text-text-secondary hover:text-text-primary hover:bg-surface-hover md:hidden transition-colors"
          aria-label="Toggle navigation"
        >
          <Menu className="w-5 h-5" />
        </button>

        <button
          onClick={onOpenCommandMenu}
          className="w-full flex items-center justify-between px-4 py-2 bg-surface-secondary/80 hover:bg-surface-secondary border border-border/80 hover:border-primary/40 rounded-full text-xs text-text-muted transition-all duration-200 shadow-sm group"
        >
          <div className="flex items-center gap-2.5">
            <Search className="w-4 h-4 text-google-blue group-hover:scale-110 transition-transform" />
            <span className="font-medium text-text-secondary">Search tickets, team, panels, settings...</span>
          </div>
          <kbd className="hidden sm:inline-flex items-center gap-0.5 px-2 py-0.5 text-[10px] font-mono font-bold text-text-muted bg-surface rounded-full border border-border shadow-inner">
            Ctrl K
          </kbd>
        </button>
      </div>

      {/* Right Items */}
      <div className="flex items-center gap-3">
        {/* Live Indicator Pill */}
        <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 bg-surface-secondary rounded-full border border-border text-[11px] font-semibold text-text-secondary shadow-sm">
          <span
            className={clsx(
              'w-2 h-2 rounded-full animate-pulse',
              isLive ? 'bg-google-green' : 'bg-google-red'
            )}
          />
          <span>{isLive ? 'Live Synchronized' : 'Reconnecting...'}</span>
        </div>

        {/* Theme Toggle (Sun / Moon) */}
        <ThemeToggle />

        {/* Notification Center */}
        <div className="relative">
          <button
            onClick={() => setNotificationsOpen(!notificationsOpen)}
            className="relative flex items-center justify-center w-9 h-9 rounded-full text-text-secondary hover:text-text-primary bg-surface-secondary hover:bg-surface-hover border border-border transition-all duration-200 shadow-sm active:scale-95"
            aria-label="Notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-google-red ring-2 ring-surface" />
            )}
          </button>

          {notificationsOpen && (
            <div className="absolute right-0 mt-2 w-80 bg-surface border border-border rounded-3xl shadow-google-modal z-50 overflow-hidden animate-in fade-in zoom-in-95">
              <div className="flex items-center justify-between p-4 border-b border-border bg-surface-secondary/40">
                <div className="flex items-center gap-2">
                  <h4 className="text-xs font-bold text-text-primary">Live Activity Alerts</h4>
                  {unreadCount > 0 && (
                    <span className="px-2 py-0.5 text-[10px] bg-primary/15 text-primary font-bold rounded-full">
                      {unreadCount}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={markAllRead}
                    title="Mark all as read"
                    className="p-1.5 text-text-muted hover:text-text-primary rounded-full transition-colors"
                  >
                    <CheckCheck className="w-4 h-4" />
                  </button>
                  <button
                    onClick={clearAll}
                    title="Clear all"
                    className="p-1.5 text-text-muted hover:text-danger rounded-full transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="max-h-72 overflow-y-auto divide-y divide-border/60">
                {notifications.length > 0 ? (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      className={clsx(
                        'p-3.5 text-left transition-colors',
                        n.unread ? 'bg-primary/5 hover:bg-primary/10' : 'hover:bg-surface-hover'
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-text-primary">{n.title}</span>
                        <span className="text-[10px] text-text-muted">{n.time}</span>
                      </div>
                      <p className="text-xs text-text-secondary mt-0.5">{n.desc}</p>
                    </div>
                  ))
                ) : (
                  <div className="p-8 text-center text-xs text-text-muted">
                    No new activity notifications
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
