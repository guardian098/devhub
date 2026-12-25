import { apiRequest } from '../services/api';
import type { User } from '../types/models';

interface AuthResponse {
  message: string;
  user: User;
  token: string;
}

export const authAPI = {
  register: (username: string, email: string, password: string, language: 'ru' | 'en') =>
    apiRequest<AuthResponse>('/auth/register', {
      method: 'POST',
      body: { username, email, password, language },
      auth: false,
    }),

  login: (username: string, password: string) =>
    apiRequest<AuthResponse>('/auth/login', {
      method: 'POST',
      body: { username, password },
      auth: false,
    }),

  getMe: () => apiRequest<{ user: User }>('/auth/me'),
};
