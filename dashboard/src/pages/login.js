import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { Shield, Lock, AlertCircle, ExternalLink, ArrowRight } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { useAuth } from '../context/AuthContext';
import api from '../lib/api';

export default function LoginPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [oauthUrl, setOauthUrl] = useState(null);
  const [configured, setConfigured] = useState(true);
  const [configMessage, setConfigMessage] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      router.replace('/guilds');
    }
  }, [user, router]);

  useEffect(() => {
    async function getLoginUrl() {
      try {
        const res = await api.get('/auth/url');
        if (res.data.url) {
          setOauthUrl(res.data.url);
          setConfigured(true);
        } else {
          setConfigured(false);
          setConfigMessage(res.data.message || 'Discord OAuth2 credentials not set in .env');
        }
      } catch (err) {
        console.error('Failed to get OAuth URL:', err);
        setConfigured(false);
        setConfigMessage('Cannot connect to backend API server.');
      } finally {
        setLoading(false);
      }
    }
    getLoginUrl();
  }, []);

  const handleDiscordLogin = () => {
    if (oauthUrl) {
      window.location.href = oauthUrl;
    }
  };

  return (
    <div className="min-h-screen bg-background text-text-primary flex flex-col justify-between relative overflow-hidden transition-colors duration-200">
      {/* Ambient Glow */}
      <div className="absolute -top-40 -left-40 w-[500px] h-[500px] bg-primary/10 rounded-full blur-3xl pointer-events-none animate-pulse-glow" />
      <div className="absolute top-1/2 -right-40 w-[500px] h-[500px] bg-google-yellow/10 rounded-full blur-3xl pointer-events-none animate-pulse-glow" />

      {/* Header */}
      <header className="px-8 py-6 flex items-center justify-between z-10 max-w-6xl mx-auto w-full">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-primary to-primary-light flex items-center justify-center text-white shadow-google-md font-black text-base">
            TF
          </div>
          <span className="font-bold text-lg text-text-primary tracking-tight">TicketFlow</span>
        </div>
        <div className="flex items-center gap-3">
          <ThemeToggle />
        </div>
      </header>

      {/* Main Login Card */}
      <main className="flex-1 flex items-center justify-center p-6 z-10">
        <div className="w-full max-w-md bg-surface border border-border rounded-3xl p-8 sm:p-10 shadow-google-modal relative animate-in fade-in zoom-in-95 duration-200">
          <div className="text-center space-y-3 mb-8">
            <div className="w-16 h-16 rounded-3xl bg-primary/10 border border-primary/20 text-primary mx-auto flex items-center justify-center text-3xl shadow-inner animate-float">
              🎫
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-text-primary">Sign in to TicketFlow</h1>
              <p className="text-xs text-text-secondary mt-1">
                Real-time Support & Ticket Management Console
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {configured ? (
              <Button
                onClick={handleDiscordLogin}
                variant="discord"
                size="lg"
                className="w-full py-3 font-bold text-sm"
                loading={loading}
              >
                <svg className="w-5 h-5 mr-2 fill-current" viewBox="0 0 24 24">
                  <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515a.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0a12.64 12.64 0 0 0-.617-1.25a.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057a19.9 19.9 0 0 0 5.993 3.03a.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892a.077.077 0 0 1-.008-.128c.126-.093.252-.19.372-.287a.075.075 0 0 1 .077-.01c3.929 1.793 8.18 1.793 12.061 0a.075.075 0 0 1 .078.009c.12.098.246.195.373.288a.077.077 0 0 1-.006.127a12.299 12.299 0 0 1-1.873.893a.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028a19.839 19.839 0 0 0 6.002-3.03a.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419c0-1.333.956-2.419 2.157-2.419c1.21 0 2.176 1.096 2.157 2.42c0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419c0-1.333.955-2.419 2.157-2.419c1.21 0 2.176 1.096 2.157 2.42c0 1.333-.946 2.418-2.157 2.418z"/>
                </svg>
                Continue with Discord
              </Button>
            ) : (
              <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/25 text-left space-y-2">
                <div className="flex items-center gap-2 text-amber-500 font-bold text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>Discord OAuth2 Configuration Needed</span>
                </div>
                <p className="text-[11px] text-text-secondary leading-relaxed">
                  Please add your <code className="bg-surface px-1.5 py-0.5 rounded text-text-primary font-mono">DISCORD_CLIENT_SECRET</code> to your <code className="bg-surface px-1.5 py-0.5 rounded text-text-primary font-mono">.env</code> file to enable live Discord login.
                </p>
              </div>
            )}
          </div>

          <div className="mt-8 pt-6 border-t border-border flex items-center justify-center gap-2 text-text-muted text-[11px]">
            <Shield className="w-3.5 h-3.5 text-google-blue" />
            <span>Secure Discord OAuth2 Session</span>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="py-6 text-center text-xs text-text-muted z-10">
        &copy; 2026 TicketFlow Enterprise. Real-time Live Connection.
      </footer>
    </div>
  );
}
