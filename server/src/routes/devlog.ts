import { Router, type Response } from 'express';
import type { PoolClient } from 'pg';
import { pool, withTransaction } from '../config/db';
import {
  authenticate,
  optionalAuthenticate,
  type AuthRequest,
} from '../middleware/auth';
import {
  asTrimmedString,
  DEVLOG_CONTENT_MAX,
  DEVLOG_IMAGES_MAX,
  DEVLOG_TITLE_MAX,
  isRecord,
  isUploadPath,
  parseId,
} from '../utils/validation';

const router = Router({ mergeParams: true });

type DevlogStatus = 'draft' | 'published';

interface DevlogRow {
  id: number;
  project_id: number;
  title: string;
  content: string;
  is_pinned: boolean;
  status: DevlogStatus;
  created_at: Date;
  updated_at: Date;
  published_at: Date | null;
  project_author_id: number;
  project_status: DevlogStatus;
}

interface DevlogImageRow {
  id: string;
  devlog_id: number;
  url: string;
  order_index: number;
}

interface DevlogImageDto {
  id: string;
  url: string;
  order_index: number;
}

interface DevlogDto {
  id: number;
  project_id: number;
  title: string;
  content: string;
  images: DevlogImageDto[];
  is_pinned: boolean;
  status: DevlogStatus;
  created_at: Date;
  updated_at: Date;
  published_at: Date | null;
}

interface DevlogPayload {
  title?: string;
  content?: string;
  images?: string[];
}

const DEVLOG_SELECT = `
  SELECT d.id, d.project_id, d.title, d.content, d.is_pinned,
         d.status, d.created_at, d.updated_at, d.published_at,
         p.author_id AS project_author_id, p.status AS project_status
  FROM devlogs d
  JOIN projects p ON p.id = d.project_id
`;

function toDevlogDto(
  row: DevlogRow,
  images: DevlogImageDto[],
): DevlogDto {
  return {
    id: row.id,
    project_id: row.project_id,
    title: row.title,
    content: row.content,
    images,
    is_pinned: row.is_pinned,
    status: row.status,
    created_at: row.created_at,
    updated_at: row.updated_at,
    published_at: row.published_at,
  };
}

async function getProject(projectId: number): Promise<{
  id: number;
  author_id: number;
  status: DevlogStatus;
} | null> {
  const result = await pool.query(
    'SELECT id, author_id, status FROM projects WHERE id = $1',
    [projectId],
  );
  return result.rows[0] ?? null;
}

async function getDevlogRow(id: number): Promise<DevlogRow | null> {
  const result = await pool.query(`${DEVLOG_SELECT} WHERE d.id = $1`, [id]);
  return (result.rows[0] as DevlogRow | undefined) ?? null;
}

/** Добавляет изображения к записям без запроса на каждую запись. */
async function buildDevlogs(rows: DevlogRow[]): Promise<DevlogDto[]> {
  if (rows.length === 0) return [];

  const ids = rows.map((row) => row.id);
  const result = await pool.query(
    `SELECT id, devlog_id, url, order_index
     FROM devlog_images
     WHERE devlog_id = ANY($1::int[])
     ORDER BY devlog_id, order_index, id`,
    [ids],
  );

  const imagesByDevlog = new Map<number, DevlogImageDto[]>();

  for (const image of result.rows as DevlogImageRow[]) {
    const list = imagesByDevlog.get(image.devlog_id) ?? [];
    list.push({
      id: image.id,
      url: image.url,
      order_index: image.order_index,
    });
    imagesByDevlog.set(image.devlog_id, list);
  }

  return rows.map((row) =>
    toDevlogDto(row, imagesByDevlog.get(row.id) ?? []),
  );
}

async function getDevlogDto(id: number): Promise<DevlogDto | null> {
  const row = await getDevlogRow(id);
  if (!row) return null;

  const [devlog] = await buildDevlogs([row]);
  return devlog;
}

async function replaceDevlogImages(
  client: PoolClient,
  devlogId: number,
  urls: string[],
): Promise<void> {
  await client.query('DELETE FROM devlog_images WHERE devlog_id = $1', [
    devlogId,
  ]);

  for (const [index, url] of urls.entries()) {
    await client.query(
      `INSERT INTO devlog_images (devlog_id, url, order_index)
       VALUES ($1, $2, $3)`,
      [devlogId, url, index],
    );
  }
}

function projectNotFound(res: Response) {
  return res.status(404).json({ error: 'Проект не найден', code: 'NOT_FOUND' });
}

function devlogNotFound(res: Response) {
  return res.status(404).json({ error: 'Запись не найдена', code: 'NOT_FOUND' });
}

