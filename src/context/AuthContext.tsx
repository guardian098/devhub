import { createContext, useContext, useState, useEffect } from 'react';
import type { ReactNode } from 'react';

interface User {
  id: string;
  username: string;
  email: string;
  avatar: string;
}

interface AuthContextType {
  user: User | null;
  login: (username: string, password: string) => boolean;
  register: (email: string, username: string, password: string) => boolean;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);

  // При загрузке проверяем, есть ли сохранённый пользователь
  useEffect(() => {
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
  }, []);

  const login = (username: string, password: string): boolean => {
    // Получаем всех пользователей из localStorage
    const users = JSON.parse(localStorage.getItem('users') || '[]');
    
    // Ищем пользователя
    const foundUser = users.find(
      (u: any) => u.username === username && u.password === password
    );

    if (foundUser) {
      const currentUser: User = {
        id: foundUser.id,
        username: foundUser.username,
        email: foundUser.email,
        avatar: `https://ui-avatars.com/api/?name=${foundUser.username}&background=0d6efd&color=fff`,
      };
      
      setUser(currentUser);
      localStorage.setItem('currentUser', JSON.stringify(currentUser));
      return true;
    }

    return false;
  };

  const register = (email: string, username: string, password: string): boolean => {
    const users = JSON.parse(localStorage.getItem('users') || '[]');
    
    // Проверяем, существует ли уже такой пользователь
    const exists = users.some((u: any) => u.username === username || u.email === email);
    
    if (exists) {
      return false;
    }

    // Создаём нового пользователя
    const newUser = {
      id: Date.now().toString(),
      username,
      email,
      password,
      createdAt: new Date().toISOString(),
    };

    users.push(newUser);
    localStorage.setItem('users', JSON.stringify(users));

    // Автоматически логиним
    const currentUser: User = {
      id: newUser.id,
      username: newUser.username,
      email: newUser.email,
      avatar: `https://ui-avatars.com/api/?name=${newUser.username}&background=0d6efd&color=fff`,
    };

    setUser(currentUser);
    localStorage.setItem('currentUser', JSON.stringify(currentUser));
    
    return true;
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('currentUser');
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout, isAuthenticated: !!user }}>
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