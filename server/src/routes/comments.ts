import { Router, type Response } from 'express';
import { pool } from '../config/db';
import {
  authenticate,
  type AuthRequest,
} from '../middleware/auth';
import {
  asTrimmedString,
  COMMENT_MAX,
  isRecord,
  parseId,
} from '../utils/validation';

const router = Router({ mergeParams: true });

interface CommentRow {
  id: number;
  project_id: number;
  user_id: number;
  parent_id: number | null;
  content: string;
  created_at: Date;
  updated_at: Date;
  author_username: string;
  author_avatar_url: string | null;
}

interface CommentDto {
  id: number;
  project_id: number;
  user_id: number;
  parent_id: number | null;
  content: string;
  created_at: Date;
  updated_at: Date;
  author: {
    id: number;
    username: string;
    avatar_url: string | null;
  };
}

const COMMENT_SELECT = `
  SELECT c.id, c.project_id, c.user_id, c.parent_id, c.content,
         c.created_at, c.updated_at,
         u.username AS author_username, u.avatar_url AS author_avatar_url
  FROM comments c
  JOIN users u ON u.id = c.user_id
`;

function toCommentDto(row: CommentRow): CommentDto {
  return {
    id: row.id,
    project_id: row.project_id,
    user_id: row.user_id,
    parent_id: row.parent_id,
    content: row.content,
    created_at: row.created_at,
    updated_at: row.updated_at,
    author: {
      id: row.user_id,
      username: row.author_username,
      avatar_url: row.author_avatar_url,
    },
  };
}

async function getProject(
  projectId: number,
): Promise<{ id: number; status: 'draft' | 'published' } | null> {
  const result = await pool.query(
    'SELECT id, status FROM projects WHERE id = $1',
    [projectId],
  );
  return result.rows[0] ?? null;
}

async function getCommentRow(id: number): Promise<CommentRow | null> {
  const result = await pool.query(`${COMMENT_SELECT} WHERE c.id = $1`, [id]);
  return (result.rows[0] as CommentRow | undefined) ?? null;
}

function projectNotFound(res: Response) {
  return res.status(404).json({ error: 'Проект не найден', code: 'NOT_FOUND' });
}

function commentNotFound(res: Response) {
  return res.status(404).json({ error: 'Комментарий не найден', code: 'NOT_FOUND' });
}

type ContentResult =
  | { ok: true; content: string }
  | { ok: false; error: string };

function parseContent(raw: unknown): ContentResult {
  const body = isRecord(raw) ? raw : {};
  const content = asTrimmedString(body.content);

  if (!content) return { ok: false, error: 'Введите текст комментария' };
  if (content.length > COMMENT_MAX) {
    return {
      ok: false,
      error: `Комментарий не должен превышать ${COMMENT_MAX} символов`,
    };
  }

  return { ok: true, content };
}

router.get('/', async (req: AuthRequest, res) => {
  const projectId = parseId(req.params.projectId);
  if (!projectId) {
    return res.status(400).json({
      error: 'Некорректный идентификатор проекта',
      code: 'VALIDATION_ERROR',
    });
  }

  const project = await getProject(projectId);
  if (!project || project.status !== 'published') return projectNotFound(res);

  const result = await pool.query(
    `${COMMENT_SELECT}
     WHERE c.project_id = $1
     ORDER BY c.created_at ASC, c.id ASC`,
    [projectId],
  );

  return res.json({ comments: result.rows.map(toCommentDto) });
});

router.post('/', authenticate, async (req: AuthRequest, res) => {
  const projectId = parseId(req.params.projectId);
  if (!projectId) {
    return res.status(400).json({
      error: 'Некорректный идентификатор проекта',
      code: 'VALIDATION_ERROR',
    });
  }

  const project = await getProject(projectId);
  if (!project || project.status !== 'published') return projectNotFound(res);

  const parsed = parseContent(req.body);
  if (!parsed.ok) {
    return res.status(400).json({ error: parsed.error, code: 'VALIDATION_ERROR' });
  }

  let parentId: number | null = null;
  const rawParentId = isRecord(req.body) ? req.body.parent_id : undefined;

  if (rawParentId !== undefined && rawParentId !== null) {
    parentId = parseId(rawParentId);
    if (!parentId) {
      return res.status(400).json({
        error: 'Некорректный идентификатор родительского комментария',
        code: 'VALIDATION_ERROR',
      });
    }

    const parentResult = await pool.query(
      'SELECT id, project_id, parent_id FROM comments WHERE id = $1',
      [parentId],
    );
    const parent = parentResult.rows[0];

    if (!parent || parent.project_id !== projectId) {
      return res.status(400).json({
        error: 'Комментарий, на который вы отвечаете, не найден',
        code: 'PARENT_NOT_FOUND',
      });
    }

    if (parent.parent_id !== null) {
      return res.status(400).json({
        error: 'Ответить можно только на основной комментарий',
        code: 'REPLY_DEPTH',
      });
    }
  }

  const inserted = await pool.query(
    `INSERT INTO comments (project_id, user_id, parent_id, content)
     VALUES ($1, $2, $3, $4)
     RETURNING id`,
    [projectId, req.user!.id, parentId, parsed.content],
  );

  const comment = await getCommentRow(inserted.rows[0].id as number);
  return res.status(201).json({ comment: toCommentDto(comment!) });
});

router.patch('/:commentId', authenticate, async (req: AuthRequest, res) => {
  const projectId = parseId(req.params.projectId);
  const commentId = parseId(req.params.commentId);

  if (!projectId || !commentId) {
    return res.status(400).json({
      error: 'Некорректный идентификатор',
      code: 'VALIDATION_ERROR',
    });
  }

  const row = await getCommentRow(commentId);
  if (!row || row.project_id !== projectId) return commentNotFound(res);

  if (row.user_id !== req.user!.id) {
    return res.status(403).json({
      error: 'Можно редактировать только свои комментарии',
      code: 'FORBIDDEN',
    });
  }

  const parsed = parseContent(req.body);
  if (!parsed.ok) {
    return res.status(400).json({ error: parsed.error, code: 'VALIDATION_ERROR' });
  }

  await pool.query(
    `UPDATE comments
     SET content = $1, updated_at = CURRENT_TIMESTAMP
     WHERE id = $2`,
    [parsed.content, commentId],
  );

  const updated = await getCommentRow(commentId);
  return res.json({ comment: toCommentDto(updated!) });
});

router.delete('/:commentId', authenticate, async (req: AuthRequest, res) => {
  const projectId = parseId(req.params.projectId);
  const commentId = parseId(req.params.commentId);

  if (!projectId || !commentId) {
    return res.status(400).json({
      error: 'Некорректный идентификатор',
      code: 'VALIDATION_ERROR',
    });
  }

  const row = await getCommentRow(commentId);
  if (!row || row.project_id !== projectId) return commentNotFound(res);

  const isAuthor = row.user_id === req.user!.id;
  const isAdmin = req.user!.role === 'admin';

  if (!isAuthor && !isAdmin) {
    return res.status(403).json({
      error: 'Недостаточно прав',
      code: 'FORBIDDEN',
    });
  }

  const children = await pool.query(
    'SELECT id FROM comments WHERE parent_id = $1',
    [commentId],
  );

  await pool.query('DELETE FROM comments WHERE id = $1', [commentId]);

  return res.json({
    message: 'Комментарий удалён',
    deleted_ids: [commentId, ...children.rows.map((child) => child.id as number)],
  });
});

export default router;
