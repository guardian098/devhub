import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { adminAPI, type AdminUser } from '../../api/admin';
import { useAuth } from '../../context/AuthContext';
import { useConfirm } from '../../context/ConfirmContext';
import { getApiErrorMessage } from '../../utils/errors';
import { getAvatarUrl } from '../../utils/display';
import Icon from '../../components/Icon/Icon';
import './AdminUsersPage.css';

const PAGE_SIZE = 20;

function avatarFor(user: AdminUser): string {
  return getAvatarUrl(user.avatar_url, user.username);
}

function AdminUsersPage() {
  const { t } = useTranslation();
  const { user: currentUser } = useAuth();
  const confirm = useConfirm();

  const [users, setUsers] = useState<AdminUser[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [pendingId, setPendingId] = useState<number | null>(null);
  const [requestId, setRequestId] = useState(0);

  useEffect(() => {
    let cancelled = false;

    adminAPI
      .listUsers({ search, page, limit: PAGE_SIZE })
      .then((data) => {
        if (cancelled) return;
        setUsers(data.users);
        setTotal(data.total);
        setError('');
      })
      .catch((err) => {
        if (cancelled) return;
        setError(getApiErrorMessage(err, t, 'admin.loadError'));
        setUsers([]);
        setTotal(0);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [search, page, requestId, t]);

  const handleSearch = (event: React.FormEvent) => {
    event.preventDefault();
    setSearch(searchInput.trim());
    setPage(1);
    setIsLoading(true);
    setRequestId((current) => current + 1);
  };

  const goToPage = (nextPage: number) => {
    setPage(nextPage);
    setIsLoading(true);
    setRequestId((current) => current + 1);
  };

  const handleToggleBan = async (target: AdminUser) => {
    const nextBanned = !target.is_banned;
    const confirmMessage = t(
      nextBanned ? 'admin.confirmBan' : 'admin.confirmUnban',
      { username: target.username },
    );

    const confirmed = await confirm({
      message: confirmMessage,
      confirmLabel: t(nextBanned ? 'admin.ban' : 'admin.unban'),
      danger: nextBanned,
    });
    if (!confirmed) return;

    setPendingId(target.id);
    setError('');

    try {
      await adminAPI.setBan(target.id, nextBanned);
      setIsLoading(true);
      setRequestId((current) => current + 1);
    } catch (err) {
      setError(getApiErrorMessage(err, t, 'admin.actionError'));
    } finally {
      setPendingId(null);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="page admin-page">
      <div className="wrap">
        <header className="page-head">
          <div className="page-head__main">
            <span className="kicker">{t('admin.kicker')}</span>
            <h1>{t('admin.title')}</h1>
            <p className="page-head__note">{t('admin.subtitle')}</p>
          </div>
          <Link to="/" className="btn btn--ghost btn--sm">
            <Icon name="arrow-left" />
            {t('admin.backToHome')}
          </Link>
        </header>

        <div className="admin-toolbar">
          <form className="admin-toolbar__form" onSubmit={handleSearch}>
            <div className="admin-toolbar__field">
              <Icon name="search" />
              <input
                type="search"
                placeholder={t('admin.searchPlaceholder')}
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                aria-label={t('admin.searchPlaceholder')}
              />
            </div>
            <button type="submit" className="btn btn--dark btn--sm">
              <Icon name="search" />
              {t('admin.search')}
            </button>
          </form>

          <div className="admin-toolbar__meta mono">
            <span className="status-dot status-dot--green" />
            {t('admin.total', { total })}
          </div>
        </div>

        {error && (
          <p className="form-error admin-page__error" role="alert">
            {error}
          </p>
        )}

        <div className="admin-table-wrap">
          {isLoading ? (
            <div className="state">
              <span className="status-dot" />
              <p>{t('common.loading')}</p>
            </div>
          ) : users.length === 0 ? (
            <div className="state">
              <Icon name="users" />
              <p>{t('admin.noUsers')}</p>
            </div>
          ) : (
            <table className="admin-table">
              <thead>
                <tr>
                  <th>{t('admin.user')}</th>
                  <th>{t('admin.role')}</th>
                  <th>{t('admin.projects')}</th>
                  <th>{t('admin.comments')}</th>
                  <th>{t('admin.status')}</th>
                  <th>{t('admin.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => {
                  const isSelf = currentUser?.id === user.id;
                  const isAdmin = user.role === 'admin';
                  const canModerate = !isSelf && !isAdmin;

                  return (
                    <tr key={user.id}>
                      <td data-label={t('admin.user')}>
                        <div className="admin-user">
                          <img
                            src={avatarFor(user)}
                            alt={user.username}
                            className="admin-user__avatar"
                          />
                          <div className="admin-user__info">
                            <span className="admin-user__name">{user.username}</span>
                            <span className="admin-user__email">{user.email}</span>
                          </div>
                        </div>
                      </td>
                      <td data-label={t('admin.role')}>
                        <span className={`badge ${isAdmin ? 'badge--accent' : ''}`}>
                          {isAdmin ? t('admin.roleAdmin') : t('admin.roleUser')}
                        </span>
                      </td>
                      <td data-label={t('admin.projects')} className="admin-table__num">
                        {user.projects_count}
                      </td>
                      <td data-label={t('admin.comments')} className="admin-table__num">
                        {user.comments_count}
                      </td>
                      <td data-label={t('admin.status')}>
                        <span
                          className={`badge ${
                            user.is_banned ? 'badge--danger' : 'badge--green'
                          }`}
                        >
                          <i
                            className={`status-dot ${
                              user.is_banned ? 'status-dot--danger' : 'status-dot--green'
                            }`}
                          />
                          {user.is_banned ? t('admin.banned') : t('admin.active')}
                        </span>
                      </td>
                      <td data-label={t('admin.actions')}>
                        {isSelf ? (
                          <span className="admin-table__hint mono">{t('admin.you')}</span>
                        ) : !canModerate ? (
                          <span className="admin-table__hint mono">
                            {t('admin.protected')}
                          </span>
                        ) : (
                          <button
                            type="button"
                            className={`btn btn--sm ${
                              user.is_banned ? 'btn--ghost' : 'btn--danger'
                            }`}
                            onClick={() => handleToggleBan(user)}
                            disabled={pendingId === user.id}
                          >
                            <Icon name={user.is_banned ? 'check' : 'ban'} />
                            {user.is_banned ? t('admin.unban') : t('admin.ban')}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        <div className="admin-pager">
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() => goToPage(page - 1)}
            disabled={page <= 1 || isLoading}
          >
            <Icon name="arrow-left" />
            {t('admin.prev')}
          </button>
          <span className="admin-pager__info mono">
            {t('admin.page', { page, total: totalPages })}
          </span>
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() => goToPage(page + 1)}
            disabled={page >= totalPages || isLoading}
          >
            {t('admin.next')}
            <Icon name="arrow-right" />
          </button>
        </div>
      </div>
    </div>
  );
}

export default AdminUsersPage;
