import type { TFunction } from 'i18next';
import { ApiError } from '../services/api';

/** Коды API → ключи переводов; текст сервера не показываем. */
const API_ERROR_KEYS: Record<string, string> = {
  NETWORK_ERROR: 'common.errors.network',
  UNAUTHORIZED: 'common.errors.unauthorized',
  FORBIDDEN: 'common.errors.forbidden',
  NOT_FOUND: 'common.errors.notFound',
  BANNED: 'common.errors.banned',
  VALIDATION_ERROR: 'common.errors.validation',
  UPLOAD_ERROR: 'common.errors.upload',
  USER_EXISTS: 'common.errors.userExists',
  INVALID_CREDENTIALS: 'login.errors.invalidCredentials',
  CANNOT_BAN_SELF: 'admin.errors.cannotBanSelf',
  CANNOT_BAN_ADMIN: 'admin.errors.cannotBanAdmin',
};

/** Локализованное сообщение об ошибке; fallback — контекстный ключ экрана. */
export function getApiErrorMessage(
  error: unknown,
  t: TFunction,
  fallbackKey: string,
): string {
  if (error instanceof ApiError && error.code) {
    const key = API_ERROR_KEYS[error.code];
    if (key) return t(key);
  }

  return t(fallbackKey);
}
