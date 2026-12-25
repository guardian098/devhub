import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Icon from '../../components/Icon/Icon';
import './NotFoundPage.css';

function NotFoundPage() {
  const { t } = useTranslation();

  return (
    <div className="not-found">
      <div className="wrap not-found__inner">
        <div className="not-found__copy">
          <span className="kicker">{t('notFound.kicker')}</span>
          <p className="not-found__code" aria-hidden="true">
            404
          </p>
          <h1 className="not-found__title">{t('notFound.title')}</h1>
          <p className="not-found__text">{t('notFound.text')}</p>

          <div className="not-found__actions">
            <Link to="/" className="btn btn--primary">
              <Icon name="layout-grid" />
              {t('notFound.goHome')}
            </Link>
            <Link to="/my-projects" className="btn btn--ghost">
              <Icon name="layers" />
              {t('notFound.myProjects')}
            </Link>
          </div>
        </div>

        <aside className="not-found__telemetry">
          <div className="panel__head">
            <h2>{t('notFound.telemetry')}</h2>
          </div>
          <dl>
            <div>
              <dt>{t('notFound.status')}</dt>
              <dd className="not-found__status">
                <i className="status-dot" />
                missing
              </dd>
            </div>
            <div>
              <dt>{t('notFound.route')}</dt>
              <dd>/unknown</dd>
            </div>
            <div>
              <dt>{t('notFound.suggestion')}</dt>
              <dd>{t('notFound.suggestionValue')}</dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  );
}

export default NotFoundPage;
