import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ApiError } from '../../services/api';
import { getApiErrorMessage } from '../../utils/errors';
import Input from '../../components/Input/Input';
import Button from '../../components/Button/Button';
import Icon from '../../components/Icon/Icon';
import './LoginPage.css';

type Mode = 'login' | 'register';

const AUTH_ERROR_KEYS: Record<string, string> = {
  INVALID_CREDENTIALS: 'login.errors.invalidCredentials',
  USER_EXISTS: 'login.errors.userExists',
  BANNED: 'login.errors.banned',
  VALIDATION_ERROR: 'login.errors.validation',
};

function LoginPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { login, register } = useAuth();
  const [mode, setMode] = useState<Mode>('login');
  const [error, setError] = useState('');

  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      if (mode === 'register') {
        if (password !== confirmPassword) {
          setError(t('login.errors.passwordMismatch'));
          return;
        }
        if (password.length < 6) {
          setError(t('login.errors.passwordTooShort'));
          return;
        }

        const success = await register(username, email, password);
        if (success) {
          navigate('/');
        }
      } else {
        const success = await login(username, password);
        if (success) {
          navigate('/');
        }
      }
    } catch (err) {
      const code = err instanceof ApiError ? err.code : undefined;
      const key = code ? AUTH_ERROR_KEYS[code] : undefined;

      if (key) {
        setError(t(key));
      } else {
        setError(getApiErrorMessage(err, t, 'common.error'));
      }
    }
  };

  const toggleMode = () => {
    setMode(mode === 'login' ? 'register' : 'login');
    setError('');
    setEmail('');
    setUsername('');
    setPassword('');
    setConfirmPassword('');
  };

  return (
    <div className="auth-page">
      <div className="wrap auth-page__grid">
        <aside className="auth-brief">
          <div className="auth-brief__top">
            <Link to="/" className="auth-brief__logo">
              <span className="auth-brief__mark">
                <Icon name="gamepad-2" />
              </span>
              <span>
                Game<b>Lib</b>
              </span>
            </Link>
          </div>

          <div className="auth-brief__body">
            <span className="kicker">{t('login.panelKicker')}</span>
            <h2 className="auth-brief__title">
              {t('login.panelLine1')}
              <span>{t('login.panelLine2')}</span>
            </h2>
            <p className="auth-brief__text">{t('login.subtitle')}</p>

            <figure className="auth-brief__motto">
              <figcaption className="mono">{t('home.mottoLabel')}</figcaption>
              <blockquote>{t('home.motto')}</blockquote>
            </figure>

            <ul className="auth-brief__list">
              <li>
                <Icon name="layers" />
                {t('login.panelBullet1')}
              </li>
              <li>
                <Icon name="book-open" />
                {t('login.panelBullet2')}
              </li>
              <li>
                <Icon name="users" />
                {t('login.panelBullet3')}
              </li>
            </ul>
          </div>

          <div className="auth-brief__foot mono">
            <span>
              <i className="status-dot status-dot--green" />
              {t('footer.status')}
            </span>
            <span>© 2026 GameLib</span>
          </div>
        </aside>

        <section className="auth-form-panel">
          <div className="auth-form-panel__head">
            <span className="auth-form-panel__step">
              {t('login.formKicker')}
            </span>
            <span className="status-dot" />
          </div>

          <h1 className="auth-form-panel__title">
            {mode === 'login' ? t('login.loginButton') : t('login.registerButton')}
          </h1>
          <p className="auth-form-panel__sub">{t('login.formHint')}</p>

          <form className="auth-form" onSubmit={handleSubmit}>
            {mode === 'register' && (
              <Input
                type="email"
                placeholder={t('login.email')}
                value={email}
                onChange={setEmail}
                label={t('login.email')}
              />
            )}

            <Input
              type="text"
              placeholder={t('login.username')}
              value={username}
              onChange={setUsername}
              label={t('login.username')}
            />

            <Input
              type="password"
              placeholder={t('login.password')}
              value={password}
              onChange={setPassword}
              label={t('login.password')}
            />

            {mode === 'register' && (
              <Input
                type="password"
                placeholder={t('login.confirmPassword')}
                value={confirmPassword}
                onChange={setConfirmPassword}
                label={t('login.confirmPassword')}
              />
            )}

            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}

            <Button type="submit" variant="primary">
              {mode === 'login' ? t('login.loginButton') : t('login.registerButton')}
            </Button>
          </form>

          <div className="auth-form-panel__switch">
            <span>{mode === 'login' ? t('login.noAccount') : t('login.hasAccount')}</span>
            <button type="button" className="auth-form-panel__link" onClick={toggleMode}>
              {mode === 'login' ? t('login.createAccount') : t('login.signIn')}
              <Icon name="arrow-up-right" />
            </button>
          </div>

          <button
            type="button"
            className="auth-form-panel__guest"
            onClick={() => navigate('/')}
          >
            <Icon name="eye" />
            {t('login.continueWithoutLogin')}
          </button>
        </section>
      </div>
    </div>
  );
}

export default LoginPage;
