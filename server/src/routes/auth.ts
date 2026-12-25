import { Router } from 'express';
import bcrypt from 'bcrypt';
import { pool } from '../config/db';
import { authenticate, type AuthRequest } from '../middleware/auth';
import {
  getUserWithLinks,
  issueToken,
  PUBLIC_USER_COLUMNS,
} from '../services/users';
import {
  asTrimmedString,
  EMAIL_MAX,
  isLanguage,
  isValidEmail,
  PASSWORD_MAX,
  PASSWORD_MIN,
  USERNAME_MAX,
  USERNAME_MIN,
} from '../utils/validation';

const router = Router();

router.post('/register', async (req, res) => {
  const username = asTrimmedString(req.body?.username);
  const email = asTrimmedString(req.body?.email)?.toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : undefined;
  const language = isLanguage(req.body?.language) ? req.body.language : 'ru';

  if (!username || !email || !password) {
    return res.status(400).json({
      error: 'Все поля обязательны',
      code: 'VALIDATION_ERROR',
    });
  }

  if (username.length < USERNAME_MIN || username.length > USERNAME_MAX) {
    return res.status(400).json({
      error: `Логин должен быть от ${USERNAME_MIN} до ${USERNAME_MAX} символов`,
      code: 'VALIDATION_ERROR',
    });
  }

  if (email.length > EMAIL_MAX || !isValidEmail(email)) {
    return res.status(400).json({
      error: 'Некорректный email',
      code: 'VALIDATION_ERROR',
    });
  }

  if (password.length < PASSWORD_MIN || password.length > PASSWORD_MAX) {
    return res.status(400).json({
      error: `Пароль должен быть от ${PASSWORD_MIN} до ${PASSWORD_MAX} символов`,
      code: 'VALIDATION_ERROR',
    });
  }

  const existing = await pool.query(
    'SELECT 1 FROM users WHERE username = $1 OR email = $2 LIMIT 1',
    [username, email],
  );

  if (existing.rows.length > 0) {
    return res.status(409).json({
      error: 'Пользователь с таким логином или email уже существует',
      code: 'USER_EXISTS',
    });
  }

  const passwordHash = await bcrypt.hash(password, 10);

  try {
    const result = await pool.query(
      `INSERT INTO users (username, email, password_hash, language)
       VALUES ($1, $2, $3, $4)
       RETURNING ${PUBLIC_USER_COLUMNS}`,
      [username, email, passwordHash, language],
    );

    const user = result.rows[0];
    return res.status(201).json({
      message: 'Регистрация успешна',
      user,
      token: issueToken(user),
    });
  } catch (error) {
    // Гонка между проверкой и вставкой: уникальный индекс сработал первым.
    if ((error as { code?: string }).code === '23505') {
      return res.status(409).json({
        error: 'Пользователь с таким логином или email уже существует',
        code: 'USER_EXISTS',
      });
    }
    throw error;
  }
});

router.post('/login', async (req, res) => {
  const username = asTrimmedString(req.body?.username);
  const password = typeof req.body?.password === 'string' ? req.body.password : undefined;

  if (!username || !password) {
    return res.status(400).json({
      error: 'Логин и пароль обязательны',
      code: 'VALIDATION_ERROR',
    });
  }

  const result = await pool.query(
    `SELECT ${PUBLIC_USER_COLUMNS}, password_hash
     FROM users WHERE username = $1`,
    [username],
  );

  if (result.rows.length === 0) {
    return res.status(401).json({
      error: 'Неверный логин или пароль',
      code: 'INVALID_CREDENTIALS',
    });
  }

  const { password_hash: passwordHash, ...user } = result.rows[0];
  const validPassword = await bcrypt.compare(password, passwordHash);

  if (!validPassword) {
    return res.status(401).json({
      error: 'Неверный логин или пароль',
      code: 'INVALID_CREDENTIALS',
    });
  }

  if (user.is_banned) {
    return res.status(403).json({
      error: 'Аккаунт заблокирован администратором',
      code: 'BANNED',
    });
  }

  return res.json({
    message: 'Вход выполнен',
    user,
    token: issueToken(user),
  });
});

router.get('/me', authenticate, async (req: AuthRequest, res) => {
  const user = await getUserWithLinks(req.user!.id);

  if (!user) {
    return res.status(404).json({ error: 'Пользователь не найден', code: 'NOT_FOUND' });
  }

  return res.json({ user });
});

export default router;
