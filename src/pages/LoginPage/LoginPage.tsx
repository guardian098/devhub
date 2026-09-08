import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Input from '../../components/Input/Input';
import Button from '../../components/Button/Button';
import './LoginPage.css';

type Mode = 'login' | 'register';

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (mode === 'login') {
      const success = login(username, password);
      if (success) {
        navigate('/');
      } else {
        setError(t('login.errors.invalidCredentials'));
      }
    } else {
      if (password !== confirmPassword) {
        setError(t('login.errors.passwordMismatch'));
        return;
      }
      
      if (password.length < 6) {
        setError(t('login.errors.passwordTooShort'));
        return;
      }

      const success = register(email, username, password);
      if (success) {
        navigate('/');
      } else {
        setError(t('login.errors.userExists'));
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

  const handleContinueWithoutLogin = () => {
    navigate('/');
  };

  return (
    <div className="login-page">
      <div className="login-container">
        <div className="login-header">
          <div className="login-logo"></div>
          <h1 className="login-title">{t('login.title')}</h1>
          <p className="login-subtitle">
            {t('login.subtitle')}
          </p>
        </div>

        <form className="login-form" onSubmit={handleSubmit}>
          {error && <div className="login-error">{error}</div>}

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

          <Button type="submit" variant="primary">
            {mode === 'login' ? t('login.loginButton') : t('login.registerButton')}
          </Button>
        </form>

        <div className="login-footer">
          <p className="login-footer-text">
            {mode === 'login' 
              ? t('login.noAccount')
              : t('login.hasAccount')}
          </p>
          <button 
            className="login-toggle-btn" 
            onClick={toggleMode}
          >
            {mode === 'login' ? t('login.createAccount') : t('login.signIn')}
          </button>
          
          <div className="login-divider"></div>
          
          <button 
            className="login-continue-btn" 
            onClick={handleContinueWithoutLogin}
          >
            {t('login.continueWithoutLogin')}
          </button>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;