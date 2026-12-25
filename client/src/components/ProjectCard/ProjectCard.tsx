import { useState, type MouseEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { Project, ProjectLikeState } from '../../types/models';
import { projectsAPI } from '../../api/projects';
import { useAuth } from '../../context/AuthContext';
import { formatDate, getAvatarUrl } from '../../utils/display';
import { getApiErrorMessage } from '../../utils/errors';
import Icon from '../Icon/Icon';
import ProjectCover from '../ProjectCover/ProjectCover';
import './ProjectCard.css';

interface ProjectCardProps {
  project: Project;
  onLikeChange: (projectId: number, state: ProjectLikeState) => void;
  /** Черновики нельзя лайкать — для них показываем только счётчик. */
  canLike?: boolean;
}

function ProjectCard({ project, onLikeChange, canLike = true }: ProjectCardProps) {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const { isAuthenticated } = useAuth();
  const [isLiking, setIsLiking] = useState(false);

  const avatar = getAvatarUrl(project.author.avatar_url, project.author.username);
  const likeLabel = project.is_liked ? t('project.unlike') : t('project.like');
  const category = project.categories[0]?.name;

  const handleClick = () => {
    navigate(`/project/${project.id}`);
  };

  const handleLike = async (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();

    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    if (isLiking) return;

    setIsLiking(true);
    try {
      const state = project.is_liked
        ? await projectsAPI.unlike(project.id)
        : await projectsAPI.like(project.id);
      onLikeChange(project.id, state);
    } catch (error) {
      window.alert(getApiErrorMessage(error, t, 'project.likeError'));
    } finally {
      setIsLiking(false);
    }
  };

  return (
    <article
      className="project-card"
      onClick={handleClick}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          handleClick();
        }
      }}
      role="link"
      tabIndex={0}
    >
      <div className="project-card__cover">
        <ProjectCover
          title={project.title}
          coverUrl={project.cover_url}
          subtitle={category ?? 'GameLib'}
        />

        {category && <span className="project-card__cat">{category}</span>}

        {canLike ? (
          <button
            type="button"
            className={`project-card__like ${project.is_liked ? 'is-liked' : ''}`}
            onClick={handleLike}
            onKeyDown={(event) => event.stopPropagation()}
            disabled={isLiking}
            title={likeLabel}
            aria-label={likeLabel}
          >
            <Icon name="heart" />
            <span>{project.likes_count.toLocaleString(i18n.language)}</span>
          </button>
        ) : (
          <span
            className={`project-card__like project-card__like--static ${
              project.is_liked ? 'is-liked' : ''
            }`}
            title={t('project.draftNoLike')}
          >
            <Icon name="heart" />
            <span>{project.likes_count.toLocaleString(i18n.language)}</span>
          </span>
        )}
      </div>

      <div className="project-card__body">
        <div className="project-card__meta">
          <span>{formatDate(project.created_at, i18n.language)}</span>
          {project.status === 'draft' ? (
            <span className="project-card__draft">{t('project.statusDraft')}</span>
          ) : (
            <span>{project.views_count.toLocaleString(i18n.language)} {t('project.viewsShort')}</span>
          )}
        </div>

        <h3 className="project-card__title">{project.title}</h3>
        <p className="project-card__desc">
          {project.short_desc || t('project.noShortDesc')}
        </p>

        <div className="project-card__footer">
          <span className="project-card__author">
            <img src={avatar} alt={project.author.username} />
            {project.author.username}
          </span>

          <span className="project-card__views" title={t('project.views')}>
            <Icon name="eye" />
            {project.views_count.toLocaleString(i18n.language)}
          </span>
        </div>
      </div>
    </article>
  );
}

export default ProjectCard;
