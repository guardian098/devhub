import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { mockProjects } from '../../data/mockProjects';
import Gallery from '../../components/Gallery/Gallery';
import CommentsSection from '../../components/Comment/Comment';
import './ProjectPage.css';

function ProjectPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [isLiked, setIsLiked] = useState(false);
  const [likes, setLikes] = useState(0);

  const project = mockProjects.find(p => p.id === id);

  if (!project) {
    return (
      <div className="project-page__not-found">
        <p>{t('project.notFound')}</p>
        <button onClick={() => navigate('/')} className="project-page__back-btn">
          {t('project.backToHome')}
        </button>
      </div>
    );
  }

  const handleLike = () => {
    setIsLiked(!isLiked);
    setLikes(isLiked ? project.likes - 1 : project.likes + 1);
  };

  return (
    <div className="project-page">
      <div className="project-page__layout">
        <div className="project-page__main">
          <div className="project-page__header">
            <button 
              className="project-page__back-btn" 
              onClick={() => navigate('/')}
              aria-label={t('project.back')}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="15 18 9 12 15 6"></polyline>
              </svg>
            </button>
            <h1 className="project-page__title">{project.title}</h1>
          </div>
          
          <Gallery 
            images={project.screenshots} 
            videoUrl={project.videoUrl} 
          />

          <div className="project-page__description">
            <div className="project-page__section-header">
                <h2 className="project-page__section-title">{t('project.about')}</h2>
                <Link to={`/devlog/${project.id}`} className="project-page__devlog-btn">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                        <polyline points="14 2 14 8 20 8"></polyline>
                        <line x1="16" y1="13" x2="8" y2="13"></line>
                        <line x1="16" y1="17" x2="8" y2="17"></line>
                        <polyline points="10 9 9 9 8 9"></polyline>
                    </svg>
                    Devlog
                </Link>
            </div>
            <p className="project-page__text">{project.description}</p>
        </div>

          <CommentsSection projectId={project.id} />
        </div>

        <aside className="project-page__sidebar">
          <div className="project-sidebar">
            <img 
              src={project.coverUrl} 
              alt={project.title}
              className="project-sidebar__cover"
            />

            <Link to="/profile" className="project-sidebar__author">
              <img 
                src={project.authorAvatar} 
                alt={project.author}
                className="project-sidebar__author-avatar"
              />
              <div>
                <p className="project-sidebar__author-label">{t('project.developer')}</p>
                <p className="project-sidebar__author-name">{project.author}</p>
              </div>
            </Link>

            <div className="project-sidebar__stats">
              <div className="project-sidebar__stat">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                  <circle cx="12" cy="12" r="3"></circle>
                </svg>
                <span>{project.views.toLocaleString()}</span>
              </div>
              <button 
                className={`project-sidebar__stat project-sidebar__like ${isLiked ? 'liked' : ''}`}
                onClick={handleLike}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill={isLiked ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                </svg>
                <span>{likes.toLocaleString()}</span>
              </button>
            </div>

            {project.downloadUrl && (
              <a 
                href={project.downloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="project-sidebar__download"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                  <polyline points="7 10 12 15 17 10"></polyline>
                  <line x1="12" y1="15" x2="12" y2="3"></line>
                </svg>
                {t('project.download')}
              </a>
            )}

            {project.websiteUrl && (
              <a 
                href={project.websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="project-sidebar__website"
              >
                {t('project.website')}
              </a>
            )}

            <div className="project-sidebar__tags">
              <div className="project-sidebar__tag-group">
                <span className="project-sidebar__tag-label">{t('project.categories')}</span>
                <div className="project-sidebar__tags-list">
                  {project.categories.map(cat => (
                    <span key={cat} className="project-sidebar__tag">{cat}</span>
                  ))}
                </div>
              </div>
              <div className="project-sidebar__tag-group">
                <span className="project-sidebar__tag-label">{t('project.genres')}</span>
                <div className="project-sidebar__tags-list">
                  {project.genres.map(genre => (
                    <span key={genre} className="project-sidebar__tag">{genre}</span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default ProjectPage;