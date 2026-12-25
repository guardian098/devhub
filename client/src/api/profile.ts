import { apiRequest } from '../services/api';
import type { PublicProfile, SocialLink, User } from '../types/models';

export type ProfileUpdate = Partial<
  Pick<User, 'username' | 'email' | 'avatar_url' | 'bio' | 'language'>
>;

export const profileAPI = {
  getMe: () => apiRequest<{ user: User }>('/profile/me'),

  getById: (id: number) =>
    apiRequest<{ user: PublicProfile }>(`/profile/${id}`, { auth: false }),

  uploadAvatar: (file: File) => {
    const formData = new FormData();
    formData.append('images', file);

    return apiRequest<{ images: { url: string }[] }>('/uploads/images', {
      method: 'POST',
      body: formData,
    });
  },

  updateMe: (updates: ProfileUpdate) =>
    apiRequest<{ user: User }>('/profile/me', {
      method: 'PUT',
      body: updates,
    }),

  updatePassword: (password: string) =>
    apiRequest<{ message: string }>('/profile/password', {
      method: 'PUT',
      body: { password },
    }),

  addSocialLink: (data: { name: string; url: string }) =>
    apiRequest<{ link: SocialLink }>('/profile/social-links', {
      method: 'POST',
      body: data,
    }),

  deleteSocialLink: (id: number) =>
    apiRequest<{ message: string }>(`/profile/social-links/${id}`, {
      method: 'DELETE',
    }),
};
