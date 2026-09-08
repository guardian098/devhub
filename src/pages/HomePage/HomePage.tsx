import { useTranslation } from 'react-i18next';

function HomePage() {
  const { t } = useTranslation();

  return (
    <div className="home-page">
      <div className="home-container">
        <h1>{t('home.title')}</h1>
        <p>{t('home.subtitle')}</p>
        <p className="home-description">
          Здесь вы можете найти игры от независимых разработчиков, 
          следить за их разработкой и делиться своими проектами.
        </p>
      </div>
    </div>
  );
}

export default HomePage;