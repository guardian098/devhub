import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Project } from '../../data/mockProjects';
import './ProjectCard.css';

interface ProjectCardProps {
  project: Project;
}

function ProjectCard({ project }: ProjectCardProps) {
  const navigate = useNavigate();
  const [isLiked, setIsLiked] = useState(project.isLiked || false);
  const [likes, setLikes] = useState(project.likes);

  const handleLike = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsLiked(!isLiked);
    setLikes(isLiked ? likes - 1 : likes + 1);
  };

  const handleClick = () => {
    navigate(`/project/${project.id}`);
  };

  return (
    <div className="project-card" onClick={handleClick}>
      <div className="project-card__image-wrapper">
        <img 
          src={project.coverUrl} 
          alt={project.title}
          className="project-card__image"
        />
        <div className="project-card__overlay">
          <span className="project-card__views">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
              <circle cx="12" cy="12" r="3"></circle>
            </svg>
            {project.views}
          </span>
        </div>
      </div>
      
      <div className="project-card__content">
        <h3 className="project-card__title">{project.title}</h3>
        <p className="project-card__description">{project.shortDesc}</p>
        
        <div className="project-card__footer">
          <div className="project-card__author">
            <img 
              src={project.authorAvatar} 
              alt={project.author}
              className="project-card__author-avatar"
            />
            <span className="project-card__author-name">{project.author}</span>
          </div>
          
          <button 
            className={`project-card__like-btn ${isLiked ? 'liked' : ''}`}
            onClick={handleLike}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill={isLiked ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
            </svg>
            <span>{likes}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default ProjectCard;