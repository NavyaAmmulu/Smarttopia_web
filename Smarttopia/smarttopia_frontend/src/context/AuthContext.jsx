import { createContext, useContext, useState } from 'react';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('smarttopia-user');
    return saved ? JSON.parse(saved) : null;
  });

  const login = (userData) => {
    const u = { name: userData.name || userData.email.split('@')[0], email: userData.email };
    setUser(u);
    localStorage.setItem('smarttopia-user', JSON.stringify(u));
  };

  const register = (userData) => {
    const u = { name: userData.name, email: userData.email };
    setUser(u);
    localStorage.setItem('smarttopia-user', JSON.stringify(u));
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('smarttopia-user');
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout, isAuthenticated: !!user }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
