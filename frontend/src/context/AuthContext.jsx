import React from 'react';
import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../api';
const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => { if (localStorage.getItem('irm_token')) api('/auth/me').then(d => setUser(d.user)).catch(() => localStorage.removeItem('irm_token')).finally(() => setLoading(false)); else setLoading(false); }, []);
  const signIn = async (path, values) => { const data = await api(`/auth/${path}`, { method: 'POST', body: values }); localStorage.setItem('irm_token', data.token); setUser(data.user); };
  const signOut = () => { localStorage.removeItem('irm_token'); setUser(null); };
  return <AuthContext.Provider value={{ user, loading, signIn, signOut }}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
