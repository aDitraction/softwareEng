/**
 * Authentication Context
 *
 * Provides authentication state and actions to the entire app using React Context.
 * Any component can access the current user, login, register, or logout
 * by using the `useAuth()` hook.
 *
 * State is persisted in localStorage so users stay logged in across page refreshes.
 */

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { User, LoginCredentials, RegisterCredentials } from '../types';
import { loginUser, registerUser } from '../services/api';

// ── Context Type ──
interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (credentials: LoginCredentials) => Promise<void>;
  register: (credentials: RegisterCredentials) => Promise<void>;
  logout: () => void;
}

// ── Create Context ──
const AuthContext = createContext<AuthContextType | undefined>(undefined);

// ── Provider Component ──
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // On mount, check localStorage for existing auth data
  useEffect(() => {
    const storedToken = localStorage.getItem('token');
    const storedUser = localStorage.getItem('user');

    if (storedToken && storedUser) {
      try {
        setToken(storedToken);
        setUser(JSON.parse(storedUser));
      } catch {
        // If stored data is corrupted, clear it
        localStorage.removeItem('token');
        localStorage.removeItem('user');
      }
    }

    setIsLoading(false);
  }, []);

  /**
   * Save auth data to state and localStorage.
   */
  const saveAuth = useCallback((newToken: string, newUser: User) => {
    setToken(newToken);
    setUser(newUser);
    localStorage.setItem('token', newToken);
    localStorage.setItem('user', JSON.stringify(newUser));
  }, []);

  /**
   * Log in with email and password.
   * Throws an error if login fails (e.g., wrong credentials).
   */
  const login = useCallback(async (credentials: LoginCredentials) => {
    const response = await loginUser(credentials);
    saveAuth(response.token, response.user);
  }, [saveAuth]);

  /**
   * Register a new account.
   * Automatically logs in after successful registration.
   */
  const register = useCallback(async (credentials: RegisterCredentials) => {
    const response = await registerUser(credentials);
    saveAuth(response.token, response.user);
  }, [saveAuth]);

  /**
   * Log out the current user.
   * Clears all auth state and localStorage.
   */
  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  }, []);

  const value: AuthContextType = {
    user,
    token,
    isAuthenticated: !!token && !!user,
    isLoading,
    login,
    register,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

/**
 * Hook to access authentication state and actions.
 * Must be used inside an <AuthProvider>.
 *
 * Usage:
 *   const { user, login, logout } = useAuth();
 */
export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
