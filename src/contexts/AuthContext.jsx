import { createContext, useContext, useState, useEffect } from 'react';
import { authAPI } from '../utils/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Check if user is logged in on mount
  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const token = localStorage.getItem('authToken');
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      const response = await authAPI.getMe();
      setUser(response.user);
    } catch (error) {
      console.error('Auth check failed:', error);
      // Token might be invalid or expired, or could be a custom token
      // If it's a custom token (when FIREBASE_WEB_API_KEY is not set),
      // the /api/auth/me endpoint will fail
      // For now, clear the token and user
      localStorage.removeItem('authToken');
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  const login = async (token, userData) => {
    localStorage.setItem('authToken', token);
    // Set user data immediately for instant UI update
    setUser(userData);
    // Also verify with backend to ensure token is valid and get latest user data
    try {
      const response = await authAPI.getMe();
      setUser(response.user);
    } catch (error) {
      // If token verification fails, the userData we set should still work
      // But log the error for debugging
      console.warn('Token verification failed after login:', error);
      // Keep the userData we received from signup/login
    }
  };

  const logout = () => {
    localStorage.removeItem('authToken');
    setUser(null);
  };

  const value = {
    user,
    loading,
    login,
    logout,
    checkAuth,
    isAuthenticated: !!user,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
