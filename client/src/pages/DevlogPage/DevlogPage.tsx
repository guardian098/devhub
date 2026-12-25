import { useEffect, useState, type FormEvent } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { projectsAPI } from '../../api/projects';
import { devlogsAPI } from '../../api/devlogs';
import { resolveAssetUrl } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useConfirm } from '../../context/ConfirmContext';
import { formatDateTime } from '../../utils/display';
import { getApiErrorMessage } from '../../utils/errors';
import type { Devlog, DevlogInput, DevlogStatus, Project } from '../../types/models';
import Icon from '../../components/Icon/Icon';
import './DevlogPage.css';

const DEVLOG_IMAGES_MAX = 5;

interface DevlogPageState {
  projectId: number;
  project: Project | null;
  devlogs: Devlog[];
  error: string;
  loaded: boolean;
}

interface EditorState {
  projectId: number;
  devlogId: number | null;
  title: string;
  content: string;
  images: string[];
}

/** Закреплённые записи сверху, затем по дате публикации или создания. */
function sortDevlogs(entries: Devlog[]): Devlog[] {
  return [...entries].sort((a, b) => {
    if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1;

    const aTime = new Date(a.published_at ?? a.created_at).getTime();
    const bTime = new Date(b.published_at ?? b.created_at).getTime();

    return bTime - aTime || b.id - a.id;
  });
}

