import { Router, type Response } from 'express';
import type { PoolClient } from 'pg';
import { pool, withTransaction } from '../config/db';
import {
  authenticate,
  optionalAuthenticate,
  type AuthRequest,
} from '../middleware/auth';
import {
  buildProjects,
  findMissingReferenceIds,
  getProjectRow,
  PROJECT_SELECT,
  type ProjectStatus,
} from '../services/projects';
import {
  asTrimmedString,
  isRecord,
  isUploadPath,
  isValidHttpUrl,
  LINK_URL_MAX,
  parseId,
  parseIdList,
  parsePositiveInt,
  PROJECT_DESCRIPTION_MAX,
  PROJECT_IMAGES_MAX,
  PROJECT_SHORT_DESC_MAX,
  PROJECT_TITLE_MAX,
  SEARCH_MAX,
} from '../utils/validation';

const router = Router();

const SORT_ORDERS = {
  newest: 'p.created_at DESC, p.id DESC',
  oldest: 'p.created_at ASC, p.id ASC',
  popular: 'p.likes_count DESC, p.created_at DESC',
  views: 'p.views_count DESC, p.created_at DESC',
  title: 'LOWER(p.title) ASC, p.id ASC',
} as const;

type ProjectSort = keyof typeof SORT_ORDERS;

