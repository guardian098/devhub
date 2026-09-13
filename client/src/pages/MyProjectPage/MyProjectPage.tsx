import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { mockProjects, type Project, type ProjectFormData } from '../../data/mockProjects';
import ProjectCard from '../../components/ProjectCard/ProjectCard';
import './MyProjectPage.css';

type ViewMode = 'list' | 'preview' | 'edit';

function MyProjectPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [editData, setEditData] = useState<ProjectFormData | null>(null);

  const myProjects = mockProjects.filter(p => p.author === user?.username);

  const handleCreateProject = () => {
    const emptyData: ProjectFormData = {
      title: '',
      shortDesc: '',
      description: '',
      coverUrl: '',
      screenshots: [],
      videoUrl: '',
      categories: [],
      genres: [],
      downloadUrl: '',
      websiteUrl: '',
      status: 'draft',
    };
    setEditData(emptyData);
    setSelectedProject(null);
    setViewMode('edit');
  };

  const handleEditProject = (project: Project) => {
    const formData: ProjectFormData = {
      title: project.title,
      shortDesc: project.shortDesc,
      description: project.description,
      coverUrl: project.coverUrl,
      screenshots: project.screenshots,
      videoUrl: project.videoUrl,
      categories: project.categories,
      genres: project.genres,
      downloadUrl: project.downloadUrl,
      websiteUrl: project.websiteUrl,
      status: project.status,
    };
    setEditData(formData);
    setSelectedProject(project);
    setViewMode('edit');
  };

  const handlePreviewProject = (project: Project) => {
    setSelectedProject(project);
    setViewMode('preview');
  };

  const handleSaveDraft = () => {
    if (!editData) return;
    alert('Черновик сохранён!');
    setViewMode('list');
  };

  const handlePublish = () => {
    if (!editData) return;
    const publishedData = { ...editData, status: 'published' as const };
    setEditData(publishedData);
    alert('Проект опубликован!');
    setViewMode('list');
  };

  const handleCancel = () => {
    setEditData(null);
    setSelectedProject(null);
    setViewMode('list');
  };

  if (viewMode === 'list') {
    return (
      <div className="my-projects-page">
        <div className="my-projects__header">
          <h1 className="my-projects__title">{t('myProjects.title')}</h1>
            {myProjects.length > 0 && (
              <button className="my-projects__create-btn" onClick={handleCreateProject}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="12" y1="5" x2="12" y2="19"></line>
                  <line x1="5" y1="12" x2="19" y2="12"></line>
                </svg>
                {t('myProjects.create')}
              </button>
            )}
          </div>

          {myProjects.length === 0 ? (
          <div className="my-projects__empty">
            <div className="my-projects__empty-icon">
              <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                <circle cx="8.5" cy="8.5" r="1.5"></circle>
                <polyline points="21 15 16 10 5 21"></polyline>
              </svg>
            </div>
            <p className="my-projects__empty-text">{t('myProjects.emptyText')}</p>
            <button className="my-projects__empty-btn" onClick={handleCreateProject}>
              {t('myProjects.create')}
            </button>
          </div>
        ) : (
          <div className="my-projects__grid">
            {myProjects.map(project => (
              <div key={project.id} className="my-projects__card-wrapper">
                <div onClick={() => handlePreviewProject(project)}>
                  <ProjectCard project={project} />
                </div>
                <div className="my-projects__card-actions">
                  <button 
                    className="my-projects__action-btn"
                    onClick={() => handleEditProject(project)}
                  >
                    {t('myProjects.edit')}
                  </button>
                  {project.status === 'draft' && (
                    <button 
                      className="my-projects__action-btn my-projects__action-btn--publish"
                      onClick={() => handlePreviewProject(project)}
                    >
                      {t('myProjects.publish')}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (viewMode === 'preview' && selectedProject) {
    return (
      <div className="project-preview-page">
        <div className="project-preview__header">
          <button className="project-preview__back-btn" onClick={() => setViewMode('list')}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="15 18 9 12 15 6"></polyline>
            </svg>
            {t('myProjects.backToList')}
          </button>
          <div className="project-preview__actions">
            <button 
              className="project-preview__btn project-preview__btn--edit"
              onClick={() => handleEditProject(selectedProject)}
            >
              {t('myProjects.edit')}
            </button>
            <button 
              className="project-preview__btn project-preview__btn--publish"
              onClick={handlePublish}
            >
              {t('myProjects.publish')}
            </button>
          </div>
        </div>

        <div className="project-preview__content">
          <h1 className="project-preview__title">{selectedProject.title}</h1>
          
          <div className="project-preview__gallery">
            {selectedProject.screenshots.length > 0 && (
              <img 
                src={selectedProject.screenshots[0]} 
                alt={selectedProject.title}
                className="project-preview__main-image"
              />
            )}
          </div>

          <div className="project-preview__description">
            <h2>{t('project.about')}</h2>
            <p>{selectedProject.description}</p>
          </div>
        </div>
      </div>
    );
  }

  if (viewMode === 'edit' && editData) {
    return (
      <div className="project-edit-page">
        <div className="project-edit__header">
          <button className="project-edit__back-btn" onClick={handleCancel}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="15 18 9 12 15 6"></polyline>
            </svg>
            {t('common.cancel')}
          </button>
          <div className="project-edit__actions">
            <button 
              className="project-edit__btn project-edit__btn--secondary"
              onClick={handleSaveDraft}
            >
              {t('myProjects.saveDraft')}
            </button>
            <button 
              className="project-edit__btn project-edit__btn--primary"
              onClick={handlePublish}
            >
              {t('myProjects.publish')}
            </button>
          </div>
        </div>

        <div className="project-edit__form">
          <div className="project-edit__field">
            <label className="project-edit__label">{t('project.title')}</label>
            <input
              type="text"
              className="project-edit__input"
              value={editData.title}
              onChange={(e) => setEditData({...editData, title: e.target.value})}
              placeholder={t('project.title')}
            />
          </div>

          <div className="project-edit__field">
            <label className="project-edit__label">{t('project.shortDesc')}</label>
            <input
              type="text"
              className="project-edit__input"
              value={editData.shortDesc}
              onChange={(e) => setEditData({...editData, shortDesc: e.target.value})}
              placeholder={t('project.shortDesc')}
            />
          </div>

          <div className="project-edit__field">
            <label className="project-edit__label">{t('project.description')}</label>
            <textarea
              className="project-edit__textarea"
              value={editData.description}
              onChange={(e) => setEditData({...editData, description: e.target.value})}
              placeholder={t('project.description')}
              rows={8}
            />
          </div>

          <div className="project-edit__field">
            <label className="project-edit__label">{t('project.coverUrl')}</label>
            <input
              type="text"
              className="project-edit__input"
              value={editData.coverUrl}
              onChange={(e) => setEditData({...editData, coverUrl: e.target.value})}
              placeholder="URL обложки"
            />
          </div>
        </div>
      </div>
    );
  }

  return null;
}

export default MyProjectPage;