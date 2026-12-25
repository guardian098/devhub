import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { projectsAPI } from '../../api/projects';
import { useAuth } from '../../context/AuthContext';
import { useConfirm } from '../../context/ConfirmContext';
import { ApiError, resolveAssetUrl } from '../../services/api';
import { formatDate, getAvatarUrl } from '../../utils/display';
import { getApiErrorMessage } from '../../utils/errors';
import type { Project } from '../../types/models';
import CommentsSection from '../../components/Comment/Comment';
import Gallery from '../../components/Gallery/Gallery';
import Icon from '../../components/Icon/Icon';
import ProjectCover from '../../components/ProjectCover/ProjectCover';
import './ProjectPage.css';

interface ProjectState {
  id: number;
  project: Project | null;
  error: string;
}

function ProjectPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const confirm = useConfirm();

  const projectId = Number(id);
  const isValidId = Number.isInteger(projectId) && projectId > 0;

  const [state, setState] = useState<ProjectState | null>(null);
  const [actionError, setActionError] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [isLiking, setIsLiking] = useState(false);

  const isCurrent = state?.id === projectId;
  const project = isCurrent ? state.project : null;
  const error = actionError || (isCurrent ? state.error : '');
  const isLoading = isValidId && !isCurrent;

  useEffect(() => {
    if (!isValidId) return;

    const controller = new AbortController();

    projectsAPI
      .get(projectId, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setState({ id: projectId, project: data.project, error: '' });
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setState({
          id: projectId,
          project: null,
          error:
            err instanceof ApiError && err.status === 404
              ? t('project.notFound')
              : getApiErrorMessage(err, t, 'common.error'),
        });
      });

    return () => controller.abort();
  }, [projectId, isValidId, t]);

  const handleDelete = async () => {
    if (!project) return;
    const confirmed = await confirm({
      message: t('project.confirmDelete', { title: project.title }),
      danger: true,
    });
    if (!confirmed) return;

    setIsDeleting(true);
    setActionError('');

    try {
      await projectsAPI.remove(project.id);
      navigate('/');
    } catch (err) {
      setActionError(getApiErrorMessage(err, t, 'project.deleteError'));
      setIsDeleting(false);
    }
  };

  const handleLike = async () => {
    if (!project || isLiking) return;

    if (!user) {
      navigate('/login');
      return;
    }

    setIsLiking(true);
    setActionError('');

    try {
      const result = project.is_liked
        ? await projectsAPI.unlike(project.id)
        : await projectsAPI.like(project.id);

      setState((current) =>
        current && current.project
          ? {
              ...current,
              project: {
                ...current.project,
                likes_count: result.likes_count,
                is_liked: result.is_liked,
              },
            }
          : current,
      );
    } catch (err) {
      setActionError(getApiErrorMessage(err, t, 'project.likeError'));
    } finally {
      setIsLiking(false);
    }
  };

  if (isLoading) {
    return (
      <div className="page">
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
      <div className="page">
        <div className="wrap">
          <div className="state state--error">
            <Icon name="alert-triangle" />
            <strong>{t('project.notFound')}</strong>
            <p>{error || t('project.notFound')}</p>
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => navigate('/')}>
              <Icon name="arrow-left" />
              {t('project.backToHome')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isAuthor = user?.id === project.author_id;
  const isAdmin = user?.role === 'admin';
  const avatar = getAvatarUrl(project.author.avatar_url, project.author.username);
  const screenshots = project.screenshots
    .map((screenshot) => resolveAssetUrl(screenshot.url))
    .filter((url): url is string => Boolean(url));

  return (
    <div className="page project-page">
      <div className="wrap">
        <nav className="breadcrumb" aria-label={t('common.breadcrumb')}>
          <Link to="/">{t('header.home')}</Link>
          <Icon name="chevron-down" />
          <span>{t('header.catalog')}</span>
          <Icon name="chevron-down" />
          <b>{project.title}</b>
        </nav>

        <header className="project-hero">
          <div className="project-hero__main">
            <div className="project-hero__tags">
              {project.status === 'draft' ? (
                <span className="badge badge--accent">{t('project.statusDraft')}</span>
              ) : (
                <span className="badge badge--green">
                  <i className="status-dot status-dot--green" />
                  {t('project.publishedShort')}
                </span>
              )}
              {project.categories[0] && (
                <span className="badge">{project.categories[0].name}</span>
              )}
              {project.genres.slice(0, 2).map((genre) => (
                <span key={genre.id} className="tag">
                  {genre.name}
                </span>
              ))}
            </div>

            <h1 className="project-hero__title">{project.title}</h1>
            {project.short_desc && (
              <p className="project-hero__lead">{project.short_desc}</p>
            )}

            <div className="project-hero__meta">
              <Link to={`/profile/${project.author_id}`} className="project-hero__author">
                <img src={avatar} alt={project.author.username} />
                <span>
                  <b>{project.author.username}</b>
                  <em>{t('project.developer')}</em>
                </span>
              </Link>
              <span className="project-hero__stat">
                <Icon name="calendar" />
                {formatDate(project.created_at, i18n.language)}
              </span>
              <span className="project-hero__stat">
                <Icon name="eye" />
                {project.views_count.toLocaleString(i18n.language)}
              </span>
              <span className="project-hero__stat">
                <Icon name="heart" />
                {project.likes_count.toLocaleString(i18n.language)}
              </span>
            </div>
          </div>

          <div className="project-hero__actions">
            {project.status === 'published' ? (
              <button
                type="button"
                className={`btn ${project.is_liked ? 'btn--dark' : 'btn--primary'}`}
                onClick={handleLike}
                disabled={isLiking}
              >
                <Icon name="heart" />
                {project.is_liked ? t('project.unlike') : t('project.like')}
              </button>
            ) : (
              <span className="badge" title={t('project.draftNoLike')}>
                <Icon name="heart" className="icon icon--sm" />
                {project.likes_count.toLocaleString(i18n.language)}
              </span>
            )}

            <Link to={`/devlog/${project.id}`} className="btn btn--ghost">
              <Icon name="book-open" />
              {t('project.devlog')}
            </Link>

            {isAuthor && (
              <Link to={`/my-projects?edit=${project.id}`} className="btn btn--ghost">
                <Icon name="pencil" />
                {t('project.edit')}
              </Link>
            )}

            {(isAuthor || isAdmin) && (
              <button
                type="button"
                className="btn btn--danger"
                onClick={handleDelete}
                disabled={isDeleting}
              >
                <Icon name="trash-2" />
                {isDeleting ? t('common.saving') : t('project.delete')}
              </button>
            )}
          </div>
        </header>

        {error && <p className="form-error project-page__error">{error}</p>}

        <div className="project-layout">
          <div className="project-layout__main">
            <section className="project-section">
              <div className="project-section__head">
                <h2>{t('project.media')}</h2>
              </div>
              <Gallery images={screenshots} videoUrl={project.video_url ?? undefined} />
            </section>

            <section className="project-section">
              <div className="project-section__head">
                <h2>{t('project.about')}</h2>
              </div>
              <div className="panel project-about">
                <p className="panel__text">
                  {project.description || t('project.noDescription')}
                </p>
              </div>
            </section>

            {project.status === 'published' && (
              <section className="project-section">
                <CommentsSection projectId={project.id} />
              </section>
            )}
          </div>

          <aside className="project-layout__aside">
            <div className="project-aside">
              <Link to={`/project/${project.id}`} className="project-aside__cover">
                <ProjectCover
                  title={project.title}
                  coverUrl={project.cover_url}
                  showTitle
                  subtitle={project.categories[0]?.name ?? t('home.weeklySub')}
                  eager
                />
              </Link>

              <div className="project-aside__block">
                <span className="mono project-aside__label">{t('project.telemetry')}</span>
                <div className="project-aside__stats">
                  <div>
                    <strong>{project.views_count.toLocaleString(i18n.language)}</strong>
                    <span>{t('project.views')}</span>
                  </div>
                  <div>
                    <strong>{project.likes_count.toLocaleString(i18n.language)}</strong>
                    <span>{t('project.likes')}</span>
                  </div>
                </div>
              </div>

              <Link to={`/profile/${project.author_id}`} className="project-aside__author">
                <img src={avatar} alt={project.author.username} />
                <span>
                  <em className="mono">{t('project.developer')}</em>
                  <b>{project.author.username}</b>
                </span>
                <Icon name="arrow-up-right" />
              </Link>

              {(project.download_url || project.website_url) && (
                <div className="project-aside__links">
                  {project.download_url && (
                    <a
                      href={project.download_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn--dark btn--block"
                    >
                      <Icon name="download" />
                      {t('project.download')}
                    </a>
                  )}
                  {project.website_url && (
                    <a
                      href={project.website_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn--ghost btn--block"
                    >
                      <Icon name="external-link" />
                      {t('project.website')}
                    </a>
                  )}
                </div>
              )}

              {(project.categories.length > 0 || project.genres.length > 0) && (
                <div className="project-aside__block">
                  <span className="mono project-aside__label">{t('project.categories')}</span>
                  <div className="project-aside__tags">
                    {project.categories.map((category) => (
                      <span key={category.id} className="tag tag--dark">
                        {category.name}
                      </span>
                    ))}
                  </div>
                  {project.genres.length > 0 && (
                    <>
                      <span className="mono project-aside__label">{t('project.genres')}</span>
                      <div className="project-aside__tags">
                        {project.genres.map((genre) => (
                          <span key={genre.id} className="tag">
                            {genre.name}
                          </span>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

export default ProjectPage;
