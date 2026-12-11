import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import axios from 'axios';
import { queryClient } from '../lib/queryClient';

const API_URL = (process.env.REACT_APP_API_URL || '').replace(/\/+$/, '');

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(() => localStorage.getItem('token'));

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    const fetchUser = async () => {
      if (token) {
        try {
          const response = await axios.get(`${API_URL}/api/auth/me`, {
            headers: { Authorization: `Bearer ${token}` },
            signal: controller.signal,
          });
          if (active) setUser(response.data.user);
        } catch (error) {
          if (!axios.isCancel(error) && active) {
            localStorage.removeItem('token');
            setToken(null);
            setUser(null);
            queryClient.clear();
          }
        }
      }
      if (active) setLoading(false);
    };

    fetchUser();
    return () => {
      active = false;
      controller.abort();
    };
  }, [token]);

  const login = useCallback(async (email, password) => {
    queryClient.clear();
    const response = await axios.post(`${API_URL}/api/auth/login`, {
      email,
      password,
    });
    localStorage.setItem('token', response.data.token);
    setToken(response.data.token);
    setUser(response.data.user);
    return response.data;
  }, []);

  const register = useCallback(async (name, email, password, username) => {
    queryClient.clear();
    const response = await axios.post(`${API_URL}/api/auth/register`, {
      name,
      email,
      password,
      ...(username ? { username } : {}),
    });
    localStorage.setItem('token', response.data.token);
    setToken(response.data.token);
    setUser(response.data.user);
    return response.data;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
    queryClient.clear();
  }, []);

  const updateUser = useCallback((userData) => {
    setUser((prev) => (prev ? { ...prev, ...userData } : userData));
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, register, logout, updateUser, token }),
    [user, loading, login, register, logout, updateUser, token]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => useContext(AuthContext);
