/** Небольшие помощники валидации, общие для auth/profile/admin. */

export const USERNAME_MIN = 3;
export const USERNAME_MAX = 50;
export const EMAIL_MAX = 100;
export const PASSWORD_MIN = 6;
export const PASSWORD_MAX = 72;
export const BIO_MAX = 500;
export const LINK_NAME_MAX = 50;
export const LINK_URL_MAX = 255;
export const PROJECT_TITLE_MAX = 200;
export const PROJECT_SHORT_DESC_MAX = 500;
export const PROJECT_DESCRIPTION_MAX = 20000;
export const PROJECT_IMAGES_MAX = 10;
export const SEARCH_MAX = 100;
export const COMMENT_MAX = 2000;
export const DEVLOG_TITLE_MAX = 200;
export const DEVLOG_CONTENT_MAX = 20000;
export const DEVLOG_IMAGES_MAX = 5;

export const SUPPORTED_LANGUAGES = ['ru', 'en'] as const;
export type Language = (typeof SUPPORTED_LANGUAGES)[number];

export function isLanguage(value: unknown): value is Language {
  return typeof value === 'string' && SUPPORTED_LANGUAGES.includes(value as Language);
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/** Возвращает обрезанную строку или undefined, если значение не строка. */
export function asTrimmedString(value: unknown): string | undefined {
  return typeof value === 'string' ? value.trim() : undefined;
}

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

/** Разрешены абсолютные http(s)-ссылки и локальные пути загрузок. */
export function isValidLinkUrl(value: string): boolean {
  if (value.startsWith('/uploads/')) return true;

  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

/** Ссылки проекта (сайт, видео, загрузка) — только http(s). */
export function isValidHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

/** Путь к файлу, сохранённому нашим сервером в /uploads. */
export function isUploadPath(value: string): boolean {
  return /^\/uploads\/[A-Za-z0-9._-]+$/.test(value);
}

/** Массив положительных id или null, если элемент невалиден. */
export function parseIdList(value: unknown): number[] | null {
  if (!Array.isArray(value)) return null;

  const ids: number[] = [];

  for (const item of value) {
    const id = parseId(item as string | number);
    if (!id) return null;
    if (!ids.includes(id)) ids.push(id);
  }

  return ids;
}

export function parseId(value: unknown): number | null {
  if (typeof value !== 'string' && typeof value !== 'number') return null;

  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export function parsePositiveInt(
  value: unknown,
  fallback: number,
  max = Number.MAX_SAFE_INTEGER,
): number {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1) return fallback;
  return Math.min(parsed, max);
}
