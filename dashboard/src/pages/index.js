import { useEffect } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '../context/AuthContext';

export default function IndexPage() {
  const router = useRouter();
  const { user, guilds, loading } = useAuth();

  useEffect(() => {
    if (!loading) {
      if (user) {
        if (guilds && guilds.length > 0) {
          router.replace(`/guild/${guilds[0].id}`);
        } else {
          router.replace('/guilds');
        }
      } else {
        router.replace('/login');
      }
    }
  }, [user, guilds, loading, router]);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  );
}
