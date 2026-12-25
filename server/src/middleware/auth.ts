import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { pool } from '../config/db';
import { config } from '../config/env';

export interface AuthUser {
  id: number;
  username: string;
  email: string;
  role: 'user' | 'admin';
  is_banned: boolean;
}

export interface AuthRequest extends Request {
  user?: AuthUser;
}

function getUserId(authHeader: string | undefined): number | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;

  try {
    const decoded = jwt.verify(authHeader.slice(7), config.jwtSecret);
    if (typeof decoded === 'string' || typeof decoded.id !== 'number') return null;
    return decoded.id;
  } catch {
    return null;
  }
}

async function loadUser(userId: number): Promise<AuthUser | null> {
  const result = await pool.query(
    'SELECT id, username, email, role, is_banned FROM users WHERE id = $1',
    [userId],
  );

  return (result.rows[0] as AuthUser | undefined) ?? null;
}

/** JWT и актуальные роль и бан из БД: изменения действуют сразу. */
export const authenticate = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Требуется авторизация', code: 'UNAUTHORIZED' });
  }

  const userId = getUserId(authHeader);
  if (!userId) {
    return res.status(401).json({ error: 'Недействительный токен', code: 'UNAUTHORIZED' });
  }

  const user = await loadUser(userId);

  if (!user) {
    return res.status(401).json({ error: 'Пользователь не найден', code: 'UNAUTHORIZED' });
  }

  if (user.is_banned) {
    return res.status(403).json({
      error: 'Аккаунт заблокирован администратором',
      code: 'BANNED',
    });
  }

  req.user = user;
  next();
};

/** На публичных страницах валидный токен добавляет req.user, иначе гость. */
export const optionalAuthenticate = async (
  req: AuthRequest,
  _res: Response,
  next: NextFunction,
) => {
  const userId = getUserId(req.headers.authorization);
  if (!userId) {
    next();
    return;
  }

  const user = await loadUser(userId);
  if (user && !user.is_banned) {
    req.user = user;
  }

  next();
};

export const requireAdmin = (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({
      error: 'Недостаточно прав',
      code: 'FORBIDDEN',
    });
  }

  next();
};