function validationError(res: Response, error: string) {
  return res.status(400).json({ error, code: 'VALIDATION_ERROR' });
}

function forbidden(res: Response, error = 'Недостаточно прав') {
  return res.status(403).json({ error, code: 'FORBIDDEN' });
}

type ParseResult =
  | { ok: true; data: DevlogPayload }
  | { ok: false; error: string };

function parseDevlogPayload(raw: unknown, partial: boolean): ParseResult {
  if (!isRecord(raw)) return { ok: false, error: 'Некорректные данные записи' };

  const data: DevlogPayload = {};
  let fields = 0;

  if (raw.title !== undefined) {
    const title = asTrimmedString(raw.title);
    if (!title) return { ok: false, error: 'Введите заголовок записи' };
    if (title.length > DEVLOG_TITLE_MAX) {
      return {
        ok: false,
        error: `Заголовок не должен превышать ${DEVLOG_TITLE_MAX} символов`,
      };
    }
    data.title = title;
    fields++;
  }

  if (!partial && data.title === undefined) {
    return { ok: false, error: 'Введите заголовок записи' };
  }

  if (raw.content !== undefined) {
    const content = asTrimmedString(raw.content);
    if (!content) return { ok: false, error: 'Введите текст записи' };
    if (content.length > DEVLOG_CONTENT_MAX) {
      return {
        ok: false,
        error: `Текст записи не должен превышать ${DEVLOG_CONTENT_MAX} символов`,
      };
    }
    data.content = content;
    fields++;
  }

  if (!partial && data.content === undefined) {
    return { ok: false, error: 'Введите текст записи' };
  }

  if (raw.images !== undefined) {
    if (!Array.isArray(raw.images)) {
      return { ok: false, error: 'Изображения должны быть списком' };
    }

    if (raw.images.length > DEVLOG_IMAGES_MAX) {
      return {
        ok: false,
        error: `Можно добавить не более ${DEVLOG_IMAGES_MAX} изображений`,
      };
    }

    const urls: string[] = [];

    for (const item of raw.images) {
      const url = asTrimmedString(item);
      if (!url || !isUploadPath(url)) {
        return {
          ok: false,
          error: 'Изображения должны быть загружены на сервер',
        };
      }
      if (!urls.includes(url)) urls.push(url);
    }

    data.images = urls;
    fields++;
  }

  if (partial && fields === 0) {
    return { ok: false, error: 'Нет данных для обновления' };
  }

  return { ok: true, data };
}

router.get('/', optionalAuthenticate, async (req: AuthRequest, res) => {
  const projectId = parseId(req.params.projectId);
  if (!projectId) return validationError(res, 'Некорректный идентификатор проекта');

  const project = await getProject(projectId);
  if (!project) return projectNotFound(res);

  const isOwner = project.author_id === req.user?.id;
  const isAdmin = req.user?.role === 'admin';

  if (project.status !== 'published' && !isOwner && !isAdmin) {
    return projectNotFound(res);
  }

  const canSeeDrafts = isOwner || isAdmin;
  const result = await pool.query(
    `${DEVLOG_SELECT}
     WHERE d.project_id = $1
       ${canSeeDrafts ? '' : `AND d.status = 'published'`}
     ORDER BY d.is_pinned DESC,
              COALESCE(d.published_at, d.created_at) DESC,
              d.id DESC`,
    [projectId],
  );

  const devlogs = await buildDevlogs(result.rows as DevlogRow[]);
  return res.json({ devlogs });
});

router.post('/', authenticate, async (req: AuthRequest, res) => {
  const projectId = parseId(req.params.projectId);
  if (!projectId) return validationError(res, 'Некорректный идентификатор проекта');

  const project = await getProject(projectId);
  if (!project) return projectNotFound(res);

  if (project.author_id !== req.user!.id) {
    return forbidden(res, 'Создавать записи может только автор проекта');
  }

  const parsed = parseDevlogPayload(req.body, false);
  if (!parsed.ok) return validationError(res, parsed.error);

  const devlogId = await withTransaction(async (client) => {
    const inserted = await client.query(
      `INSERT INTO devlogs (project_id, title, content, status)
       VALUES ($1, $2, $3, 'draft')
       RETURNING id`,
      [projectId, parsed.data.title!, parsed.data.content!],
    );

    const id = inserted.rows[0].id as number;
    await replaceDevlogImages(client, id, parsed.data.images ?? []);
    return id;
  });

  const devlog = await getDevlogDto(devlogId);
  return res.status(201).json({ devlog: devlog! });
});

