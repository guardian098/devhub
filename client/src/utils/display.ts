import { resolveAssetUrl } from '../services/api';

/** Возвращает загруженный аватар или сгенерированную заглушку по имени. */
export function getAvatarUrl(
  avatarUrl: string | null | undefined,
  username: string,
): string {
  return (
    resolveAssetUrl(avatarUrl) ||
    `https://ui-avatars.com/api/?name=${encodeURIComponent(username)}&background=ff5a1f&color=ffffff`
  );
}

/** Даты из API приходят строками; показываем их в локали интерфейса. */
export function formatDate(value: string, locale: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

/** Дата и время — для комментариев и записей devlog. */
export function formatDateTime(value: string, locale: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
