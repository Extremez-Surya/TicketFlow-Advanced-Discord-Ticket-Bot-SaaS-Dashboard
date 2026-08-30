import React, { createContext, useContext, useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import api from '../lib/api';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [guilds, setGuilds] = useState([]);
  const [currentGuild, setCurrentGuild] = useState(null);
  const router = useRouter();

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const token = localStorage.getItem('ticketflow_token');
    const storedUser = localStorage.getItem('ticketflow_user');

    if (!token) {
      setLoading(false);
      return;
    }

    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (e) {}
    }

    try {
      const res = await api.get('/auth/me');
      setUser(res.data);
      localStorage.setItem('ticketflow_user', JSON.stringify(res.data));
      await fetchGuilds();
    } catch (err) {
      logout();
    } finally {
      setLoading(false);
    }
  };

  const fetchGuilds = async () => {
    try {
      const res = await api.get('/guilds');
      setGuilds(res.data.guilds || []);
      return res.data.guilds;
    } catch (err) {
      console.error('Failed to fetch guilds:', err);
      return [];
    }
  };

  const loginWithDemo = async () => {
    setLoading(true);
    try {
      const res = await api.post('/auth/demo');
      localStorage.setItem('ticketflow_token', res.data.token);
      localStorage.setItem('ticketflow_user', JSON.stringify(res.data.user));
      setUser(res.data.user);
      const userGuilds = await fetchGuilds();
      if (userGuilds && userGuilds.length > 0) {
        router.push(`/guild/${userGuilds[0].id}`);
      } else {
        router.push('/guilds');
      }
    } catch (err) {
      console.error('Demo login error:', err);
    } finally {
      setLoading(false);
    }
  };

  const loginWithToken = async (token, userData) => {
    localStorage.setItem('ticketflow_token', token);
    localStorage.setItem('ticketflow_user', JSON.stringify(userData));
    setUser(userData);
    const userGuilds = await fetchGuilds();
    if (userGuilds && userGuilds.length > 0) {
      router.push(`/guild/${userGuilds[0].id}`);
    } else {
      router.push('/guilds');
    }
  };

  const logout = () => {
    localStorage.removeItem('ticketflow_token');
    localStorage.removeItem('ticketflow_user');
    setUser(null);
    setGuilds([]);
    setCurrentGuild(null);
    router.push('/login');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        guilds,
        currentGuild,
        setCurrentGuild,
        fetchGuilds,
        loginWithDemo,
        loginWithToken,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
