import { apiRequest } from '../services/api';
import type {
  Devlog,
  DevlogDeleteResult,
  DevlogInput,
  DevlogStatus,
} from '../types/models';

export const devlogsAPI = {
  list: (projectId: number, signal?: AbortSignal) =>
    apiRequest<{ devlogs: Devlog[] }>(`/projects/${projectId}/devlogs`, {
      signal,
    }),

  create: (projectId: number, input: DevlogInput) =>
    apiRequest<{ devlog: Devlog }>(`/projects/${projectId}/devlogs`, {
      method: 'POST',
      body: input,
    }),

  update: (projectId: number, devlogId: number, input: Partial<DevlogInput>) =>
    apiRequest<{ devlog: Devlog }>(
      `/projects/${projectId}/devlogs/${devlogId}`,
      {
        method: 'PATCH',
        body: input,
      },
    ),

  setStatus: (projectId: number, devlogId: number, status: DevlogStatus) =>
    apiRequest<{ devlog: Devlog }>(
      `/projects/${projectId}/devlogs/${devlogId}/status`,
      {
        method: 'PATCH',
        body: { status },
      },
    ),

  setPinned: (projectId: number, devlogId: number, isPinned: boolean) =>
    apiRequest<{ devlog: Devlog }>(
      `/projects/${projectId}/devlogs/${devlogId}/pin`,
      {
        method: 'PATCH',
        body: { is_pinned: isPinned },
      },
    ),

  remove: (projectId: number, devlogId: number) =>
    apiRequest<DevlogDeleteResult>(
      `/projects/${projectId}/devlogs/${devlogId}`,
      { method: 'DELETE' },
    ),

  uploadImages: (files: File[]) => {
    const formData = new FormData();
    files.forEach((file) => formData.append('images', file));

    return apiRequest<{ images: { url: string }[] }>('/uploads/images', {
      method: 'POST',
      body: formData,
    });
  },
};
