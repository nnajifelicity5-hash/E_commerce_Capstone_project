import { useEffect, useState } from 'react';
import { api, getAuthToken, setAuthToken } from '../api/client';
import { AuthContext } from './contexts';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(getAuthToken()));

  useEffect(() => {
    const token = getAuthToken();
    if (!token) {
      return undefined;
    }

    let active = true;
    api.get('/auth/me')
      .then((res) => {
        if (active) setUser(res.user);
      })
      .catch(() => {
        setAuthToken(null);
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const login = async (credentials) => {
    const res = await api.post('/auth/login', credentials, { auth: false });
    setAuthToken(res.token);
    setUser(res.user);
    return res.user;
  };

  const register = async (formData) => {
    const res = await api.post('/auth/register', formData, { auth: false });
    setAuthToken(res.token);
    setUser(res.user);
    return res.user;
  };

  const updateProfile = async (updates) => {
    const res = await api.patch('/auth/me', updates);
    setUser(res.user);
    return res.user;
  };

  const logout = () => {
    setAuthToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        isAdmin: user?.role === 'admin',
        login,
        register,
        updateProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
