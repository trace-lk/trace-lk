import React, { createContext, useContext, useState, useEffect } from 'react';
import { authService } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    if (!localStorage.getItem('trace_user')) {
      setLoading(false);
      return;
    }
    authService.getMe().then(res => {
      if (active && res.success) setUser(res.user);
    }).catch(() => {
      if (active) setUser(null);
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const login = async (email, password, mfaCode) => {
    const res = await authService.login({ email, password, mfaCode });
    if (res.success && res.user) {
      setUser(res.user);
      localStorage.setItem('trace_user', JSON.stringify({ role: res.user.role }));
    }
    return res;
  };

  const register = async (userData) => {
    const res = await authService.register(userData);
    if (res.success && res.user) {
      setUser(res.user);
      localStorage.setItem('trace_user', JSON.stringify({ role: res.user.role }));
    }
    return res;
  };

  const logout = async () => {
    const result = await authService.logout().catch(() => null);
    if (!result?.success) return false;
    setUser(null);
    localStorage.removeItem('trace_user');
    return true;
  };

  const refreshUser = async () => {
    try {
      const res = await authService.getMe();
      if (res.success && res.user) {
        setUser(res.user);
        localStorage.setItem('trace_user', JSON.stringify({ role: res.user.role }));
      }
    } catch (err) {
      console.warn('Error refreshing user:', err.message);
    }
  };

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState('login'); // 'login' | 'register'

  const openLoginModal = () => {
    setAuthModalMode('login');
    setAuthModalOpen(true);
  };

  const openRegisterModal = () => {
    setAuthModalMode('register');
    setAuthModalOpen(true);
  };

  const openForgotModal = () => {
    setAuthModalMode('forgot');
    setAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setAuthModalOpen(false);
  };

  const value = {
    user,
    loading,
    isAuthenticated: Boolean(user),
    isAdmin: user?.role === 'admin',
    login,
    register,
    logout,
    refreshUser,
    authModalOpen,
    authModalMode,
    setAuthModalMode,
    openLoginModal,
    openRegisterModal,
    openForgotModal,
    closeAuthModal,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// oxlint-disable-next-line react/only-export-components
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

