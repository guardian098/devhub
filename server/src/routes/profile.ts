import { Router, Response } from 'express';
import bcrypt from 'bcrypt';
import { pool } from '../config/db';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();

router.get('/me', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;

    const userResult = await pool.query(
      'SELECT id, username, email, avatar_url, bio FROM users WHERE id = $1',
      [userId]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const user = userResult.rows[0];

    const linksResult = await pool.query(
      'SELECT id, name, url FROM social_links WHERE user_id = $1 ORDER BY created_at DESC',
      [userId]
    );

    user.socialLinks = linksResult.rows;

    res.json({ user });
  } catch (error) {
    console.error('Error getting profile:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/me', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const { username, email, avatar_url, bio } = req.body;

    const result = await pool.query(
      `UPDATE users 
       SET username = COALESCE($1, username),
           email = COALESCE($2, email),
           avatar_url = COALESCE($3, avatar_url),
           bio = COALESCE($4, bio)
       WHERE id = $5
       RETURNING id, username, email, avatar_url, bio`,
      [username, email, avatar_url, bio, userId]
    );

    res.json({ user: result.rows[0] });
  } catch (error) {
    console.error('Error updating profile:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/password', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const { password } = req.body;

    if (!password || password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    await pool.query(
      'UPDATE users SET password_hash = $1 WHERE id = $2',
      [passwordHash, userId]
    );

    res.json({ message: 'Password updated successfully' });
  } catch (error) {
    console.error('Error updating password:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/social-links', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const { name, url } = req.body;

    if (!name || !url) {
      return res.status(400).json({ error: 'Name and URL are required' });
    }

    const result = await pool.query(
      'INSERT INTO social_links (user_id, name, url) VALUES ($1, $2, $3) RETURNING id, name, url',
      [userId, name, url]
    );

    res.json({ link: result.rows[0] });
  } catch (error) {
    console.error('Error adding social link:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/social-links/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const linkId = parseInt(req.params.id as string);

    await pool.query(
      'DELETE FROM social_links WHERE id = $1 AND user_id = $2',
      [linkId, userId]
    );

    res.json({ message: 'Link deleted' });
  } catch (error) {
    console.error('Error deleting social link:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;