import jwt from 'jsonwebtoken';
import { pool } from '../config/db';
import { config } from '../config/env';

/** Поля пользователя, которые безопасно отдавать клиенту. */
export const PUBLIC_USER_COLUMNS =
  'id, username, email, avatar_url, bio, language, role, is_banned, created_at';

export interface PublicUser {
  id: number;
  username: string;
  email: string;
  avatar_url: string | null;
  bio: string | null;
  language: 'ru' | 'en';
  role: 'user' | 'admin';
  is_banned: boolean;
  created_at: string;
}

export interface SocialLink {
  id: number;
  name: string;
  url: string;
}

export interface PublicProfile {
  id: number;
  username: string;
  avatar_url: string | null;
  bio: string | null;
  language: 'ru' | 'en';
  role: 'user' | 'admin';
  created_at: string;
  socialLinks: SocialLink[];
}

export function issueToken(user: Pick<PublicUser, 'id' | 'username' | 'email'>): string {
  return jwt.sign(
    { id: user.id, username: user.username, email: user.email },
    config.jwtSecret,
    { expiresIn: '7d' },
  );
}

/** Пользователь + его социальные ссылки; null, если пользователь не найден. */
export async function getUserWithLinks(
  userId: number,
): Promise<(PublicUser & { socialLinks: SocialLink[] }) | null> {
  const userResult = await pool.query(
    `SELECT ${PUBLIC_USER_COLUMNS} FROM users WHERE id = $1`,
    [userId],
  );

  if (userResult.rows.length === 0) return null;

  const linksResult = await pool.query(
    'SELECT id, name, url FROM social_links WHERE user_id = $1 ORDER BY id DESC',
    [userId],
  );

  return { ...userResult.rows[0], socialLinks: linksResult.rows };
}

/** Публичный профиль: без email, заблокированные скрыты. */
export async function getPublicProfile(userId: number): Promise<PublicProfile | null> {
  const userResult = await pool.query(
    `SELECT id, username, avatar_url, bio, language, role, created_at
     FROM users
     WHERE id = $1 AND is_banned = FALSE`,
    [userId],
  );

  if (userResult.rows.length === 0) return null;

  const linksResult = await pool.query(
    'SELECT id, name, url FROM social_links WHERE user_id = $1 ORDER BY id DESC',
    [userId],
  );

  return { ...userResult.rows[0], socialLinks: linksResult.rows };
}
