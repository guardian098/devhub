import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { mockProjects, categories } from '../../data/mockProjects';
import ProjectCard from '../../components/ProjectCard/ProjectCard';
import Carousel from '../../components/Carousel/Carousel';
import SearchBar from '../../components/SearchBar/SearchBar';
import './HomePage.css';

function HomePage() {
  const { t } = useTranslation();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);

  const handleCategoryToggle = (category: string) => {
    setSelectedCategories(prev => 
      prev.includes(category)
        ? prev.filter(c => c !== category)
        : [...prev, category]
    );
  };

  const handleSelectAll = () => {
    setSelectedCategories([]);
  };

  const filteredProjects = mockProjects.filter(project => {
    const matchesSearch = 
      project.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      project.shortDesc.toLowerCase().includes(searchQuery.toLowerCase()) ||
      project.author.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesCategories = 
      selectedCategories.length === 0 ||
      selectedCategories.some(cat => project.categories.includes(cat));
    
    return matchesSearch && matchesCategories;
  });

  const newReleases = filteredProjects.slice(0, 6);
  const recommended = filteredProjects.filter(p => p.isLiked).slice(0, 6);
  
  const projectsByCategory = categories.reduce((acc, category) => {
    const projects = filteredProjects.filter(p => p.categories.includes(category));
    if (projects.length > 0) {
      acc[category] = projects;
    }
    return acc;
  }, {} as Record<string, typeof mockProjects>);

  return (
    <div className="home-page">
      <div className="home-page__header">
        <SearchBar onSearch={setSearchQuery} />
        
        <div className="home-page__filters">
          <button 
            className={`home-page__filter-btn ${selectedCategories.length === 0 ? 'active' : ''}`}
            onClick={handleSelectAll}
          >
            {t('home.filters.all')}
          </button>
          {categories.map(category => (
            <button
              key={category}
              className={`home-page__filter-btn ${selectedCategories.includes(category) ? 'active' : ''}`}
              onClick={() => handleCategoryToggle(category)}
            >
              {category}
            </button>
          ))}
        </div>
      </div>

      <div className="home-page__content">
        {newReleases.length > 0 && (
          <section className="home-page__section">
            <h2 className="home-page__section-title">{t('home.newReleases')}</h2>
            <Carousel>
              {newReleases.map(project => (
                <ProjectCard key={project.id} project={project} />
              ))}
            </Carousel>
          </section>
        )}

        {recommended.length > 0 && (
          <section className="home-page__section">
            <h2 className="home-page__section-title">{t('home.recommended')}</h2>
            <Carousel>
              {recommended.map(project => (
                <ProjectCard key={project.id} project={project} />
              ))}
            </Carousel>
          </section>
        )}

        {Object.keys(projectsByCategory).length > 0 && (
          <section className="home-page__section">
            <h2 className="home-page__section-title">{t('home.popularByCategory')}</h2>
            {Object.entries(projectsByCategory).map(([category, projects]) => (
              <div key={category} className="home-page__category">
                <h3 className="home-page__category-title">{category}</h3>
                <Carousel>
                  {projects.map(project => (
                    <ProjectCard key={project.id} project={project} />
                  ))}
                </Carousel>
              </div>
            ))}
          </section>
        )}

        {filteredProjects.length === 0 && (
          <div className="home-page__empty">
            <p>{t('home.nothingFound')}</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default HomePage;