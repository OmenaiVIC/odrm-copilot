'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  clearDemoBearerToken,
  getCurrentUser,
  postDemoLogin,
  postLogin,
  postLogout,
  setDemoBearerToken,
} from '@/lib/api';
import type { AuthUser } from '@/lib/types';

type AuthStatus = 'loading' | 'authenticated' | 'anonymous';

interface AuthContextType {
  status: AuthStatus;
  user: AuthUser | null;
  login: (email: string, password: string) => Promise<void>;
  demoLogin: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [user, setUser] = useState<AuthUser | null>(null);
  const queryClient = useQueryClient();

  // Bootstrapping auth on mount
  useEffect(() => {
    const isDemo =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('demo') === 'true';

    const bootstrap = async () => {
      try {
        if (isDemo) {
          const demo = await postDemoLogin();
          // In browsers that block the cross-site session cookie, this
          // in-memory bearer token authenticates the demo requests instead.
          setDemoBearerToken(demo.access_token);
        }
        // Resolve the user from the freshly issued session cookie so the
        // demo flow works without a pre-existing browser session (incognito).
        const currentUser = await getCurrentUser();
        setUser(currentUser);
        setStatus('authenticated');
        if (isDemo) {
          queryClient.clear();
        }
      } catch {
        setUser(null);
        setStatus('anonymous');
      }
    };

    void bootstrap();
  }, [queryClient]);

  // Listen for 401 events from the API client
  useEffect(() => {
    const handleUnauthorized = () => {
      clearDemoBearerToken();
      setUser(null);
      setStatus('anonymous');
      queryClient.clear();
    };
    window.addEventListener('odrm:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('odrm:unauthorized', handleUnauthorized);
  }, [queryClient]);

  const login = async (email: string, password: string) => {
    const res = await postLogin(email, password);
    setUser(res.user);
    setStatus('authenticated');
  };

  const demoLogin = async () => {
    const demo = await postDemoLogin();
    setDemoBearerToken(demo.access_token);
    const currentUser = await getCurrentUser();
    setUser(currentUser);
    setStatus('authenticated');
    queryClient.clear();
  };

  const logout = async () => {
    try {
      await postLogout();
    } finally {
      clearDemoBearerToken();
      setUser(null);
      setStatus('anonymous');
      queryClient.clear();
    }
  };

  return (
    <AuthContext.Provider value={{ status, user, login, demoLogin, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}