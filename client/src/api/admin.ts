import { apiRequest } from '../services/api';
import type { User, UserRole } from '../types/models';

export interface AdminUser extends User {
  role: UserRole;
  is_banned: boolean;
  created_at: string;
  projects_count: number;
  comments_count: number;
}

export interface AdminUsersResponse {
  users: AdminUser[];
  total: number;
  page: number;
  limit: number;
}

export const adminAPI = {
  listUsers: (params: { search?: string; page?: number; limit?: number } = {}) => {
    const query = new URLSearchParams();
    if (params.search) query.set('search', params.search);
    if (params.page) query.set('page', String(params.page));
    if (params.limit) query.set('limit', String(params.limit));

    const suffix = query.toString();
    return apiRequest<AdminUsersResponse>(`/admin/users${suffix ? `?${suffix}` : ''}`);
  },

  setBan: (id: number, banned: boolean) =>
    apiRequest<{ user: AdminUser }>(`/admin/users/${id}/ban`, {
      method: 'PATCH',
      body: { banned },
    }),
};
