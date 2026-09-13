import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth, type SocialLink, type User } from '../../context/AuthContext';
import './ProfilePage.css';

function ProfilePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, updateUser, updatePassword, logout, setUser } = useAuth();
  const [isEditing, setIsEditing] = useState(false);

  const [editUsername, setEditUsername] = useState(user?.username || '');
  const [editAvatar, setEditAvatar] = useState(user?.avatar_url || '');
  const [editBio, setEditBio] = useState(user?.bio || '');
  const [editLinks, setEditLinks] = useState<SocialLink[]>(user?.socialLinks || []);
  const [newLinkName, setNewLinkName] = useState('');
  const [newLinkUrl, setNewLinkUrl] = useState('');
  const [editEmail, setEditEmail] = useState(user?.email || '');
  const [editPassword, setEditPassword] = useState('');
  const [editConfirmPassword, setEditConfirmPassword] = useState('');

  useEffect(() => {
    if (user) {
      setEditUsername(user.username);
      setEditAvatar(user.avatar_url || '');
      setEditBio(user.bio || '');
      setEditLinks(user.socialLinks || []);
      setEditEmail(user.email);
    }
  }, [user]);

  if (!user) {
    navigate('/login');
    return null;
  }

const syncSocialLinks = async () => {
  const token = localStorage.getItem('token');
  const currentLinks = user?.socialLinks || [];
  
  const linksToDelete = currentLinks.filter(
    current => !editLinks.some(edit => edit.id === current.id)
  );
  
  const linksToAdd = editLinks.filter(
    edit => !currentLinks.some(current => current.id === edit.id)
  );

  for (const link of linksToDelete) {
    await fetch(`http://localhost:5000/api/profile/social-links/${link.id}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
  }

  for (const link of linksToAdd) {
    await fetch('http://localhost:5000/api/profile/social-links', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        name: link.name,
        url: link.url
      })
    });
  }
};

  const handleSave = async () => {
  try {
    const updates: Partial<User> = {
      username: editUsername,
      avatar_url: editAvatar,
      bio: editBio,
    };

    if (editEmail && editEmail !== user.email) {
      updates.email = editEmail;
    }

    await updateUser(updates);

    if (editPassword) {
      if (editPassword !== editConfirmPassword) {
        alert(t('profile.passwordsDoNotMatch'));
        return;
      }
      if (editPassword.length < 6) {
        alert(t('profile.passwordTooShort'));
        return;
      }
      await updatePassword(editPassword);
    }

    await syncSocialLinks();

    const token = localStorage.getItem('token');
    const response = await fetch('http://localhost:5000/api/auth/me', {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (response.ok) {
      const data = await response.json();
      setUser(data.user);
    }

    setIsEditing(false);
    setEditPassword('');
    setEditConfirmPassword('');
  } catch (error) {
    console.error('Error saving profile:', error);
    alert('Ошибка при сохранении профиля');
  }
};

  const handleCancel = () => {
    setEditUsername(user.username);
    setEditAvatar(user.avatar_url || '');
    setEditBio(user.bio || '');
    setEditLinks(user.socialLinks || []);
    setEditEmail(user.email);
    setEditPassword('');
    setEditConfirmPassword('');
    setNewLinkName('');
    setNewLinkUrl('');
    setIsEditing(false);
  };

  const handleAddLink = () => {
    if (!newLinkName.trim() || !newLinkUrl.trim()) return;

    const newLink: SocialLink = {
      id: Date.now(),
      name: newLinkName.trim(),
      url: newLinkUrl.trim(),
    };

    setEditLinks([...editLinks, newLink]);
    setNewLinkName('');
    setNewLinkUrl('');
  };

  const handleRemoveLink = (id: number) => {
    setEditLinks(editLinks.filter(link => link.id !== id));
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="profile-page">
      <div className="profile-page__layout">
        <div className="profile-page__main">
          <div className="profile-page__header">
            <button 
              className="profile-page__back-btn" 
              onClick={() => navigate(-1)}
              aria-label={t('profile.back')}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="15 18 9 12 15 6"></polyline>
              </svg>
            </button>
            <h1 className="profile-page__title">{t('profile.profileTitle')}</h1>
            <button 
              className="profile-page__edit-btn"
              onClick={() => setIsEditing(true)}
              aria-label={t('profile.edit')}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="3"></circle>
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
              </svg>
            </button>
          </div>

          <div className="profile-page__content">
            {isEditing ? (
              <div className="profile-page__edit-form">
                <div className="profile-page__field">
                  <label className="profile-page__label">{t('profile.avatar')}</label>
                  <input
                    type="text"
                    className="profile-page__input"
                    value={editAvatar}
                    onChange={(e) => setEditAvatar(e.target.value)}
                    placeholder="Avatar URL"
                  />
                  {editAvatar && (
                    <img src={editAvatar} alt="Avatar preview" className="profile-page__avatar-preview" />
                  )}
                </div>

                <div className="profile-page__field">
                  <label className="profile-page__label">{t('profile.username')}</label>
                  <input
                    type="text"
                    className="profile-page__input"
                    value={editUsername}
                    onChange={(e) => setEditUsername(e.target.value)}
                  />
                </div>

                <div className="profile-page__field">
                  <label className="profile-page__label">{t('profile.bio')}</label>
                  <textarea
                    className="profile-page__textarea"
                    value={editBio}
                    onChange={(e) => setEditBio(e.target.value)}
                    placeholder={t('profile.bioPlaceholder')}
                    rows={5}
                  />
                </div>

                <div className="profile-page__actions">
                  <button className="profile-page__btn profile-page__btn--primary" onClick={handleSave}>
                    {t('profile.save')}
                  </button>
                  <button className="profile-page__btn profile-page__btn--secondary" onClick={handleCancel}>
                    {t('profile.cancel')}
                  </button>
                </div>
              </div>
            ) : (
              <div className="profile-page__view">
                <div className="profile-page__identity">
                  <img 
                    src={user.avatar_url || `https://ui-avatars.com/api/?name=${user.username}&background=0d6efd&color=fff`}
                    alt={user.username}
                    className="profile-page__avatar"
                  />
                  <div className="profile-page__identity-info">
                    <h2 className="profile-page__username">{user.username}</h2>
                  </div>
                </div>
                <div className="profile-page__bio-section">
                  {user.bio ? (
                    <p className="profile-page__bio">{user.bio}</p>
                  ) : (
                    <p className="profile-page__bio-empty">{t('profile.noBio')}</p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        <aside className="profile-page__sidebar">
          <div className="profile-sidebar">
            <h3 className="profile-sidebar__title">{t('profile.socialLinks')}</h3>
            
            {isEditing ? (
              <div className="profile-sidebar__edit">
                <div className="profile-sidebar__add-link">
                  <input
                    type="text"
                    className="profile-sidebar__input"
                    placeholder={t('profile.linkNamePlaceholder')}
                    value={newLinkName}
                    onChange={(e) => setNewLinkName(e.target.value)}
                  />
                  <input
                    type="text"
                    className="profile-sidebar__input"
                    placeholder={t('profile.linkUrlPlaceholder')}
                    value={newLinkUrl}
                    onChange={(e) => setNewLinkUrl(e.target.value)}
                  />
                  <button 
                    className="profile-sidebar__add-btn"
                    onClick={handleAddLink}
                    disabled={!newLinkName.trim() || !newLinkUrl.trim()}
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="12" y1="5" x2="12" y2="19"></line>
                      <line x1="5" y1="12" x2="19" y2="12"></line>
                    </svg>
                  </button>
                </div>

                <div className="profile-sidebar__links-list">
                  {editLinks.map(link => (
                    <div key={link.id} className="profile-sidebar__link-item">
                      <div className="profile-sidebar__link-info">
                        <span className="profile-sidebar__link-name">{link.name}</span>
                        <span className="profile-sidebar__link-url">{link.url}</span>
                      </div>
                      <button 
                        className="profile-sidebar__remove-btn"
                        onClick={() => handleRemoveLink(link.id)}
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <line x1="18" y1="6" x2="6" y2="18"></line>
                          <line x1="6" y1="6" x2="18" y2="18"></line>
                        </svg>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="profile-sidebar__view">
                {user.socialLinks && user.socialLinks.length > 0 ? (
                  <div className="profile-sidebar__links-list">
                    {user.socialLinks.map(link => (
                      <a 
                        key={link.id}
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="profile-sidebar__link"
                      >
                        <span className="profile-sidebar__link-name">{link.name}</span>
                      </a>
                    ))}
                  </div>
                ) : (
                  <p className="profile-sidebar__empty">{t('profile.noLinks')}</p>
                )}
              </div>
            )}

            {isEditing && (
              <div className="profile-sidebar__account">
                <h3 className="profile-sidebar__title">{t('profile.account')}</h3>
                
                <div className="profile-sidebar__field">
                  <label className="profile-sidebar__label">{t('profile.email')}</label>
                  <input
                    type="email"
                    className="profile-sidebar__input"
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    placeholder="Email"
                  />
                </div>

                <div className="profile-sidebar__field">
                  <label className="profile-sidebar__label">{t('profile.newPassword')}</label>
                  <input
                    type="password"
                    className="profile-sidebar__input"
                    value={editPassword}
                    onChange={(e) => setEditPassword(e.target.value)}
                    placeholder={t('profile.passwordPlaceholder')}
                  />
                </div>

                <div className="profile-sidebar__field">
                  <label className="profile-sidebar__label">{t('profile.confirmPassword')}</label>
                  <input
                    type="password"
                    className="profile-sidebar__input"
                    value={editConfirmPassword}
                    onChange={(e) => setEditConfirmPassword(e.target.value)}
                    placeholder={t('profile.confirmPasswordPlaceholder')}
                  />
                </div>
              </div>
            )}

            <button 
              className="profile-sidebar__logout-btn"
              onClick={handleLogout}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                <polyline points="16 17 21 12 16 7"></polyline>
                <line x1="21" y1="12" x2="9" y2="12"></line>
              </svg>
              {t('profile.logout')}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default ProfilePage;