function DevlogPage() {
  const { t, i18n } = useTranslation();
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const confirm = useConfirm();

  const projectId = Number(id);
  const isValidId = Number.isInteger(projectId) && projectId > 0;

  const [state, setState] = useState<DevlogPageState | null>(null);
  const [editor, setEditor] = useState<EditorState | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [pendingId, setPendingId] = useState<number | null>(null);
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    if (!isValidId) return;

    const controller = new AbortController();

    Promise.all([
      projectsAPI.get(projectId, controller.signal),
      devlogsAPI.list(projectId, controller.signal),
    ])
      .then(([projectData, devlogData]) => {
        if (controller.signal.aborted) return;
        setState({
          projectId,
          project: projectData.project,
          devlogs: devlogData.devlogs,
          error: '',
          loaded: true,
        });
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setState({
          projectId,
          project: null,
          devlogs: [],
          error: getApiErrorMessage(err, t, 'devlog.loadError'),
          loaded: true,
        });
      });

    return () => controller.abort();
  }, [projectId, isValidId, t, user?.id]);

  const isCurrent = state?.projectId === projectId;
  const isLoading = isValidId && !isCurrent;
  const project = isCurrent ? state.project : null;
  const devlogs = isCurrent ? state.devlogs : [];
  const loadError = isCurrent ? state.error : '';

  const activeEditor = editor?.projectId === projectId ? editor : null;
  const isAuthor = !!user && !!project && user.id === project.author_id;
  const isAdmin = user?.role === 'admin';
  const canModerate = isAuthor || isAdmin;

  const drafts = sortDevlogs(devlogs.filter((entry) => entry.status === 'draft'));
  const published = sortDevlogs(
    devlogs.filter((entry) => entry.status === 'published'),
  );

  const applyDevlog = (devlog: Devlog) => {
    setState((current) => {
      if (!current || current.projectId !== projectId) return current;

      return {
        ...current,
        devlogs: sortDevlogs([
          ...current.devlogs.filter((item) => item.id !== devlog.id),
          devlog,
        ]),
      };
    });
  };

  const openCreate = () => {
    setEditor({
      projectId,
      devlogId: null,
      title: '',
      content: '',
      images: [],
    });
    setActionError('');
  };

  const openEdit = (entry: Devlog) => {
    setEditor({
      projectId,
      devlogId: entry.id,
      title: entry.title,
      content: entry.content,
      images: entry.images.map((image) => image.url),
    });
    setActionError('');
  };

  const closeEditor = () => {
    if (isSaving || isUploading) return;
    setEditor(null);
    setActionError('');
  };

  const handleSave = async (mode: 'save' | 'publish') => {
    if (!activeEditor || !isAuthor || isSaving) return;

    const title = activeEditor.title.trim();
    const content = activeEditor.content.trim();

    if (!title) {
      setActionError(t('devlog.titleRequired'));
      return;
    }

    if (!content) {
      setActionError(t('devlog.contentRequired'));
      return;
    }

    const input: DevlogInput = {
      title,
      content,
      images: activeEditor.images,
    };

    setIsSaving(true);
    setActionError('');

    try {
      let devlog: Devlog;

      if (activeEditor.devlogId !== null) {
        devlog = (
          await devlogsAPI.update(projectId, activeEditor.devlogId, input)
        ).devlog;
      } else {
        devlog = (await devlogsAPI.create(projectId, input)).devlog;
      }

      if (mode === 'publish' && devlog.status !== 'published') {
        devlog = (
          await devlogsAPI.setStatus(projectId, devlog.id, 'published')
        ).devlog;
      }

      applyDevlog(devlog);
      setEditor(null);
    } catch (err) {
      setActionError(getApiErrorMessage(err, t, 'devlog.saveError'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    void handleSave('save');
  };

  const handleUploadImages = async (files: FileList | null) => {
    if (!files || files.length === 0 || !activeEditor || isUploading) return;

    const remaining = DEVLOG_IMAGES_MAX - activeEditor.images.length;
    if (remaining <= 0) {
      setActionError(t('devlog.imagesLimit', { max: DEVLOG_IMAGES_MAX }));
      return;
    }

    const selected = Array.from(files).slice(0, remaining);

    setIsUploading(true);
    setActionError('');

    try {
      const data = await devlogsAPI.uploadImages(selected);
      const uploaded = data.images
        .map((image) => image.url)
        .filter((url) => !activeEditor.images.includes(url));

      setEditor((current) =>
        current && current.projectId === projectId
          ? {
              ...current,
              images: [...current.images, ...uploaded].slice(
                0,
                DEVLOG_IMAGES_MAX,
              ),
            }
          : current,
      );
    } catch (err) {
      setActionError(
        getApiErrorMessage(err, t, 'devlog.uploadError'),
      );
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemoveImage = (url: string) => {
    if (isUploading || isSaving) return;
    setEditor((current) =>
      current && current.projectId === projectId
        ? { ...current, images: current.images.filter((item) => item !== url) }
        : current,
    );
  };

  const handleToggleStatus = async (entry: Devlog) => {
    if (!isAuthor || pendingId !== null) return;

    const nextStatus: DevlogStatus =
      entry.status === 'published' ? 'draft' : 'published';

    setPendingId(entry.id);
    setActionError('');

    try {
      const data = await devlogsAPI.setStatus(
        projectId,
        entry.id,
        nextStatus,
      );
      applyDevlog(data.devlog);
    } catch (err) {
      setActionError(
        getApiErrorMessage(err, t, 'devlog.statusError'),
      );
    } finally {
      setPendingId(null);
    }
  };

  const handleTogglePin = async (entry: Devlog) => {
    if (!isAuthor || pendingId !== null) return;

    setPendingId(entry.id);
    setActionError('');

    try {
      const data = await devlogsAPI.setPinned(
        projectId,
        entry.id,
        !entry.is_pinned,
      );

      setState((current) => {
        if (!current || current.projectId !== projectId) return current;

        const updated = current.devlogs.map((item) => {
          if (item.id === data.devlog.id) return data.devlog;
          if (data.devlog.is_pinned && item.is_pinned) {
            return { ...item, is_pinned: false };
          }
          return item;
        });

        return { ...current, devlogs: sortDevlogs(updated) };
      });
    } catch (err) {
      setActionError(
        getApiErrorMessage(err, t, 'devlog.pinError'),
      );
    } finally {
      setPendingId(null);
    }
  };

  const handleDelete = async (entry: Devlog) => {
    if (!canModerate || pendingId !== null) return;
    const confirmed = await confirm({
      message: t('devlog.confirmDelete', { title: entry.title }),
      danger: true,
    });
    if (!confirmed) return;

    setPendingId(entry.id);
    setActionError('');

    try {
      await devlogsAPI.remove(projectId, entry.id);

      setState((current) => {
        if (!current || current.projectId !== projectId) return current;

        return {
          ...current,
          devlogs: current.devlogs.filter((item) => item.id !== entry.id),
        };
      });

      if (activeEditor?.devlogId === entry.id) setEditor(null);
    } catch (err) {
      setActionError(
        getApiErrorMessage(err, t, 'devlog.deleteError'),
      );
    } finally {
      setPendingId(null);
    }
  };

  const renderEntry = (entry: Devlog) => {
    const isPending = pendingId === entry.id;
    const date =
      entry.status === 'published'
        ? t('devlog.publishedAt', {
            date: formatDateTime(
              entry.published_at ?? entry.created_at,
              i18n.language,
            ),
          })
        : t('devlog.createdAt', {
            date: formatDateTime(entry.created_at, i18n.language),
          });

    return (
      <article
        key={entry.id}
        className={`devlog__entry ${entry.is_pinned ? 'pinned' : ''}`}
      >
        <div className="devlog__entry-top">
          <div className="devlog__entry-heading">
            <h2 className="devlog__entry-title">{entry.title}</h2>
            <span className="devlog__entry-date">{date}</span>
          </div>

          <div className="devlog__badges">
            {entry.is_pinned && (
              <span className="badge badge--accent">
                <Icon name="pin" />
                {t('devlog.pinned')}
              </span>
            )}
            {entry.status === 'draft' && (
              <span className="badge">
                {t('devlog.draftBadge')}
              </span>
            )}
          </div>
        </div>

        {entry.images.length > 0 && (
          <div
            className={`devlog__entry-images ${
              entry.images.length === 1 ? 'devlog__entry-images--single' : ''
            }`}
          >
            {entry.images.map((image, index) => {
              const src = resolveAssetUrl(image.url);
              if (!src) return null;

              return (
                <img
                  key={image.id}
                  src={src}
                  alt={`${entry.title} — ${t('devlog.image')} ${index + 1}`}
                  className="devlog__entry-image"
                />
              );
            })}
          </div>
        )}

        <div className="devlog__entry-content">{entry.content}</div>

        {canModerate && (
          <div className="devlog__entry-actions">
            {isAuthor && (
              <button
                type="button"
                className="devlog__action"
                onClick={() => openEdit(entry)}
                disabled={isPending}
              >
                {t('common.edit')}
              </button>
            )}

            {isAuthor && entry.status === 'published' && (
              <button
                type="button"
                className="devlog__action"
                onClick={() => handleTogglePin(entry)}
                disabled={isPending}
              >
                {entry.is_pinned ? t('devlog.unpin') : t('devlog.pin')}
              </button>
            )}

            {isAuthor && (
              <button
                type="button"
                className="devlog__action"
                onClick={() => handleToggleStatus(entry)}
                disabled={isPending}
              >
                {entry.status === 'draft'
                  ? t('devlog.publish')
                  : t('devlog.unpublish')}
              </button>
            )}

            <button
              type="button"
              className="devlog__action devlog__action--danger"
              onClick={() => handleDelete(entry)}
              disabled={isPending}
            >
              {isPending ? t('common.loading') : t('common.delete')}
            </button>
          </div>
        )}
      </article>
    );
  };

  if (isLoading) {
    return (
      <div className="page devlog-page">
        <div className="wrap">
          <div className="state">
            <span className="status-dot" />
            <p>{t('common.loading')}</p>
          </div>
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="page devlog-page">
        <div className="wrap">
          <div className="state state--error">
            <Icon name="alert-triangle" />
            <strong>{t('devlog.projectNotFound')}</strong>
            <p>{loadError || t('devlog.projectNotFound')}</p>
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => navigate('/')}>
              <Icon name="arrow-left" />
              {t('project.backToHome')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page devlog-page">
      <div className="wrap">
        <button
          className="devlog__back-btn"
          onClick={() => navigate(`/project/${project.id}`)}
        >
          <Icon name="arrow-left" />
          {t('devlog.backToProject')}
        </button>

        <header className="page-head devlog__header">
          <div className="page-head__main">
            <span className="kicker">{t('devlog.kicker')}</span>
            <h1>{t('devlog.title', { title: project.title })}</h1>
            <p className="page-head__note">
              {t('devlog.count', { count: published.length })}
            </p>
          </div>

          {isAuthor && !activeEditor && (
            <button
              type="button"
              className="btn btn--primary"
              onClick={openCreate}
            >
              <Icon name="plus" />
              {t('devlog.writeEntry')}
            </button>
          )}
        </header>

        {actionError && <p className="form-error devlog__error">{actionError}</p>}

        <div className="devlog__content">
          {activeEditor && (
            <form className="devlog__editor panel" onSubmit={handleSubmit}>
              <div className="panel__head">
                <h3>
                  {activeEditor.devlogId === null
                    ? t('devlog.newEntry')
                    : t('devlog.editEntry')}
                </h3>
              </div>

              <div className="devlog__editor-fields">
                <label className="field">
                  <span>{t('devlog.entryTitle')}</span>
                  <input
                    type="text"
                    value={activeEditor.title}
                    maxLength={200}
                    placeholder={t('devlog.entryTitle')}
                    onChange={(event) =>
                      setEditor({ ...activeEditor, title: event.target.value })
                    }
                  />
                </label>

                <label className="field">
                  <span>{t('devlog.entryContent')}</span>
                  <textarea
                    value={activeEditor.content}
                    maxLength={20000}
                    rows={10}
                    placeholder={t('devlog.entryContent')}
                    onChange={(event) =>
                      setEditor({ ...activeEditor, content: event.target.value })
                    }
                  />
                </label>
              </div>

            <div className="devlog__editor-images">
              {activeEditor.images.length > 0 && (
                <div className="devlog__editor-grid">
                  {activeEditor.images.map((url, index) => (
                    <div className="devlog__editor-thumb" key={url}>
                      <img
                        src={resolveAssetUrl(url)}
                        alt={`${t('devlog.image')} ${index + 1}`}
                      />
                      <button
                        type="button"
                        className="devlog__thumb-remove"
                        disabled={isUploading || isSaving}
                        aria-label={t('devlog.removeImage')}
                        onClick={() => handleRemoveImage(url)}
                      >
                        <Icon name="x" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="devlog__editor-image-actions">
                {activeEditor.images.length < DEVLOG_IMAGES_MAX && (
                  <label className="devlog__file-btn">
                    <Icon name="image-plus" />
                    {isUploading
                      ? t('common.loading')
                      : activeEditor.images.length === 0
                        ? t('devlog.uploadImages')
                        : t('devlog.addMoreImages')}
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      hidden
                      disabled={isUploading || isSaving}
                      onChange={(event) => {
                        void handleUploadImages(event.target.files);
                        event.target.value = '';
                      }}
                    />
                  </label>
                )}

                <span className="devlog__images-count">
                  {t('devlog.imagesCount', {
                    count: activeEditor.images.length,
                    max: DEVLOG_IMAGES_MAX,
                  })}
                </span>
              </div>
            </div>

            <div className="devlog__editor-actions">
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={closeEditor}
                disabled={isSaving || isUploading}
              >
                {t('common.cancel')}
              </button>

              <button
                type="submit"
                className="btn btn--ghost btn--sm"
                disabled={isSaving || isUploading}
              >
                {isSaving
                  ? t('common.saving')
                  : activeEditor.devlogId === null
                    ? t('devlog.saveDraft')
                    : t('devlog.saveChanges')}
              </button>

              {(activeEditor.devlogId === null ||
                devlogs.find((entry) => entry.id === activeEditor.devlogId)
                  ?.status === 'draft') && (
                <button
                  type="button"
                  className="btn btn--primary btn--sm"
                  disabled={isSaving || isUploading}
                  onClick={() => void handleSave('publish')}
                >
                  <Icon name="send" />
                  {isSaving ? t('common.saving') : t('devlog.publish')}
                </button>
              )}
            </div>
          </form>
        )}

        {canModerate && drafts.length > 0 && (
          <section className="devlog__section">
            <div className="section-head">
              <h2 className="devlog__section-title">
                {t('devlog.drafts')} ({drafts.length})
              </h2>
            </div>
            <div className="devlog__list">{drafts.map(renderEntry)}</div>
          </section>
        )}

        <section className="devlog__section">
          <div className="section-head">
            <h2 className="devlog__section-title">{t('devlog.published')}</h2>
          </div>

          {published.length === 0 ? (
            <div className="state">
              <Icon name="book-open" />
              <p>
                {devlogs.length > 0 && canModerate
                  ? t('devlog.emptyPublished')
                  : t('devlog.empty')}
              </p>
            </div>
          ) : (
            <div className="devlog__list">{published.map(renderEntry)}</div>
          )}
        </section>
      </div>
      </div>
    </div>
  );
}

export default DevlogPage;
