import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [recyclerProfile, setRecyclerProfile] = useState(null);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [loading, setLoading] = useState(true);

  const loadUser = useCallback(async () => {
    const token = sessionStorage.getItem('ecocycle_token');
    if (!token) {
      setUser(null);
      setRecyclerProfile(null);
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
      setRecyclerProfile(data.recyclerProfile || null);
      setUnreadNotifications(data.unreadNotifications || 0);
    } catch {
      sessionStorage.removeItem('ecocycle_token');
      setUser(null);
      setRecyclerProfile(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    sessionStorage.setItem('ecocycle_token', data.token);
    setUser(data.user);
    setRecyclerProfile(data.recyclerProfile || null);
    return data;
  };

  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    sessionStorage.setItem('ecocycle_token', data.token);
    setUser(data.user);
    setRecyclerProfile(data.recyclerProfile || null);
    return data;
  };

  const logout = () => {
    localStorage.removeItem('ecocycle_token');
    sessionStorage.removeItem('ecocycle_token');
    setUser(null);
    setRecyclerProfile(null);
    setUnreadNotifications(0);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        recyclerProfile,
        unreadNotifications,
        setUnreadNotifications,
        loading,
        login,
        register,
        logout,
        refreshUser: loadUser,
        setUser,
        setRecyclerProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
