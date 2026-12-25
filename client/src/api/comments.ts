import { apiRequest } from '../services/api';
import type {
  Comment,
  CommentDeleteResult,
  CommentInput,
} from '../types/models';

export const commentsAPI = {
  list: (projectId: number, signal?: AbortSignal) =>
    apiRequest<{ comments: Comment[] }>(`/projects/${projectId}/comments`, {
      auth: false,
      signal,
    }),

  create: (projectId: number, input: CommentInput) =>
    apiRequest<{ comment: Comment }>(`/projects/${projectId}/comments`, {
      method: 'POST',
      body: input,
    }),

  update: (projectId: number, commentId: number, content: string) =>
    apiRequest<{ comment: Comment }>(
      `/projects/${projectId}/comments/${commentId}`,
      {
        method: 'PATCH',
        body: { content },
      },
    ),

  remove: (projectId: number, commentId: number) =>
    apiRequest<CommentDeleteResult>(
      `/projects/${projectId}/comments/${commentId}`,
      { method: 'DELETE' },
    ),
};