router.patch('/:devlogId', authenticate, async (req: AuthRequest, res) => {
  const projectId = parseId(req.params.projectId);
  const devlogId = parseId(req.params.devlogId);

  if (!projectId || !devlogId) return validationError(res, 'Некорректный идентификатор');

  const row = await getDevlogRow(devlogId);
  if (!row || row.project_id !== projectId) return devlogNotFound(res);

  if (row.project_author_id !== req.user!.id) {
    return forbidden(res, 'Редактировать записи может только автор проекта');
  }

  const parsed = parseDevlogPayload(req.body, true);
  if (!parsed.ok) return validationError(res, parsed.error);

  await withTransaction(async (client) => {
    const updates = ['updated_at = CURRENT_TIMESTAMP'];
    const values: unknown[] = [];

    const set = (column: string, value: unknown) => {
      values.push(value);
      updates.push(`${column} = $${values.length}`);
    };

    if (parsed.data.title !== undefined) set('title', parsed.data.title);
    if (parsed.data.content !== undefined) set('content', parsed.data.content);

    values.push(devlogId);
    await client.query(
      `UPDATE devlogs
       SET ${updates.join(', ')}
       WHERE id = $${values.length}`,
      values,
    );

    if (parsed.data.images !== undefined) {
      await replaceDevlogImages(client, devlogId, parsed.data.images);
    }
  });

  const updated = await getDevlogDto(devlogId);
  return res.json({ devlog: updated! });
});

/** Снятие с публикации также открепляет запись. */
router.patch('/:devlogId/status', authenticate, async (req: AuthRequest, res) => {
  const projectId = parseId(req.params.projectId);
  const devlogId = parseId(req.params.devlogId);

  if (!projectId || !devlogId) return validationError(res, 'Некорректный идентификатор');

  const row = await getDevlogRow(devlogId);
  if (!row || row.project_id !== projectId) return devlogNotFound(res);

  if (row.project_author_id !== req.user!.id) {
    return forbidden(res, 'Изменять статус может только автор проекта');
  }

  const status = isRecord(req.body) ? req.body.status : undefined;
  if (status !== 'draft' && status !== 'published') {
    return validationError(res, 'Статус должен быть draft или published');
  }

  if (status === 'published') {
    await pool.query(
      `UPDATE devlogs
       SET status = 'published',
           published_at = COALESCE(published_at, CURRENT_TIMESTAMP),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $1`,
      [devlogId],
    );
  } else {
    await pool.query(
      `UPDATE devlogs
       SET status = 'draft',
           published_at = NULL,
           is_pinned = FALSE,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $1`,
      [devlogId],
    );
  }

  const updated = await getDevlogDto(devlogId);
  return res.json({ devlog: updated! });
});

/** Закрепление: одновременно закреплена только одна запись проекта. */
router.patch('/:devlogId/pin', authenticate, async (req: AuthRequest, res) => {
  const projectId = parseId(req.params.projectId);
  const devlogId = parseId(req.params.devlogId);

  if (!projectId || !devlogId) return validationError(res, 'Некорректный идентификатор');

  const row = await getDevlogRow(devlogId);
  if (!row || row.project_id !== projectId) return devlogNotFound(res);

  if (row.project_author_id !== req.user!.id) {
    return forbidden(res, 'Закреплять записи может только автор проекта');
  }

  const isPinned = isRecord(req.body) ? req.body.is_pinned : undefined;
  if (typeof isPinned !== 'boolean') {
    return validationError(res, 'Поле is_pinned должно быть boolean');
  }

  if (isPinned && row.status !== 'published') {
    return validationError(res, 'Закрепить можно только опубликованную запись');
  }

  await withTransaction(async (client) => {
    if (isPinned) {
      await client.query(
        `UPDATE devlogs
         SET is_pinned = FALSE, updated_at = CURRENT_TIMESTAMP
         WHERE project_id = $1 AND is_pinned = TRUE AND id <> $2`,
        [projectId, devlogId],
      );
    }

    await client.query(
      `UPDATE devlogs
       SET is_pinned = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2`,
      [isPinned, devlogId],
    );
  });

  const updated = await getDevlogDto(devlogId);
  return res.json({ devlog: updated! });
});

router.delete('/:devlogId', authenticate, async (req: AuthRequest, res) => {
  const projectId = parseId(req.params.projectId);
  const devlogId = parseId(req.params.devlogId);

  if (!projectId || !devlogId) return validationError(res, 'Некорректный идентификатор');

  const row = await getDevlogRow(devlogId);
  if (!row || row.project_id !== projectId) return devlogNotFound(res);

  const isAuthor = row.project_author_id === req.user!.id;
  const isAdmin = req.user!.role === 'admin';

  if (!isAuthor && !isAdmin) return forbidden(res);

  await pool.query('DELETE FROM devlogs WHERE id = $1', [devlogId]);
  return res.json({ message: 'Запись удалена' });
});

export default router;
