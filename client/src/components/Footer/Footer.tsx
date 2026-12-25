import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import Icon from '../Icon/Icon';
import './Footer.css';

function Footer() {
  const { t } = useTranslation();
  const { isAuthenticated, user } = useAuth();

  return (
    <footer className="site-footer">
      <div className="wrap site-footer__top">
        <div className="site-footer__brand">
          <Link to="/" className="site-footer__logo">
            <span className="site-footer__mark">
              <Icon name="gamepad-2" />
            </span>
            <span className="site-footer__wordmark">
              Game<span>Lib</span>
            </span>
          </Link>
          <p>{t('footer.tagline')}</p>
          <span className="site-footer__status mono">
            <i className="status-dot status-dot--green" />
            {t('footer.status')}
          </span>
        </div>

        <div className="site-footer__col">
          <span className="mono site-footer__col-title">{t('footer.catalog')}</span>
          <Link to="/">{t('footer.allGames')}</Link>
          {isAuthenticated && <Link to="/liked">{t('footer.favorites')}</Link>}
          {isAuthenticated && <Link to="/my-projects">{t('footer.myProjects')}</Link>}
        </div>

        <div className="site-footer__col">
          <span className="mono site-footer__col-title">{t('footer.account')}</span>
          {isAuthenticated ? (
            <>
              <Link to="/profile">{t('footer.profile')}</Link>
              {user?.role === 'admin' && <Link to="/admin/users">{t('footer.admin')}</Link>}
            </>
          ) : (
            <Link to="/login">{t('footer.login')}</Link>
          )}
          <Link to="/login">{t('footer.start')}</Link>
        </div>

        <div className="site-footer__col site-footer__col--wide">
          <span className="mono site-footer__col-title">{t('footer.platform')}</span>
          <p className="site-footer__about">{t('footer.about')}</p>
          <span className="site-footer__note mono">
            <Icon name="badge-check" />
            {t('footer.note')}
          </span>
        </div>
      </div>

      <div className="wrap site-footer__bottom">
        <span className="mono">© 2026 GameLib</span>
        <span className="mono">{t('footer.rights')}</span>
        <span className="mono site-footer__made">
          <Icon name="code-2" />
          {t('footer.made')}
        </span>
      </div>
    </footer>
  );
}

export default Footer;
