import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { mockProjects } from '../../data/mockProjects';
import ProjectCard from '../../components/ProjectCard/ProjectCard';
import './LikedProjectsPage.css';

function LikedProjectsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  // Фильтруем лайкнутые проекты
  const likedProjects = mockProjects.filter(p => p.isLiked);

  return (
    <div className="liked-projects-page">
      <div className="liked-projects__header">
        <h1 className="liked-projects__title">{t('likedProjects.title')}</h1>
      </div>

      {likedProjects.length === 0 ? (
        <div className="liked-projects__empty">
          <div className="liked-projects__empty-icon">
            <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
            </svg>
          </div>
          <p className="liked-projects__empty-text">{t('likedProjects.emptyText')}</p>
          <button 
            className="liked-projects__empty-btn" 
            onClick={() => navigate('/')}
          >
            {t('likedProjects.browseGames')}
          </button>
        </div>
      ) : (
        <div className="liked-projects__grid">
          {likedProjects.map(project => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      )}
    </div>
  );
}

export default LikedProjectsPage;