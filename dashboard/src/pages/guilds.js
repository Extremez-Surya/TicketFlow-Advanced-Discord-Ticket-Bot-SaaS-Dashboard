import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { Server, Search, ArrowRight, ShieldCheck, Plus, Sparkles, LogOut } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Skeleton } from '../components/ui/Skeleton';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { useAuth } from '../context/AuthContext';
import api from '../lib/api';

export default function GuildsPage() {
  const router = useRouter();
  const { user, guilds, fetchGuilds, logout } = useAuth();
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    async function load() {
      await fetchGuilds();
      setLoading(false);
    }
    load();
  }, []);

  const filteredGuilds = guilds.filter((g) =>
    g.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-background text-text-primary p-6 md:p-12 transition-colors duration-200">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header Bar */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-primary to-primary-light flex items-center justify-center text-white shadow-google-md font-black text-lg">
              TF
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-text-primary">Select Discord Server</h1>
              <p className="text-xs text-text-secondary">Choose a community to manage ticket settings and panels</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <ThemeToggle />

            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-surface border border-border shadow-sm">
              {user?.avatar ? (
                <img
                  src={`https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png`}
                  alt=""
                  className="w-5 h-5 rounded-full"
                />
              ) : (
                <div className="w-5 h-5 rounded-full bg-primary/20 text-primary flex items-center justify-center text-[10px] font-bold">
                  {user?.username?.charAt(0)}
                </div>
              )}
              <span className="text-xs font-semibold text-text-primary">{user?.username}</span>
            </div>

            <button
              onClick={logout}
              className="p-2 text-text-muted hover:text-danger hover:bg-surface rounded-full border border-border shadow-sm transition-colors"
              title="Logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Search Bar */}
        <div className="relative">
          <Search className="absolute inset-y-0 left-0 pl-4 my-auto w-4 h-4 text-text-muted pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search your Discord servers..."
            className="w-full bg-surface border border-border rounded-full pl-11 pr-5 py-3 text-xs text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all shadow-sm"
          />
        </div>

        {/* Guilds Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-28 w-full rounded-3xl" />
            ))}
          </div>
        ) : filteredGuilds.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredGuilds.map((guild) => (
              <Card
                key={guild.id}
                hover
                onClick={() => router.push(`/guild/${guild.id}`)}
                className="p-5 flex items-center justify-between group rounded-3xl"
              >
                <div className="flex items-center gap-4 min-w-0">
                  {guild.icon ? (
                    <img
                      src={guild.icon}
                      alt=""
                      className="w-12 h-12 rounded-2xl object-cover shrink-0 border border-border shadow-sm"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-2xl bg-primary/15 text-primary flex items-center justify-center font-bold text-lg shrink-0 border border-primary/25">
                      {guild.name.charAt(0)}
                    </div>
                  )}

                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-text-primary truncate group-hover:text-primary transition-colors">
                      {guild.name}
                    </h3>
                    <div className="flex items-center gap-2 mt-1 text-[11px] text-text-muted font-medium">
                      <span>{guild.memberCount || 1} Members</span>
                      <span>•</span>
                      <span className="text-google-green font-semibold">Bot Online</span>
                    </div>
                  </div>
                </div>

                <Button
                  size="sm"
                  variant="tonal"
                  className="shrink-0 group-hover:bg-primary group-hover:text-white transition-all"
                >
                  <span>Manage</span>
                  <ArrowRight className="w-3.5 h-3.5 ml-1" />
                </Button>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-16 bg-surface border border-border rounded-3xl p-8 space-y-4 shadow-sm">
            <Server className="w-10 h-10 text-text-muted mx-auto" />
            <div>
              <h3 className="text-base font-bold text-text-primary">No servers found</h3>
              <p className="text-xs text-text-secondary mt-1">
                Make sure the bot has been invited to your Discord server.
              </p>
            </div>
            <Button
              onClick={() =>
                window.open(
                  'https://discord.com/oauth2/authorize?client_id=1526109358474264686&permissions=8&scope=bot%20applications.commands',
                  '_blank'
                )
              }
              variant="primary"
              size="sm"
            >
              <Plus className="w-4 h-4 mr-1.5" />
              Invite Bot to Server
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
