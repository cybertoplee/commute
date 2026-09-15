'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';

type Role = 'ADMIN' | 'LOGGED_OUT';

interface AuthContextType {
  role: Role;
  isUnlocked: boolean;
  login: (role: Role) => void;
  logout: () => void;
  unlock: () => void;
}

const AuthContext = createContext<AuthContextType>({
  role: 'LOGGED_OUT',
  isUnlocked: false,
  login: () => {},
  logout: () => {},
  unlock: () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [role, setRole] = useState<Role>('LOGGED_OUT');
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    const savedRole = localStorage.getItem('user_role') as Role;
    if (savedRole === 'ADMIN') {
      setRole(savedRole);
    }
    setIsInitialized(true);
  }, []);

  const login = (newRole: Role) => {
    setRole(newRole);
    localStorage.setItem('user_role', newRole);
  };

  const logout = () => {
    setRole('LOGGED_OUT');
    setIsUnlocked(false);
    localStorage.removeItem('user_role');
  };

  const unlock = () => {
    setIsUnlocked(true);
  };

  if (!isInitialized) return null;

  return (
    <AuthContext.Provider value={{ role, isUnlocked, login, logout, unlock }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