interface ProjectPayload {
  title?: string;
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

type ParseResult =
  | { ok: true; data: ProjectPayload }
  | { ok: false; error: string };

function fail(error: string): ParseResult {
  return { ok: false, error };
}

function parseProjectPayload(raw: unknown, partial: boolean): ParseResult {
  if (!isRecord(raw)) return fail('Некорректные данные проекта');

  const body = raw;
  const data: ProjectPayload = {};
  let fields = 0;

  if (body.title !== undefined) {
    const title = asTrimmedString(body.title);
    if (!title) return fail('Введите название проекта');
    if (title.length > PROJECT_TITLE_MAX) {
      return fail(`Название не должно превышать ${PROJECT_TITLE_MAX} символов`);
    }
    data.title = title;
    fields++;
  }

  if (!partial && data.title === undefined) return fail('Введите название проекта');

  if (body.short_desc !== undefined) {
    const value =
      body.short_desc === null ? '' : asTrimmedString(body.short_desc);
    if (value === undefined) return fail('Некорректное краткое описание');
    if (value.length > PROJECT_SHORT_DESC_MAX) {
      return fail(`Краткое описание не должно превышать ${PROJECT_SHORT_DESC_MAX} символов`);
    }
    data.short_desc = value || null;
    fields++;
  }

  if (body.description !== undefined) {
    const value =
      body.description === null ? '' : asTrimmedString(body.description);
    if (value === undefined) return fail('Некорректное описание проекта');
    if (value.length > PROJECT_DESCRIPTION_MAX) {
      return fail(`Описание не должно превышать ${PROJECT_DESCRIPTION_MAX} символов`);
    }
    data.description = value || null;
    fields++;
  }

  if (body.cover_url !== undefined) {
    const value = body.cover_url === null ? '' : asTrimmedString(body.cover_url);
    if (value === undefined) return fail('Некорректная обложка');
    if (value && !isUploadPath(value)) {
      return fail('Обложка должна быть загружена на сервер');
    }
    data.cover_url = value || null;
    fields++;
  }

  if (body.screenshots !== undefined) {
    if (!Array.isArray(body.screenshots)) {
      return fail('Скриншоты должны быть списком изображений');
    }
    if (body.screenshots.length > PROJECT_IMAGES_MAX) {
      return fail(`Можно добавить не более ${PROJECT_IMAGES_MAX} скриншотов`);
    }

    const urls: string[] = [];
    for (const item of body.screenshots) {
      const url = asTrimmedString(item);
      if (!url || !isUploadPath(url)) {
        return fail('Скриншоты должны быть загружены на сервер');
      }
      if (!urls.includes(url)) urls.push(url);
    }

    data.screenshots = urls;
    fields++;
  }

  for (const key of ['video_url', 'download_url', 'website_url'] as const) {
    if (body[key] === undefined) continue;

    const value = body[key] === null ? '' : asTrimmedString(body[key]);
    if (value === undefined) return fail('Некорректная ссылка');
    if (value && (value.length > LINK_URL_MAX || !isValidHttpUrl(value))) {
      return fail('Ссылка должна начинаться с http:// или https://');
    }

    data[key] = value || null;
    fields++;
  }

  if (body.category_ids !== undefined) {
    const ids = parseIdList(body.category_ids);
    if (!ids) return fail('Некорректный список категорий');
    data.category_ids = ids;
    fields++;
  }

  if (body.genre_ids !== undefined) {
    const ids = parseIdList(body.genre_ids);
    if (!ids) return fail('Некорректный список жанров');
    data.genre_ids = ids;
    fields++;
  }

  if (body.status !== undefined) {
    if (body.status !== 'draft' && body.status !== 'published') {
      return fail('Статус должен быть draft или published');
    }
    data.status = body.status;
    fields++;
  }

  if (partial && fields === 0) {
    return fail('Нет данных для обновления');
  }

  return { ok: true, data };
}

async function validateReferences(data: ProjectPayload): Promise<string | null> {
  if (data.category_ids?.length) {
    const missing = await findMissingReferenceIds('categories', data.category_ids);
    if (missing.length > 0) return `Категории не найдены: ${missing.join(', ')}`;
  }

  if (data.genre_ids?.length) {
    const missing = await findMissingReferenceIds('genres', data.genre_ids);
    if (missing.length > 0) return `Жанры не найдены: ${missing.join(', ')}`;
  }

  return null;
}

async function replaceScreenshots(
  client: PoolClient,
  projectId: number,
  urls: string[],
): Promise<void> {
  await client.query('DELETE FROM project_screenshots WHERE project_id = $1', [
    projectId,
  ]);

  for (const [index, url] of urls.entries()) {
    await client.query(
      `INSERT INTO project_screenshots (project_id, url, order_index)
       VALUES ($1, $2, $3)`,
      [projectId, url, index],
    );
  }
}

async function replaceReferences(
  client: PoolClient,
  table: 'project_categories' | 'project_genres',
  column: 'category_id' | 'genre_id',
  projectId: number,
  ids: number[],
): Promise<void> {
  await client.query(`DELETE FROM ${table} WHERE project_id = $1`, [projectId]);

  for (const id of ids) {
    await client.query(
      `INSERT INTO ${table} (project_id, ${column}) VALUES ($1, $2)`,
      [projectId, id],
    );
  }
}

function notFound(res: Response) {
  return res.status(404).json({ error: 'Проект не найден', code: 'NOT_FOUND' });
}

/** Лайк: вставка или удаление в project_likes и пересчёт счётчика в транзакции. */
async function setLike(projectId: number, userId: number, liked: boolean) {
  const row = await getProjectRow(projectId);
  if (!row || row.status !== 'published') return null;

  return withTransaction(async (client) => {
    if (liked) {
      await client.query(
        `INSERT INTO project_likes (user_id, project_id)
         VALUES ($1, $2)
         ON CONFLICT (user_id, project_id) DO NOTHING`,
        [userId, projectId],
      );
    } else {
      await client.query(
        'DELETE FROM project_likes WHERE user_id = $1 AND project_id = $2',
        [userId, projectId],
      );
    }

    const countResult = await client.query(
      `UPDATE projects
       SET likes_count = (
         SELECT COUNT(*)::int FROM project_likes WHERE project_id = $1
       )
       WHERE id = $1
       RETURNING likes_count`,
      [projectId],
    );

    if (countResult.rows.length === 0) return null;

    return {
      likes_count: countResult.rows[0].likes_count as number,
      is_liked: liked,
    };
  });
}

router.get('/meta', async (_req, res) => {
  const [categories, genres] = await Promise.all([
    pool.query('SELECT id, name FROM categories ORDER BY name'),
    pool.query('SELECT id, name FROM genres ORDER BY name'),
  ]);

  return res.json({
    categories: categories.rows,
    genres: genres.rows,
  });
});

router.get('/mine', authenticate, async (req: AuthRequest, res) => {
  const result = await pool.query(
    `${PROJECT_SELECT} WHERE p.author_id = $1
     ORDER BY p.updated_at DESC, p.id DESC
     LIMIT 200`,
    [req.user!.id],
  );

  const projects = await buildProjects(result.rows, req.user!.id);
  return res.json({ projects });
});

router.get('/', optionalAuthenticate, async (req: AuthRequest, res) => {
  const search = (asTrimmedString(req.query.search) ?? '').slice(0, SEARCH_MAX);
  const categoryId = parseId(req.query.category);
  const genreId = parseId(req.query.genre);
  const authorId = parseId(req.query.author);
  const sort: ProjectSort =
    typeof req.query.sort === 'string' && req.query.sort in SORT_ORDERS
      ? (req.query.sort as ProjectSort)
      : 'newest';
  const page = parsePositiveInt(req.query.page, 1);
  const limit = parsePositiveInt(req.query.limit, 12, 48);
  const offset = (page - 1) * limit;

  const conditions = [`p.status = 'published'`];
  const values: unknown[] = [];

  if (search) {
    values.push(`%${search}%`);
    const placeholder = `$${values.length}`;
    conditions.push(
      `(p.title ILIKE ${placeholder}
        OR COALESCE(p.short_desc, '') ILIKE ${placeholder}
        OR COALESCE(p.description, '') ILIKE ${placeholder})`,
    );
  }

  if (categoryId) {
    values.push(categoryId);
    conditions.push(
      `EXISTS (
        SELECT 1 FROM project_categories pc
        WHERE pc.project_id = p.id AND pc.category_id = $${values.length}
      )`,
    );
  }

  if (genreId) {
    values.push(genreId);
    conditions.push(
      `EXISTS (
        SELECT 1 FROM project_genres pg
        WHERE pg.project_id = p.id AND pg.genre_id = $${values.length}
      )`,
    );
  }

  if (authorId) {
    values.push(authorId);
    conditions.push(`p.author_id = $${values.length}`);
  }

  const where = conditions.join(' AND ');

  const totalResult = await pool.query(
    `SELECT COUNT(*)::int AS total FROM projects p WHERE ${where}`,
    values,
  );

  const rowsResult = await pool.query(
    `${PROJECT_SELECT}
     WHERE ${where}
     ORDER BY ${SORT_ORDERS[sort]}
     LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
    [...values, limit, offset],
  );

  const projects = await buildProjects(rowsResult.rows, req.user?.id ?? null);

  return res.json({
    projects,
    total: totalResult.rows[0].total as number,
    page,
    limit,
  });
});

router.get('/liked', authenticate, async (req: AuthRequest, res) => {
  const result = await pool.query(
    `${PROJECT_SELECT}
     JOIN project_likes pl ON pl.project_id = p.id AND pl.user_id = $1
     WHERE p.status = 'published'
     ORDER BY pl.created_at DESC, p.id DESC`,
    [req.user!.id],
  );

  const projects = await buildProjects(result.rows, req.user!.id);
  return res.json({ projects });
});

router.get('/:id', optionalAuthenticate, async (req: AuthRequest, res) => {
  const projectId = parseId(req.params.id);
  if (!projectId) {
    return res.status(400).json({
      error: 'Некорректный идентификатор',
      code: 'VALIDATION_ERROR',
    });
  }

  const row = await getProjectRow(projectId);
  if (!row) return notFound(res);

  const isOwner = row.author_id === req.user?.id;
  const isAdmin = req.user?.role === 'admin';

  if (row.status === 'draft' && !isOwner && !isAdmin) {
    return notFound(res);
  }

  let projectRow = row;
  if (row.status === 'published' && !isOwner) {
    const updated = await pool.query(
      `UPDATE projects SET views_count = views_count + 1
       WHERE id = $1 RETURNING views_count`,
      [projectId],
    );
    projectRow = { ...row, views_count: updated.rows[0].views_count as number };
  }

  const [project] = await buildProjects([projectRow], req.user?.id ?? null);
  return res.json({ project });
});

router.post('/', authenticate, async (req: AuthRequest, res) => {
  const parsed = parseProjectPayload(req.body, false);
  if (!parsed.ok) {
    return res.status(400).json({ error: parsed.error, code: 'VALIDATION_ERROR' });
  }

  const data = parsed.data;
  const referenceError = await validateReferences(data);
  if (referenceError) {
    return res.status(400).json({ error: referenceError, code: 'VALIDATION_ERROR' });
  }

  const projectId = await withTransaction(async (client) => {
    const result = await client.query(
      `INSERT INTO projects
         (author_id, title, short_desc, description, cover_url,
          video_url, download_url, website_url, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING id`,
      [
        req.user!.id,
        data.title,
        data.short_desc ?? null,
        data.description ?? null,
        data.cover_url ?? null,
        data.video_url ?? null,
        data.download_url ?? null,
        data.website_url ?? null,
        data.status ?? 'draft',
      ],
    );

    const id = result.rows[0].id as number;
    await replaceScreenshots(client, id, data.screenshots ?? []);
    await replaceReferences(
      client,
      'project_categories',
      'category_id',
      id,
      data.category_ids ?? [],
    );
    await replaceReferences(
      client,
      'project_genres',
      'genre_id',
      id,
      data.genre_ids ?? [],
    );

    return id;
  });

  const row = await getProjectRow(projectId);
  const [project] = await buildProjects([row!], req.user!.id);
  return res.status(201).json({ project });
});

router.put('/:id', authenticate, async (req: AuthRequest, res) => {
  const projectId = parseId(req.params.id);
  if (!projectId) {
    return res.status(400).json({
      error: 'Некорректный идентификатор',
      code: 'VALIDATION_ERROR',
    });
  }

  const row = await getProjectRow(projectId);
  if (!row) return notFound(res);

  if (row.author_id !== req.user!.id) {
    return res.status(403).json({
      error: 'Можно редактировать только свои проекты',
      code: 'FORBIDDEN',
    });
  }

  const parsed = parseProjectPayload(req.body, true);
  if (!parsed.ok) {
    return res.status(400).json({ error: parsed.error, code: 'VALIDATION_ERROR' });
  }

  const data = parsed.data;
  const referenceError = await validateReferences(data);
  if (referenceError) {
    return res.status(400).json({ error: referenceError, code: 'VALIDATION_ERROR' });
  }

  await withTransaction(async (client) => {
    const updates: string[] = [];
    const values: unknown[] = [];

    const set = (column: string, value: unknown) => {
      values.push(value);
      updates.push(`${column} = $${values.length}`);
    };

    if (data.title !== undefined) set('title', data.title);
    if (data.short_desc !== undefined) set('short_desc', data.short_desc);
    if (data.description !== undefined) set('description', data.description);
    if (data.cover_url !== undefined) set('cover_url', data.cover_url);
    if (data.video_url !== undefined) set('video_url', data.video_url);
    if (data.download_url !== undefined) set('download_url', data.download_url);
    if (data.website_url !== undefined) set('website_url', data.website_url);
    if (data.status !== undefined) set('status', data.status);

    if (updates.length > 0) {
      values.push(projectId);
      await client.query(
        `UPDATE projects
         SET ${updates.join(', ')}, updated_at = CURRENT_TIMESTAMP
         WHERE id = $${values.length}`,
        values,
      );
    }

    if (data.screenshots !== undefined) {
      await replaceScreenshots(client, projectId, data.screenshots);
    }

    if (data.category_ids !== undefined) {
      await replaceReferences(
        client,
        'project_categories',
        'category_id',
        projectId,
        data.category_ids,
      );
    }

    if (data.genre_ids !== undefined) {
      await replaceReferences(
        client,
        'project_genres',
        'genre_id',
        projectId,
        data.genre_ids,
      );
    }
  });

  const updatedRow = await getProjectRow(projectId);
  const [project] = await buildProjects([updatedRow!], req.user!.id);
  return res.json({ project });
});

router.patch('/:id/status', authenticate, async (req: AuthRequest, res) => {
  const projectId = parseId(req.params.id);
  if (!projectId) {
    return res.status(400).json({
      error: 'Некорректный идентификатор',
      code: 'VALIDATION_ERROR',
    });
  }

  const status = req.body?.status;
  if (status !== 'draft' && status !== 'published') {
    return res.status(400).json({
      error: 'Статус должен быть draft или published',
      code: 'VALIDATION_ERROR',
    });
  }

  const row = await getProjectRow(projectId);
  if (!row) return notFound(res);

  if (row.author_id !== req.user!.id) {
    return res.status(403).json({
      error: 'Можно изменять только свои проекты',
      code: 'FORBIDDEN',
    });
  }

  await pool.query(
    `UPDATE projects SET status = $1, updated_at = CURRENT_TIMESTAMP
     WHERE id = $2`,
    [status, projectId],
  );

  const updatedRow = await getProjectRow(projectId);
  const [project] = await buildProjects([updatedRow!], req.user!.id);
  return res.json({ project });
});

router.post('/:id/like', authenticate, async (req: AuthRequest, res) => {
  const projectId = parseId(req.params.id);
  if (!projectId) {
    return res.status(400).json({
      error: 'Некорректный идентификатор',
      code: 'VALIDATION_ERROR',
    });
  }

  const result = await setLike(projectId, req.user!.id, true);
  if (!result) return notFound(res);

  return res.json(result);
});

router.delete('/:id/like', authenticate, async (req: AuthRequest, res) => {
  const projectId = parseId(req.params.id);
  if (!projectId) {
    return res.status(400).json({
      error: 'Некорректный идентификатор',
      code: 'VALIDATION_ERROR',
    });
  }

  const result = await setLike(projectId, req.user!.id, false);
  if (!result) return notFound(res);

  return res.json(result);
});

router.delete('/:id', authenticate, async (req: AuthRequest, res) => {
  const projectId = parseId(req.params.id);
  if (!projectId) {
    return res.status(400).json({
      error: 'Некорректный идентификатор',
      code: 'VALIDATION_ERROR',
    });
  }

  const row = await getProjectRow(projectId);
  if (!row) return notFound(res);

  const isOwner = row.author_id === req.user!.id;
  const isAdmin = req.user!.role === 'admin';

  if (!isOwner && !isAdmin) {
    return res.status(403).json({
      error: 'Недостаточно прав',
      code: 'FORBIDDEN',
    });
  }

  await pool.query('DELETE FROM projects WHERE id = $1', [projectId]);
  return res.json({ message: 'Проект удалён' });
});

export default router;
