import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { authAPI } from '../api/auth';
import { profileAPI, type ProfileUpdate } from '../api/profile';
import i18n, { normalizeLanguage } from '../i18n';
import {
  setUnauthorizedHandler,
  tokenStorage,
} from '../services/api';
import type { SocialLink, User } from '../types/models';

export type { SocialLink, User };

interface AuthContextType {
  user: User | null;
  setUser: (user: User | null) => void;
  login: (username: string, password: string) => Promise<boolean>;
  register: (username: string, email: string, password: string) => Promise<boolean>;
  logout: () => void;
  updateUser: (updatedUser: ProfileUpdate) => Promise<void>;
  updatePassword: (newPassword: string) => Promise<void>;
  isAuthenticated: boolean;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setUnauthorizedHandler(() => setUser(null));
    return () => setUnauthorizedHandler(null);
  }, []);

  useEffect(() => {
    const checkAuth = async () => {
      const token = tokenStorage.get();
      if (!token) {
        setIsLoading(false);
        return;
      }

      try {
        const data = await authAPI.getMe();
        setUser(data.user);
      } catch {
        tokenStorage.clear();
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    };

    checkAuth();
  }, []);

  useEffect(() => {
    if (!user?.language) return;
    const language = normalizeLanguage(user.language);
    if (i18n.language !== language) {
      i18n.changeLanguage(language);
    }
  }, [user?.language]);

  const login = useCallback(async (username: string, password: string) => {
    const data = await authAPI.login(username, password);
    if (!data.token || !data.user) return false;

    tokenStorage.set(data.token);
    setUser(data.user);
    return true;
  }, []);

  const register = useCallback(
    async (username: string, email: string, password: string) => {
      const data = await authAPI.register(
        username,
        email,
        password,
        normalizeLanguage(i18n.language),
      );
      if (!data.token || !data.user) return false;

      tokenStorage.set(data.token);
      setUser(data.user);
      return true;
    },
    [],
  );

  const logout = useCallback(() => {
    tokenStorage.clear();
    setUser(null);
  }, []);

  const updateUser = useCallback(async (updatedUser: ProfileUpdate) => {
    const data = await profileAPI.updateMe(updatedUser);
    setUser(data.user);
  }, []);

  const updatePassword = useCallback(async (newPassword: string) => {
    await profileAPI.updatePassword(newPassword);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        login,
        register,
        logout,
        updateUser,
        updatePassword,
        isAuthenticated: !!user,
        isLoading,
      }}
    >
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
