import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';

export interface SocialLink {
  id: string;
  name: string;
  url: string;
}

export interface User {
  id: string;
  username: string;
  email: string;
  avatar: string;
  bio: string;
  socialLinks: SocialLink[];
}

interface AuthContextType {
  user: User | null;
  login: (username: string, password: string) => boolean;
  register: (email: string, username: string, password: string) => boolean;
  logout: () => void;
  updateUser: (updatedUser: Partial<User>) => void;
  updatePassword: (newPassword: string) => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
  }, []);

  const login = (username: string, password: string): boolean => {
    const users = JSON.parse(localStorage.getItem('users') || '[]');
    const foundUser = users.find(
      (u: any) => u.username === username && u.password === password
    );

    if (foundUser) {
      const currentUser: User = {
        id: foundUser.id,
        username: foundUser.username,
        email: foundUser.email,
        avatar: `https://ui-avatars.com/api/?name=${foundUser.username}&background=0d6efd&color=fff`,
        bio: foundUser.bio || '',
        socialLinks: foundUser.socialLinks || [],
      };
      
      setUser(currentUser);
      localStorage.setItem('currentUser', JSON.stringify(currentUser));
      return true;
    }

    return false;
  };

  const register = (email: string, username: string, password: string): boolean => {
    const users = JSON.parse(localStorage.getItem('users') || '[]');
    const exists = users.some((u: any) => u.username === username || u.email === email);
    
    if (exists) {
      return false;
    }

    const newUser = {
      id: Date.now().toString(),
      username,
      email,
      password,
      bio: '',
      socialLinks: [],
      createdAt: new Date().toISOString(),
    };

    users.push(newUser);
    localStorage.setItem('users', JSON.stringify(users));

    const currentUser: User = {
      id: newUser.id,
      username: newUser.username,
      email: newUser.email,
      avatar: `https://ui-avatars.com/api/?name=${newUser.username}&background=0d6efd&color=fff`,
      bio: '',
      socialLinks: [],
    };

    setUser(currentUser);
    localStorage.setItem('currentUser', JSON.stringify(currentUser));
    
    return true;
  };

  const updateUser = (updatedUser: Partial<User>) => {
    if (!user) return;

    const updated = { ...user, ...updatedUser };
    setUser(updated);
    localStorage.setItem('currentUser', JSON.stringify(updated));

    const users = JSON.parse(localStorage.getItem('users') || '[]');
    const userIndex = users.findIndex((u: any) => u.id === user.id);
    if (userIndex !== -1) {
      users[userIndex] = { ...users[userIndex], ...updatedUser };
      localStorage.setItem('users', JSON.stringify(users));
    }
  };

  const updatePassword = (newPassword: string) => {
    if (!user) return;

    const users = JSON.parse(localStorage.getItem('users') || '[]');
    const userIndex = users.findIndex((u: any) => u.id === user.id);
    if (userIndex !== -1) {
      users[userIndex].password = newPassword;
      localStorage.setItem('users', JSON.stringify(users));
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('currentUser');
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout, updateUser, updatePassword, isAuthenticated: !!user }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}