import { Router } from 'express';
import bcrypt from 'bcrypt';
import { pool } from '../config/db';
import { authenticate, type AuthRequest } from '../middleware/auth';
import { getPublicProfile, getUserWithLinks } from '../services/users';
import {
  asTrimmedString,
  BIO_MAX,
  EMAIL_MAX,
  isLanguage,
  isValidEmail,
  isValidLinkUrl,
  LINK_NAME_MAX,
  LINK_URL_MAX,
  PASSWORD_MAX,
  PASSWORD_MIN,
  parseId,
  USERNAME_MAX,
  USERNAME_MIN,
} from '../utils/validation';

const router = Router();

router.get('/me', authenticate, async (req: AuthRequest, res) => {
  const user = await getUserWithLinks(req.user!.id);

  if (!user) {
    return res.status(404).json({ error: 'Пользователь не найден', code: 'NOT_FOUND' });
  }

  return res.json({ user });
});

router.put('/me', authenticate, async (req: AuthRequest, res) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const updates: string[] = [];
  const values: unknown[] = [];

  const set = (column: string, value: unknown) => {
    values.push(value);
    updates.push(`${column} = $${values.length}`);
  };

  if (body.username !== undefined) {
    const username = asTrimmedString(body.username);
    if (!username || username.length < USERNAME_MIN || username.length > USERNAME_MAX) {
      return res.status(400).json({
        error: `Логин должен быть от ${USERNAME_MIN} до ${USERNAME_MAX} символов`,
        code: 'VALIDATION_ERROR',
      });
    }
    set('username', username);
  }

  if (body.email !== undefined) {
    const email = asTrimmedString(body.email)?.toLowerCase();
    if (!email || email.length > EMAIL_MAX || !isValidEmail(email)) {
      return res.status(400).json({
        error: 'Некорректный email',
        code: 'VALIDATION_ERROR',
      });
    }
    set('email', email);
  }

  if (body.avatar_url !== undefined) {
    const avatarUrl = asTrimmedString(body.avatar_url) ?? '';
    if (avatarUrl === '') {
      set('avatar_url', null);
    } else if (avatarUrl.length > LINK_URL_MAX || !isValidLinkUrl(avatarUrl)) {
      return res.status(400).json({
        error: 'Ссылка на аватар должна начинаться с http://, https:// или /uploads/',
        code: 'VALIDATION_ERROR',
      });
    } else {
      set('avatar_url', avatarUrl);
    }
  }

  if (body.bio !== undefined) {
    const bio = asTrimmedString(body.bio) ?? '';
    if (bio.length > BIO_MAX) {
      return res.status(400).json({
        error: `Биография не должна превышать ${BIO_MAX} символов`,
        code: 'VALIDATION_ERROR',
      });
    }
    set('bio', bio === '' ? null : bio);
  }

  if (body.language !== undefined) {
    if (!isLanguage(body.language)) {
      return res.status(400).json({
        error: 'Поддерживаются только языки ru и en',
        code: 'VALIDATION_ERROR',
      });
    }
    set('language', body.language);
  }

  if (updates.length === 0) {
    const user = await getUserWithLinks(req.user!.id);
    return res.json({ user });
  }

  values.push(req.user!.id);

  try {
    await pool.query(
      `UPDATE users SET ${updates.join(', ')} WHERE id = $${values.length}`,
      values,
    );
  } catch (error) {
    if ((error as { code?: string }).code === '23505') {
      return res.status(409).json({
        error: 'Пользователь с таким логином или email уже существует',
        code: 'USER_EXISTS',
      });
    }
    throw error;
  }

  const user = await getUserWithLinks(req.user!.id);
  return res.json({ user });
});

router.put('/password', authenticate, async (req: AuthRequest, res) => {
  const password = typeof req.body?.password === 'string' ? req.body.password : undefined;

  if (!password || password.length < PASSWORD_MIN || password.length > PASSWORD_MAX) {
    return res.status(400).json({
      error: `Пароль должен быть от ${PASSWORD_MIN} до ${PASSWORD_MAX} символов`,
      code: 'VALIDATION_ERROR',
    });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  await pool.query('UPDATE users SET password_hash = $1 WHERE id = $2', [
    passwordHash,
    req.user!.id,
  ]);

  return res.json({ message: 'Пароль обновлён' });
});

router.post('/social-links', authenticate, async (req: AuthRequest, res) => {
  const name = asTrimmedString(req.body?.name);
  const url = asTrimmedString(req.body?.url);

  if (!name || name.length > LINK_NAME_MAX) {
    return res.status(400).json({
      error: `Название ссылки должно быть от 1 до ${LINK_NAME_MAX} символов`,
      code: 'VALIDATION_ERROR',
    });
  }

  if (!url || url.length > LINK_URL_MAX || !isValidLinkUrl(url)) {
    return res.status(400).json({
      error: 'Ссылка должна начинаться с http:// или https://',
      code: 'VALIDATION_ERROR',
    });
  }

  const result = await pool.query(
    `INSERT INTO social_links (user_id, name, url)
     VALUES ($1, $2, $3)
     RETURNING id, name, url`,
    [req.user!.id, name, url],
  );

  return res.status(201).json({ link: result.rows[0] });
});

router.get('/:id', async (req, res) => {
  const userId = parseId(req.params.id);

  if (!userId) {
    return res.status(400).json({
      error: 'Некорректный идентификатор',
      code: 'VALIDATION_ERROR',
    });
  }

  const user = await getPublicProfile(userId);

  if (!user) {
    return res.status(404).json({
      error: 'Пользователь не найден',
      code: 'NOT_FOUND',
    });
  }

  return res.json({ user });
});

router.delete('/social-links/:id', authenticate, async (req: AuthRequest, res) => {
  const linkId = parseId(req.params.id);

  if (!linkId) {
    return res.status(400).json({ error: 'Некорректный идентификатор', code: 'VALIDATION_ERROR' });
  }

  const result = await pool.query(
    'DELETE FROM social_links WHERE id = $1 AND user_id = $2',
    [linkId, req.user!.id],
  );

  if (result.rowCount === 0) {
    return res.status(404).json({ error: 'Ссылка не найдена', code: 'NOT_FOUND' });
  }

  return res.json({ message: 'Ссылка удалена' });
});

export default router;
