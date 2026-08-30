import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { Sparkles, AlertCircle, RefreshCw } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/ui/Button';
import api from '../../lib/api';

export default function OAuthCallbackPage() {
  const router = useRouter();
  const { code, error: oauthError } = router.query;
  const { loginWithToken } = useAuth();
  const [status, setStatus] = useState('Authenticating with Discord...');
  const [errorMessage, setErrorMessage] = useState(null);

  useEffect(() => {
    if (!router.isReady) return;

    if (oauthError) {
      setErrorMessage(`Discord authorization cancelled: ${oauthError}`);
      return;
    }

    if (!code) {
      setErrorMessage('No OAuth2 code received from Discord.');
      return;
    }

    async function handleExchange() {
      try {
        setStatus('Verifying credentials & fetching servers...');
        const res = await api.post('/auth/callback', { code });
        const { token, user } = res.data;

        if (token && user) {
          setStatus('Authentication successful! Loading dashboard...');
          await loginWithToken(token, user);
        } else {
          setErrorMessage('Invalid authentication payload returned.');
        }
      } catch (err) {
        console.error('OAuth exchange error:', err);
        setErrorMessage(
          err.response?.data?.error || 'Failed to authenticate with Discord. Please try again.'
        );
      }
    }

    handleExchange();
  }, [router.isReady, code, oauthError]);

  return (
    <div className="min-h-screen bg-background text-text-primary flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-surface border border-border rounded-3xl p-8 shadow-google-modal text-center space-y-5">
        {errorMessage ? (
          <>
            <div className="w-14 h-14 rounded-2xl bg-danger/10 text-danger flex items-center justify-center mx-auto border border-danger/20">
              <AlertCircle className="w-7 h-7" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-text-primary">Authentication Failed</h2>
              <p className="text-xs text-danger mt-1 font-medium">{errorMessage}</p>
            </div>
            <div className="pt-3">
              <Button onClick={() => router.push('/login')} variant="secondary" size="sm">
                Back to Login
              </Button>
            </div>
          </>
        ) : (
          <>
            <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto border border-primary/20 animate-pulse">
              <RefreshCw className="w-7 h-7 animate-spin" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-text-primary">Connecting to Discord...</h2>
              <p className="text-xs text-text-secondary mt-1">{status}</p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
