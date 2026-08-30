/**
 * Auth Context — wraps auth state for the whole app
 */
import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { UserPublic } from '@entity/index';

interface AuthState {
  user: UserPublic | null;
  branchId: number;
  loading: boolean;
  login: (user: UserPublic) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthState>({
  user: null,
  branchId: 1,
  loading: true,
  login: async () => {},
  logout: async () => {},
});

const SESSION_KEY = '@cms_session';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserPublic | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    AsyncStorage.getItem(SESSION_KEY).then(raw => {
      if (raw) {
        try { setUser(JSON.parse(raw)); } catch { /* ignore */ }
      }
      setLoading(false);
    });
  }, []);

  const login = async (u: UserPublic) => {
    await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(u));
    setUser(u);
  };

  const logout = async () => {
    await AsyncStorage.removeItem(SESSION_KEY);
    setUser(null);
  };

  const branchId = user?.branchId ?? 1;

  return (
    <AuthContext.Provider value={{ user, branchId, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
