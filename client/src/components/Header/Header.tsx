import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { getAvatarUrl } from '../../utils/display';
import Icon from '../Icon/Icon';
import './Header.css';

function Header() {
  const { t, i18n } = useTranslation();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, isAuthenticated, updateUser } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);

  const toggleLanguage = () => {
    const newLang = i18n.language === 'ru' ? 'en' : 'ru';
    i18n.changeLanguage(newLang);

    // У авторизованного пользователя язык сохраняется в профиле.
    if (isAuthenticated) {
      updateUser({ language: newLang }).catch(() => {
        // Ошибку сохранения не показываем: интерфейс уже переключён.
      });
    }
  };

  const isActive = (to: string) =>
    to === '/' ? pathname === '/' : pathname.startsWith(to);

  const navItems = [
    { to: '/', label: t('header.home'), icon: 'layout-grid' },
    ...(isAuthenticated
      ? [
          { to: '/liked', label: t('header.liked'), icon: 'heart' },
          { to: '/my-projects', label: t('header.myProjects'), icon: 'layers' },
        ]
      : []),
    ...(user?.role === 'admin'
      ? [{ to: '/admin/users', label: t('header.admin'), icon: 'shield' }]
      : []),
  ];

  const closeMenu = () => setMenuOpen(false);

  return (
    <div className="site-header">
      <div className="topline">
        <div className="wrap topline__inner">
          <span className="topline__item topline__item--live">
            <i className="status-dot" />
            {t('header.toplineLeft')}
          </span>
          <span className="topline__slogan">{t('header.toplineSlogan')}</span>
          <span className="topline__item topline__item--accent">
            {t('header.toplineRight')}
            <Icon name="arrow-up-right" />
          </span>
        </div>
      </div>

      <header className="header">
        <div className="wrap header__inner">
          <Link to="/" className="logo" aria-label="GameLib — на главную" onClick={closeMenu}>
            <span className="logo__mark">
              <Icon name="gamepad-2" />
            </span>
            <span className="logo__copy">
              <span className="logo__text">
                Game<span>Lib</span>
              </span>
            </span>
          </Link>

          <nav className="nav" aria-label={t('header.mainNav')}>
            {navItems.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={`nav__link ${isActive(item.to) ? 'is-active' : ''}`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="header__actions">
            <button
              type="button"
              className="icon-btn header__theme"
              onClick={toggleTheme}
              title={t('header.toggleTheme')}
              aria-label={t('header.toggleTheme')}
              aria-pressed={theme === 'dark'}
            >
              <Icon name={theme === 'light' ? 'moon' : 'sun'} />
            </button>

            <button
              type="button"
              className="lang-btn"
              onClick={toggleLanguage}
              aria-label={t('header.toggleLanguage')}
              title={t('header.toggleLanguage')}
            >
              <Icon name="languages" />
              {i18n.language === 'ru' ? 'EN' : 'RU'}
            </button>

            {isAuthenticated ? (
              <Link to="/profile" className="avatar-btn" onClick={closeMenu}>
                <img
                  src={getAvatarUrl(user?.avatar_url, user?.username || '')}
                  alt={user?.username}
                  className="avatar avatar--header"
                />
                <span className="avatar-btn__name">{user?.username}</span>
                <Icon name="chevron-down" className="avatar-btn__chevron" />
              </Link>
            ) : (
              <Link to="/login" className="btn btn--primary btn--sm header__login" onClick={closeMenu}>
                <Icon name="user-round" />
                {t('header.login')}
              </Link>
            )}

            <button
              type="button"
              className="menu-btn"
              onClick={() => setMenuOpen((open) => !open)}
              aria-label={menuOpen ? t('header.closeMenu') : t('header.openMenu')}
              aria-expanded={menuOpen}
            >
              <Icon name={menuOpen ? 'x' : 'menu'} />
            </button>
          </div>
        </div>

        {menuOpen && (
          <div className="mobile-nav">
            <div className="wrap mobile-nav__inner">
              <span className="mono mobile-nav__label">{t('header.navigation')}</span>
              <nav aria-label={t('header.mainNav')}>
                {navItems.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`mobile-nav__link ${isActive(item.to) ? 'is-active' : ''}`}
                    onClick={closeMenu}
                  >
                    <Icon name={item.icon} />
                    {item.label}
                    <Icon name="arrow-up-right" className="mobile-nav__arrow" />
                  </Link>
                ))}
              </nav>

              <div className="mobile-nav__foot">
                <button
                  type="button"
                  className="icon-btn"
                  onClick={toggleTheme}
                  aria-label={t('header.toggleTheme')}
                  title={t('header.toggleTheme')}
                >
                  <Icon name={theme === 'light' ? 'moon' : 'sun'} />
                </button>
                {isAuthenticated ? (
                  <>
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm"
                      onClick={() => {
                        closeMenu();
                        navigate('/profile');
                      }}
                    >
                      <Icon name="settings" />
                      {t('header.profile')}
                    </button>
                    <span className="mobile-nav__user mono">
                      <i className="status-dot status-dot--green" />
                      {user?.username}
                    </span>
                  </>
                ) : (
                  <button
                    type="button"
                    className="btn btn--primary btn--sm"
                    onClick={() => {
                      closeMenu();
                      navigate('/login');
                    }}
                  >
                    <Icon name="user-round" />
                    {t('header.login')}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </header>
    </div>
  );
}

export default Header;
