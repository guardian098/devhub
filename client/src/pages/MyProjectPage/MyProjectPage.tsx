import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { projectsAPI } from '../../api/projects';
import { resolveAssetUrl } from '../../services/api';
import type {
  Project,
  ProjectInput,
  ProjectLikeState,
  ProjectMeta,
  ProjectStatus,
} from '../../types/models';
import { getApiErrorMessage } from '../../utils/errors';
import { useConfirm } from '../../context/ConfirmContext';
import ProjectCard from '../../components/ProjectCard/ProjectCard';
import ProjectCover from '../../components/ProjectCover/ProjectCover';
import Icon from '../../components/Icon/Icon';
import './MyProjectPage.css';

const MAX_SCREENSHOTS = 10;

interface ProjectFormState {
  title: string;
  short_desc: string;
  description: string;
  cover_url: string;
  screenshots: string[];
  video_url: string;
  download_url: string;
  website_url: string;
  category_ids: number[];
  genre_ids: number[];
  status: ProjectStatus;
}

const emptyForm: ProjectFormState = {
  title: '',
  short_desc: '',
  description: '',
  cover_url: '',
  screenshots: [],
  video_url: '',
  download_url: '',
  website_url: '',
  category_ids: [],
  genre_ids: [],
  status: 'draft',
};

function toFormState(project: Project): ProjectFormState {
  return {
    title: project.title,
    short_desc: project.short_desc ?? '',
    description: project.description ?? '',
    cover_url: project.cover_url ?? '',
    screenshots: project.screenshots.map((screenshot) => screenshot.url),
    video_url: project.video_url ?? '',
    download_url: project.download_url ?? '',
    website_url: project.website_url ?? '',
    category_ids: project.categories.map((category) => category.id),
    genre_ids: project.genres.map((genre) => genre.id),
    status: project.status,
  };
}

function MyProjectPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const confirm = useConfirm();
  const [searchParams] = useSearchParams();

  const [projects, setProjects] = useState<Project[]>([]);
  const [meta, setMeta] = useState<ProjectMeta>({ categories: [], genres: [] });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const [viewMode, setViewMode] = useState<'list' | 'edit'>('list');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<ProjectFormState | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [pendingId, setPendingId] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;

    Promise.all([projectsAPI.mine(), projectsAPI.meta()])
      .then(([mine, metaData]) => {
        if (cancelled) return;
        setProjects(mine.projects);
        setMeta(metaData);
        setError('');

        const editParam = searchParams.get('edit');
        if (!editParam) return;

        const project = mine.projects.find((item) => item.id === Number(editParam));
        if (project) {
          setForm(toFormState(project));
          setEditingId(project.id);
          setViewMode('edit');
        }

        navigate('/my-projects', { replace: true });
      })
      .catch((err) => {
        if (cancelled) return;
        setError(getApiErrorMessage(err, t, 'myProjects.loadError'));
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [t, searchParams, navigate]);

  const handleLikeChange = (projectId: number, state: ProjectLikeState) => {
    setProjects((current) =>
      current.map((project) =>
        project.id === projectId
          ? {
              ...project,
              likes_count: state.likes_count,
              is_liked: state.is_liked,
            }
          : project,
      ),
    );
  };

  const openCreate = () => {
    setForm({ ...emptyForm, screenshots: [], category_ids: [], genre_ids: [] });
    setEditingId(null);
    setViewMode('edit');
    setError('');
  };  const openEdit = (project: Project) => {
    setForm(toFormState(project));
    setEditingId(project.id);
    setViewMode('edit');
    setError('');
  };

  const closeEditor = () => {
    setForm(null);
    setEditingId(null);
    setViewMode('list');
  };

  const buildInput = (status: ProjectStatus): ProjectInput | null => {
    if (!form) return null;
    return {
      title: form.title.trim(),
      short_desc: form.short_desc.trim() || null,
      description: form.description.trim() || null,
      cover_url: form.cover_url || null,
      screenshots: form.screenshots,
      video_url: form.video_url.trim() || null,
      download_url: form.download_url.trim() || null,
      website_url: form.website_url.trim() || null,
      category_ids: form.category_ids,
      genre_ids: form.genre_ids,
      status,
    };
  };

  const saveProject = async (status: ProjectStatus) => {
    if (!form) return;

    if (!form.title.trim()) {
      setError(t('myProjects.titleRequired'));
      return;
    }

    const input = buildInput(status);
    if (!input) return;

    setIsSaving(true);
    setError('');

    try {
      if (editingId) {
        const data = await projectsAPI.update(editingId, input);
        setProjects((current) => [
          data.project,
          ...current.filter((project) => project.id !== editingId),
        ]);
      } else {
        const data = await projectsAPI.create(input);
        setProjects((current) => [data.project, ...current]);
      }
      closeEditor();
    } catch (err) {
      setError(getApiErrorMessage(err, t, 'myProjects.saveError'));
    } finally {
      setIsSaving(false);
    }
  };

  const toggleStatus = async (project: Project) => {
    const nextStatus: ProjectStatus =
      project.status === 'draft' ? 'published' : 'draft';

    setPendingId(project.id);
    setError('');

    try {
      const data = await projectsAPI.setStatus(project.id, nextStatus);
      setProjects((current) =>
        current.map((item) => (item.id === project.id ? data.project : item)),
      );
    } catch (err) {
      setError(getApiErrorMessage(err, t, 'myProjects.statusError'));
    } finally {
      setPendingId(null);
    }
  };

  const deleteProject = async (project: Project) => {
    const confirmed = await confirm({
      message: t('myProjects.confirmDelete', { title: project.title }),
      danger: true,
    });
    if (!confirmed) return;

    setPendingId(project.id);
    setError('');

    try {
      await projectsAPI.remove(project.id);
      setProjects((current) => current.filter((item) => item.id !== project.id));
      if (editingId === project.id) closeEditor();
    } catch (err) {
      setError(getApiErrorMessage(err, t, 'myProjects.deleteError'));
    } finally {
      setPendingId(null);
    }
  };

  const uploadFiles = async (
    files: FileList | null,
    target: 'cover' | 'screenshots',
  ) => {
    if (!files || files.length === 0 || !form) return;

    const list = Array.from(files);

    if (target === 'screenshots' && form.screenshots.length + list.length > MAX_SCREENSHOTS) {
      setError(t('myProjects.maxScreenshots', { max: MAX_SCREENSHOTS }));
      return;
    }

    setIsUploading(true);
    setError('');

    try {
      const data = await projectsAPI.uploadImages(list);

      setForm((current) => {
        if (!current) return current;

        if (target === 'cover') {
          return { ...current, cover_url: data.images[0]?.url ?? current.cover_url };
        }

        return {
          ...current,
          screenshots: [
            ...current.screenshots,
            ...data.images.map((image) => image.url),
          ].slice(0, MAX_SCREENSHOTS),
        };
      });
    } catch (err) {
      setError(getApiErrorMessage(err, t, 'myProjects.uploadError'));
    } finally {
      setIsUploading(false);
    }
  };

  const toggleReference = (
    field: 'category_ids' | 'genre_ids',
    id: number,
  ) => {
    setForm((current) => {
      if (!current) return current;
      const selected = current[field];

      return {
        ...current,
        [field]: selected.includes(id)
          ? selected.filter((item) => item !== id)
          : [...selected, id],
      };
    });
  };

  if (viewMode === 'edit' && form) {
    return (
      <div className="page project-edit-page">
        <div className="wrap">
          <header className="page-head project-edit__header">
            <div className="page-head__main">
              <span className="kicker">{t('myProjects.editorKicker')}</span>
              <h1>
                {editingId ? t('myProjects.edit') : t('myProjects.create')}
              </h1>
              <p className="page-head__note">
                {form.status === 'draft' ? t('myProjects.statusDraft') : t('myProjects.statusPublished')}
              </p>
            </div>
            <div className="project-edit__actions">
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={closeEditor}
                disabled={isSaving}
              >
                <Icon name="arrow-left" />
                {t('common.cancel')}
              </button>
              <button
                type="button"
                className="btn btn--dark btn--sm"
                onClick={() => saveProject(form.status)}
                disabled={isSaving || isUploading}
              >
                <Icon name="save" />
                {isSaving
                  ? t('common.saving')
                  : editingId
                    ? t('common.save')
                    : t('myProjects.saveDraft')}
              </button>
              {form.status === 'draft' ? (
                <button
                  type="button"
                  className="btn btn--primary btn--sm"
                  onClick={() => saveProject('published')}
                  disabled={isSaving || isUploading}
                >
                  <Icon name="upload" />
                  {t('myProjects.publish')}
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={() => saveProject('draft')}
                  disabled={isSaving || isUploading}
                >
                  {t('myProjects.unpublish')}
                </button>
              )}
            </div>
          </header>

          {error && <p className="form-error project-edit__error">{error}</p>}

          <div className="project-edit__layout">
            <div className="project-edit__form panel">
              <div className="panel__head">
                <h3>{t('myProjects.details')}</h3>
              </div>

              <div className="project-edit__field">
                <label className="field-label" htmlFor="project-title">
                  {t('myProjects.fields.title')}
                </label>
                <input
                  id="project-title"
                  type="text"
                  value={form.title}
                  maxLength={200}
                  onChange={(event) => setForm({ ...form, title: event.target.value })}
                  placeholder={t('myProjects.fields.titlePlaceholder')}
                />
              </div>

              <div className="project-edit__field">
                <label className="field-label" htmlFor="project-short-desc">
                  {t('myProjects.fields.shortDesc')}
                </label>
                <input
                  id="project-short-desc"
                  type="text"
                  value={form.short_desc}
                  maxLength={500}
                  onChange={(event) => setForm({ ...form, short_desc: event.target.value })}
                  placeholder={t('myProjects.fields.shortDescPlaceholder')}
                />
              </div>

              <div className="project-edit__field">
                <label className="field-label" htmlFor="project-description">
                  {t('myProjects.fields.description')}
                </label>
                <textarea
                  id="project-description"
                  value={form.description}
                  maxLength={20000}
                  onChange={(event) => setForm({ ...form, description: event.target.value })}
                  placeholder={t('myProjects.fields.descriptionPlaceholder')}
                  rows={10}
                />
              </div>

              <div className="project-edit__field">
                <span className="field-label">{t('myProjects.fields.cover')}</span>
                {form.cover_url ? (
                  <div className="project-edit__cover">
                    <ProjectCover
                      title={form.title || t('myProjects.fields.noCover')}
                      coverUrl={resolveAssetUrl(form.cover_url)}
                      subtitle={t('myProjects.fields.cover')}
                    />
                    <div className="project-edit__cover-actions">
                      <label className="btn btn--ghost btn--sm">
                        <Icon name="upload" />
                        {t('myProjects.replaceCover')}
                        <input
                          type="file"
                          accept="image/*"
                          hidden
                          disabled={isUploading}
                          onChange={(event) => {
                            void uploadFiles(event.target.files, 'cover');
                            event.target.value = '';
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        className="btn btn--danger btn--sm"
                        onClick={() => setForm({ ...form, cover_url: '' })}
                      >
                        <Icon name="trash-2" />
                        {t('myProjects.removeCover')}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="project-edit__upload">
                    <ProjectCover
                      title={form.title || 'GameLib'}
                      subtitle={t('myProjects.fields.noCover')}
                    />
                    <label className="btn btn--ghost btn--sm">
                      <Icon name="image-plus" />
                      {isUploading ? t('common.loading') : t('myProjects.uploadCover')}
                      <input
                        type="file"
                        accept="image/*"
                        hidden
                        disabled={isUploading}
                        onChange={(event) => {
                          void uploadFiles(event.target.files, 'cover');
                          event.target.value = '';
                        }}
                      />
                    </label>
                  </div>
                )}
              </div>

              <div className="project-edit__field">
                <span className="field-label">{t('myProjects.fields.screenshots')}</span>
                <div className="project-edit__screenshots">
                  {form.screenshots.map((url) => (
                    <div key={url} className="project-edit__screenshot">
                      <img src={resolveAssetUrl(url)} alt={t('myProjects.fields.screenshots')} />
                      <button
                        type="button"
                        className="project-edit__screenshot-remove"
                        onClick={() =>
                          setForm({
                            ...form,
                            screenshots: form.screenshots.filter((item) => item !== url),
                          })
                        }
                        aria-label={t('common.delete')}
                      >
                        <Icon name="x" />
                      </button>
                    </div>
                  ))}

                  {form.screenshots.length < MAX_SCREENSHOTS && (
                    <label className="project-edit__screenshot-add">
                      <Icon name="image-plus" />
                      {isUploading ? t('common.loading') : t('myProjects.uploadScreenshots')}
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        hidden
                        disabled={isUploading}
                        onChange={(event) => {
                          void uploadFiles(event.target.files, 'screenshots');
                          event.target.value = '';
                        }}
                      />
                    </label>
                  )}
                </div>
                <span className="project-edit__hint">
                  {t('myProjects.screenshotsHint', { max: MAX_SCREENSHOTS })}
                </span>
              </div>

              <div className="project-edit__field">
                <span className="field-label">{t('myProjects.fields.categories')}</span>
                <div className="project-edit__chips">
                  {meta.categories.map((category) => {
                    const checked = form.category_ids.includes(category.id);
                    return (
                      <label
                        key={category.id}
                        className={`chip ${checked ? 'is-active' : ''}`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleReference('category_ids', category.id)}
                        />
                        {category.name}
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="project-edit__field">
                <span className="field-label">{t('myProjects.fields.genres')}</span>
                <div className="project-edit__chips">
                  {meta.genres.map((genre) => {
                    const checked = form.genre_ids.includes(genre.id);
                    return (
                      <label
                        key={genre.id}
                        className={`chip ${checked ? 'is-active' : ''}`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleReference('genre_ids', genre.id)}
                        />
                        {genre.name}
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>

            <aside className="project-edit__aside">
              <div className="panel">
                <div className="panel__head">
                  <h3>{t('myProjects.links')}</h3>
                  <Icon name="link" />
                </div>

                <div className="project-edit__field">
                  <label className="field-label" htmlFor="project-video">
                    {t('myProjects.fields.videoUrl')}
                  </label>
                  <input
                    id="project-video"
                    type="url"
                    value={form.video_url}
                    onChange={(event) => setForm({ ...form, video_url: event.target.value })}
                    placeholder="https://www.youtube.com/embed/..."
                  />
                </div>

                <div className="project-edit__field">
                  <label className="field-label" htmlFor="project-download">
                    {t('myProjects.fields.downloadUrl')}
                  </label>
                  <input
                    id="project-download"
                    type="url"
                    value={form.download_url}
                    onChange={(event) => setForm({ ...form, download_url: event.target.value })}
                    placeholder="https://..."
                  />
                </div>

                <div className="project-edit__field">
                  <label className="field-label" htmlFor="project-website">
                    {t('myProjects.fields.websiteUrl')}
                  </label>
                  <input
                    id="project-website"
                    type="url"
                    value={form.website_url}
                    onChange={(event) => setForm({ ...form, website_url: event.target.value })}
                    placeholder="https://..."
                  />
                </div>
              </div>
            </aside>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page my-projects-page">
      <div className="wrap">
        <header className="page-head">
          <div className="page-head__main">
            <span className="kicker">{t('myProjects.kicker')}</span>
            <h1>{t('myProjects.title')}</h1>
            <p className="page-head__note">
              {t('myProjects.count', { count: projects.length })}
            </p>
          </div>
          <button className="btn btn--primary btn--sm" onClick={openCreate}>
            <Icon name="plus" />
            {t('myProjects.create')}
          </button>
        </header>

        {error && <p className="form-error my-projects__error">{error}</p>}

        {isLoading ? (
          <div className="state">
            <span className="status-dot" />
            <p>{t('common.loading')}</p>
          </div>
        ) : projects.length === 0 ? (
          <div className="state">
            <Icon name="layers" />
            <strong>{t('myProjects.emptyTitle')}</strong>
            <p>{t('myProjects.emptyText')}</p>
          </div>
        ) : (
          <div className="my-projects__grid">
            {projects.map((project) => (
              <div key={project.id} className="my-projects__card-wrapper">
                <span
                  className={`badge my-projects__status ${
                    project.status === 'draft'
                      ? 'badge--accent'
                      : 'badge--green'
                  }`}
                >
                  {project.status === 'draft'
                    ? t('myProjects.statusDraft')
                    : t('myProjects.statusPublished')}
                </span>
                <ProjectCard
                  project={project}
                  onLikeChange={handleLikeChange}
                  canLike={project.status === 'published'}
                />
                <div className="my-projects__card-actions">
                  <button
                    className="btn btn--ghost btn--sm"
                    onClick={() => openEdit(project)}
                  >
                    <Icon name="pencil" />
                    {t('myProjects.edit')}
                  </button>
                  <button
                    className={`btn btn--sm ${
                      project.status === 'published'
                        ? 'btn--ghost'
                        : 'btn--dark'
                    }`}
                    onClick={() => toggleStatus(project)}
                    disabled={pendingId === project.id}
                  >
                    <Icon name={project.status === 'draft' ? 'upload' : 'eye-off'} />
                    {project.status === 'draft'
                      ? t('myProjects.publish')
                      : t('myProjects.unpublish')}
                  </button>
                  <button
                    className="btn btn--danger btn--sm my-projects__delete"
                    onClick={() => deleteProject(project)}
                    disabled={pendingId === project.id}
                    aria-label={t('common.delete')}
                  >
                    <Icon name="trash-2" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default MyProjectPage;
