import { pool } from '../config/db';

export type ProjectStatus = 'draft' | 'published';

export interface ProjectRow {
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
  created_at: Date;
  updated_at: Date;
  author_username: string;
  author_avatar_url: string | null;
}

export interface CategoryRef {
  id: number;
  name: string;
}

export interface ProjectScreenshot {
  id: number;
  url: string;
  order_index: number;
}

export interface ProjectDto {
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
  created_at: Date;
  updated_at: Date;
  author: {
    id: number;
    username: string;
    avatar_url: string | null;
  };
  categories: CategoryRef[];
  genres: CategoryRef[];
  screenshots: ProjectScreenshot[];
  is_liked: boolean;
}

/** Общий SELECT проекта вместе с автором. */
export const PROJECT_SELECT = `
  SELECT p.id, p.author_id, p.title, p.short_desc, p.description,
         p.cover_url, p.video_url, p.download_url, p.website_url,
         p.status, p.likes_count, p.views_count, p.created_at, p.updated_at,
         u.username AS author_username, u.avatar_url AS author_avatar_url
  FROM projects p
  JOIN users u ON u.id = p.author_id
`;

export async function getProjectRow(id: number): Promise<ProjectRow | null> {
  const result = await pool.query(`${PROJECT_SELECT} WHERE p.id = $1`, [id]);
  return (result.rows[0] as ProjectRow | undefined) ?? null;
}

async function getRelationRows<T extends { project_id: number }>(
  sql: string,
  projectIds: number[],
): Promise<T[]> {
  if (projectIds.length === 0) return [];
  const result = await pool.query(sql, [projectIds]);
  return result.rows as T[];
}

/** Догружает автора, категории, жанры, скриншоты и лайк без запроса на проект. */
export async function buildProjects(
  rows: ProjectRow[],
  viewerId?: number | null,
): Promise<ProjectDto[]> {
  if (rows.length === 0) return [];

  const ids = rows.map((row) => row.id);

  const [categoryRows, genreRows, screenshotRows, likedRows] = await Promise.all([
    getRelationRows<{ project_id: number; id: number; name: string }>(
      `SELECT pc.project_id, c.id, c.name
       FROM project_categories pc
       JOIN categories c ON c.id = pc.category_id
       WHERE pc.project_id = ANY($1::int[])
       ORDER BY c.name`,
      ids,
    ),
    getRelationRows<{ project_id: number; id: number; name: string }>(
      `SELECT pg.project_id, g.id, g.name
       FROM project_genres pg
       JOIN genres g ON g.id = pg.genre_id
       WHERE pg.project_id = ANY($1::int[])
       ORDER BY g.name`,
      ids,
    ),
    getRelationRows<ProjectScreenshot & { project_id: number }>(
      `SELECT id, project_id, url, order_index
       FROM project_screenshots
       WHERE project_id = ANY($1::int[])
       ORDER BY project_id, order_index, id`,
      ids,
    ),
    viewerId
      ? pool
          .query<{ project_id: number }>(
            `SELECT project_id FROM project_likes
             WHERE user_id = $1 AND project_id = ANY($2::int[])`,
            [viewerId, ids],
          )
          .then((result) => result.rows)
      : Promise.resolve([]),
  ]);

  const categoriesByProject = new Map<number, CategoryRef[]>();
  for (const row of categoryRows) {
    const list = categoriesByProject.get(row.project_id) ?? [];
    list.push({ id: row.id, name: row.name });
    categoriesByProject.set(row.project_id, list);
  }

  const genresByProject = new Map<number, CategoryRef[]>();
  for (const row of genreRows) {
    const list = genresByProject.get(row.project_id) ?? [];
    list.push({ id: row.id, name: row.name });
    genresByProject.set(row.project_id, list);
  }

  const screenshotsByProject = new Map<number, ProjectScreenshot[]>();
  for (const row of screenshotRows) {
    const list = screenshotsByProject.get(row.project_id) ?? [];
    list.push({ id: row.id, url: row.url, order_index: row.order_index });
    screenshotsByProject.set(row.project_id, list);
  }

  const likedIds = new Set(likedRows.map((row) => row.project_id));

  return rows.map((row) => ({
    id: row.id,
    author_id: row.author_id,
    title: row.title,
    short_desc: row.short_desc,
    description: row.description,
    cover_url: row.cover_url,
    video_url: row.video_url,
    download_url: row.download_url,
    website_url: row.website_url,
    status: row.status,
    likes_count: row.likes_count,
    views_count: row.views_count,
    created_at: row.created_at,
    updated_at: row.updated_at,
    author: {
      id: row.author_id,
      username: row.author_username,
      avatar_url: row.author_avatar_url,
    },
    categories: categoriesByProject.get(row.id) ?? [],
    genres: genresByProject.get(row.id) ?? [],
    screenshots: screenshotsByProject.get(row.id) ?? [],
    is_liked: likedIds.has(row.id),
  }));
}

/** Возвращает идентификаторы справочника, которых нет в БД. */
export async function findMissingReferenceIds(
  table: 'categories' | 'genres',
  ids: number[],
): Promise<number[]> {
  if (ids.length === 0) return [];

  const result = await pool.query(
    `SELECT id FROM ${table} WHERE id = ANY($1::int[])`,
    [ids],
  );
  const found = new Set(result.rows.map((row: { id: number }) => row.id));

  return ids.filter((id) => !found.has(id));
}
