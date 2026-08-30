import React, { useState } from 'react';
import { useRouter } from 'next/router';
import { Sidebar } from './Sidebar';
import { Navbar } from './Navbar';
import { CommandMenu } from '../ui/CommandMenu';
import { useAuth } from '../../context/AuthContext';

export function DashboardLayout({ children }) {
  const router = useRouter();
  const { guildId } = router.query;
  const { loading, user } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [commandMenuOpen, setCommandMenuOpen] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-3 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-text-muted">Loading TicketFlow Dashboard...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    if (typeof window !== 'undefined') {
      router.push('/login');
    }
    return null;
  }

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Sidebar */}
      <Sidebar
        guildId={guildId}
        collapsed={collapsed}
        setCollapsed={setCollapsed}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Navbar
          guildId={guildId}
          onOpenCommandMenu={() => setCommandMenuOpen(true)}
          onToggleSidebar={() => setCollapsed(!collapsed)}
        />

        <main className="flex-1 overflow-y-auto p-6 md:p-8 bg-background">
          <div className="max-w-7xl mx-auto space-y-6">
            {children}
          </div>
        </main>
      </div>

      {/* Global Command Menu */}
      <CommandMenu
        isOpen={commandMenuOpen}
        onClose={setCommandMenuOpen}
        guildId={guildId}
      />
    </div>
  );
}
