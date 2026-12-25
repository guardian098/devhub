import { Router } from 'express';
import { pool } from '../config/db';
import { authenticate, requireAdmin, type AuthRequest } from '../middleware/auth';
import { PUBLIC_USER_COLUMNS } from '../services/users';
import { asTrimmedString, parseId, parsePositiveInt } from '../utils/validation';

const router = Router();

router.use(authenticate, requireAdmin);

router.get('/users', async (req, res) => {
  const search = asTrimmedString(req.query.search) ?? '';
  const page = parsePositiveInt(req.query.page, 1);
  const limit = parsePositiveInt(req.query.limit, 20, 50);
  const offset = (page - 1) * limit;

  const where = `WHERE ($1 = ''
      OR u.username ILIKE '%' || $1 || '%'
      OR u.email ILIKE '%' || $1 || '%')`;

  const [totalResult, usersResult] = await Promise.all([
    pool.query(`SELECT COUNT(*)::int AS total FROM users u ${where}`, [search]),
    pool.query(
      `SELECT u.id, u.username, u.email, u.avatar_url, u.bio,
              u.role, u.is_banned, u.created_at,
              (SELECT COUNT(*)::int FROM projects p WHERE p.author_id = u.id) AS projects_count,
              (SELECT COUNT(*)::int FROM comments c WHERE c.user_id = u.id) AS comments_count
       FROM users u
       ${where}
       ORDER BY u.id
       LIMIT $2 OFFSET $3`,
      [search, limit, offset],
    ),
  ]);

  return res.json({
    users: usersResult.rows,
    total: totalResult.rows[0].total,
    page,
    limit,
  });
});

router.patch('/users/:id/ban', async (req: AuthRequest, res) => {
  const targetId = parseId(req.params.id);
  const banned = req.body?.banned;

  if (!targetId) {
    return res.status(400).json({ error: 'Некорректный идентификатор', code: 'VALIDATION_ERROR' });
  }

  if (typeof banned !== 'boolean') {
    return res.status(400).json({
      error: 'Поле "banned" должно быть true или false',
      code: 'VALIDATION_ERROR',
    });
  }

  if (targetId === req.user!.id) {
    return res.status(400).json({
      error: 'Нельзя заблокировать самого себя',
      code: 'CANNOT_BAN_SELF',
    });
  }

  const targetResult = await pool.query(
    `SELECT ${PUBLIC_USER_COLUMNS} FROM users WHERE id = $1`,
    [targetId],
  );

  if (targetResult.rows.length === 0) {
    return res.status(404).json({ error: 'Пользователь не найден', code: 'NOT_FOUND' });
  }

  if (targetResult.rows[0].role === 'admin') {
    return res.status(400).json({
      error: 'Нельзя заблокировать администратора',
      code: 'CANNOT_BAN_ADMIN',
    });
  }

  const updated = await pool.query(
    `UPDATE users SET is_banned = $1 WHERE id = $2
     RETURNING ${PUBLIC_USER_COLUMNS}`,
    [banned, targetId],
  );

  return res.json({ user: updated.rows[0] });
});

export default router;
