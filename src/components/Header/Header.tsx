import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import './Header.css';

function Header() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { user, isAuthenticated, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const toggleLanguage = () => {
    const newLang = i18n.language === 'ru' ? 'en' : 'ru';
    i18n.changeLanguage(newLang);
  };

  const handleLogoClick = () => {
    navigate('/');
  };

  const handleProfileClick = () => {
    if (isAuthenticated) {
      navigate('/profile');
    } else {
      navigate('/login');
    }
  };

  return (
    <header className="header">
      <div className="header__left">
        <div className="header__logo" onClick={handleLogoClick}>
          DevHub
        </div>
        
        {isAuthenticated && (
          <nav className="header__nav">
            <Link to="/liked" className="header__link">{t('header.liked')}</Link>
            <Link to="/my-projects" className="header__link">{t('header.myProjects')}</Link>
          </nav>
        )}
      </div>

      <div className="header__right">
        <button className="header__icon-btn" onClick={toggleTheme} title="Сменить тему">
          {theme === 'light' ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
            </svg>
          ) : (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="5"></circle>
              <line x1="12" y1="1" x2="12" y2="3"></line>
              <line x1="12" y1="21" x2="12" y2="23"></line>
              <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
              <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
              <line x1="1" y1="12" x2="3" y2="12"></line>
              <line x1="21" y1="12" x2="23" y2="12"></line>
              <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>
              <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>
            </svg>
          )}
        </button>

        <button className="header__lang-btn" onClick={toggleLanguage}>
          {i18n.language === 'ru' ? 'EN' : 'RU'}
        </button>

        {isAuthenticated ? (
          <div className="header__profile" onClick={handleProfileClick}>
            <img 
              src={user?.avatar} 
              alt={user?.username}
              className="header__avatar"
            />
            <span className="header__username">{user?.username}</span>
          </div>
        ) : (
          <div className="header__profile header__profile--guest" onClick={handleProfileClick}>
            <div className="header__avatar header__avatar--guest">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                <circle cx="12" cy="7" r="4"></circle>
              </svg>
            </div>
            <span className="header__username header__username--guest">
              {t('header.login')}
            </span>
          </div>
        )}
      </div>
    </header>
  );
}

export default Header;