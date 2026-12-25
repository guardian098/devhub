import { apiRequest } from '../services/api';
import type {
  Project,
  ProjectInput,
  ProjectLikeState,
  ProjectListResponse,
  ProjectMeta,
  ProjectQuery,
  ProjectStatus,
} from '../types/models';

export const projectsAPI = {
  meta: () => apiRequest<ProjectMeta>('/projects/meta', { auth: false }),

  list: (query: ProjectQuery = {}, signal?: AbortSignal) => {
    const params = new URLSearchParams();

    if (query.search) params.set('search', query.search);
    if (query.category) params.set('category', String(query.category));
    if (query.genre) params.set('genre', String(query.genre));
    if (query.author) params.set('author', String(query.author));
    if (query.sort) params.set('sort', query.sort);
    if (query.page) params.set('page', String(query.page));
    if (query.limit) params.set('limit', String(query.limit));

    const suffix = params.toString();
    return apiRequest<ProjectListResponse>(`/projects${suffix ? `?${suffix}` : ''}`, {
      signal,
    });
  },

  get: (id: number, signal?: AbortSignal) =>
    apiRequest<{ project: Project }>(`/projects/${id}`, { signal }),

  mine: () => apiRequest<{ projects: Project[] }>('/projects/mine'),

  liked: (signal?: AbortSignal) =>
    apiRequest<{ projects: Project[] }>('/projects/liked', { signal }),

  like: (id: number) =>
    apiRequest<ProjectLikeState>(`/projects/${id}/like`, { method: 'POST' }),

  unlike: (id: number) =>
    apiRequest<ProjectLikeState>(`/projects/${id}/like`, { method: 'DELETE' }),

  create: (input: ProjectInput) =>
    apiRequest<{ project: Project }>('/projects', {
      method: 'POST',
      body: input,
    }),

  update: (id: number, input: Partial<ProjectInput>) =>
    apiRequest<{ project: Project }>(`/projects/${id}`, {
      method: 'PUT',
      body: input,
    }),

  setStatus: (id: number, status: ProjectStatus) =>
    apiRequest<{ project: Project }>(`/projects/${id}/status`, {
      method: 'PATCH',
      body: { status },
    }),

  remove: (id: number) =>
    apiRequest<{ message: string }>(`/projects/${id}`, { method: 'DELETE' }),

  uploadImages: (files: File[]) => {
    const formData = new FormData();
    files.forEach((file) => formData.append('images', file));

    return apiRequest<{ images: { url: string }[] }>('/uploads/images', {
      method: 'POST',
      body: formData,
    });
  },
};
