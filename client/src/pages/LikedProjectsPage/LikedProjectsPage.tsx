import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { projectsAPI } from '../../api/projects';
import ProjectCard from '../../components/ProjectCard/ProjectCard';
import Icon from '../../components/Icon/Icon';
import { getApiErrorMessage } from '../../utils/errors';
import type { Project, ProjectLikeState } from '../../types/models';
import './LikedProjectsPage.css';

function LikedProjectsPage() {
  const { t } = useTranslation();

  const [state, setState] = useState<{
    loaded: boolean;
    projects: Project[];
    error: string;
  }>({ loaded: false, projects: [], error: '' });

  useEffect(() => {
    const controller = new AbortController();

    projectsAPI
      .liked(controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setState({ loaded: true, projects: data.projects, error: '' });
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setState({
          loaded: true,
          projects: [],
          error: getApiErrorMessage(err, t, 'likedProjects.loadError'),
        });
      });

    return () => controller.abort();
  }, [t]);

  const handleLikeChange = (projectId: number, likeState: ProjectLikeState) => {
    setState((current) => {
      if (!likeState.is_liked) {
        return {
          ...current,
          projects: current.projects.filter((project) => project.id !== projectId),
        };
      }

      return {
        ...current,
        projects: current.projects.map((project) =>
          project.id === projectId
            ? {
                ...project,
                likes_count: likeState.likes_count,
                is_liked: likeState.is_liked,
              }
            : project,
        ),
      };
    });
  };

  const isLoading = !state.loaded;

  return (
    <div className="page liked-page">
      <div className="wrap">
        <header className="page-head">
          <div className="page-head__main">
            <span className="kicker">{t('likedProjects.kicker')}</span>
            <h1>{t('likedProjects.title')}</h1>
            <p className="page-head__note">
              {t('likedProjects.count', { count: state.projects.length })}
            </p>
          </div>
          <Link to="/" className="btn btn--ghost btn--sm">
            <Icon name="layout-grid" />
            {t('likedProjects.browseGames')}
          </Link>
        </header>

        {isLoading ? (
          <div className="state">
            <span className="status-dot" />
            <p>{t('common.loading')}</p>
          </div>
        ) : state.error ? (
          <div className="state state--error">
            <Icon name="alert-triangle" />
            <p>{state.error}</p>
          </div>
        ) : state.projects.length === 0 ? (
          <div className="state">
            <Icon name="heart" />
            <strong>{t('likedProjects.title')}</strong>
            <p>{t('likedProjects.emptyText')}</p>
            <Link to="/" className="btn btn--primary btn--sm">
              <Icon name="layout-grid" />
              {t('likedProjects.browseGames')}
            </Link>
          </div>
        ) : (
          <div className="liked-page__grid">
            {state.projects.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                onLikeChange={handleLikeChange}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default LikedProjectsPage;
