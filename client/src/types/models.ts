export type UserRole = 'user' | 'admin';

export interface SocialLink {
  id: number;
  name: string;
  url: string;
}

/** Публичные данные чужого профиля — без email и служебных полей. */
export interface PublicProfile {
  id: number;
  username: string;
  avatar_url: string | null;
  bio: string | null;
  language: 'ru' | 'en';
  role: UserRole;
  created_at: string;
  socialLinks: SocialLink[];
}

export interface User {
  id: number;
  username: string;
  email: string;
  avatar_url?: string | null;
  bio?: string | null;
  language?: 'ru' | 'en';
  role?: UserRole;
  is_banned?: boolean;
  created_at?: string;
  socialLinks?: SocialLink[];
}

export type ProjectStatus = 'draft' | 'published';

export type ProjectSort = 'newest' | 'oldest' | 'popular' | 'views' | 'title';

export interface CategoryRef {
  id: number;
  name: string;
}

export interface ProjectScreenshot {
  id: number;
  url: string;
  order_index: number;
}

export interface ProjectAuthor {
  id: number;
  username: string;
  avatar_url: string | null;
}

export interface Project {
  id: number;
  author_id: number;
  title: string;
  short_desc: string | null;
  description: string | null;
  cover_url: string | null;
  video_url: string | null;
  download_url: string | null;
  website_url: string | null;
  status: ProjectStatus;
  likes_count: number;
  views_count: number;
  created_at: string;
  updated_at: string;
  author: ProjectAuthor;
  categories: CategoryRef[];
  genres: CategoryRef[];
  screenshots: ProjectScreenshot[];
  is_liked: boolean;
}

export interface ProjectInput {
  title: string;
  short_desc?: string | null;
  description?: string | null;
  cover_url?: string | null;
  screenshots?: string[];
  video_url?: string | null;
  download_url?: string | null;
  website_url?: string | null;
  category_ids?: number[];
  genre_ids?: number[];
  status?: ProjectStatus;
}

export interface ProjectLikeState {
  likes_count: number;
  is_liked: boolean;
}

export interface ProjectQuery {
  search?: string;
  category?: number;
  genre?: number;
  author?: number;
  sort?: ProjectSort;
  page?: number;
  limit?: number;
}

export interface ProjectListResponse {
  projects: Project[];
  total: number;
  page: number;
  limit: number;
}

export interface ProjectMeta {
  categories: CategoryRef[];
  genres: CategoryRef[];
}

export interface CommentAuthor {
  id: number;
  username: string;
  avatar_url: string | null;
}

export interface Comment {
  id: number;
  project_id: number;
  user_id: number;
  parent_id: number | null;
  content: string;
  created_at: string;
  updated_at: string;
  author: CommentAuthor;
}

export interface CommentInput {
  content: string;
  parent_id?: number | null;
}

export interface CommentDeleteResult {
  message: string;
  deleted_ids: number[];
}

export type DevlogStatus = 'draft' | 'published';

export interface DevlogImage {
  id: string;
  url: string;
  order_index: number;
}

export interface Devlog {
  id: number;
  project_id: number;
  title: string;
  content: string;
  images: DevlogImage[];
  is_pinned: boolean;
  status: DevlogStatus;
  created_at: string;
  updated_at: string;
  published_at: string | null;
}

export interface DevlogInput {
  title: string;
  content: string;
  images?: string[];
}

export interface DevlogDeleteResult {
  message: string;
}
