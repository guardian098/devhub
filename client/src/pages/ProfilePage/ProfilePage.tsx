import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { profileAPI, type ProfileUpdate } from '../../api/profile';
import { projectsAPI } from '../../api/projects';
import { useAuth, type SocialLink } from '../../context/AuthContext';
import { normalizeLanguage } from '../../i18n';
import { getApiErrorMessage } from '../../utils/errors';
import { formatDate, getAvatarUrl } from '../../utils/display';
import type {
  Project,
  ProjectLikeState,
  PublicProfile,
} from '../../types/models';
import Icon from '../../components/Icon/Icon';
import ProjectCard from '../../components/ProjectCard/ProjectCard';
import './ProfilePage.css';

const AVATAR_MAX_SIZE = 5 * 1024 * 1024;
const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

interface PublicProfileState {
  profile: PublicProfile;
  projects: Project[];
}

function isHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function ProfilePage() {
  const { t, i18n } = useTranslation();
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, updateUser, updatePassword, logout, setUser } = useAuth();
  const [isEditing, setIsEditing] = useState(false);

  const hasPublicParam = id !== undefined;
  const publicId = Number(id);
  const isValidPublicId = Number.isInteger(publicId) && publicId > 0;
  const isPublicView = hasPublicParam && isValidPublicId;

  const [editUsername, setEditUsername] = useState(user?.username || '');
  const [editAvatar, setEditAvatar] = useState(user?.avatar_url || '');
  const [editBio, setEditBio] = useState(user?.bio || '');
  const [editLanguage, setEditLanguage] = useState<'ru' | 'en'>(
    normalizeLanguage(user?.language),
  );
  const [editLinks, setEditLinks] = useState<SocialLink[]>(user?.socialLinks || []);
  const [newLinkName, setNewLinkName] = useState('');
  const [newLinkUrl, setNewLinkUrl] = useState('');
  const [editEmail, setEditEmail] = useState(user?.email || '');
  const [editPassword, setEditPassword] = useState('');
  const [editConfirmPassword, setEditConfirmPassword] = useState('');
  const [saveError, setSaveError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState('');
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const tempLinkId = useRef(-1);

  const [publicState, setPublicState] = useState<PublicProfileState | null>(null);
  const [publicError, setPublicError] = useState<{
    id: number;
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!isPublicView) return;

    let cancelled = false;

    Promise.all([
      profileAPI.getById(publicId),
      projectsAPI.list({ author: publicId, limit: 24 }),
    ])
      .then(([profileData, projectsData]) => {
        if (cancelled) return;
        setPublicState({
          profile: profileData.user,
          projects: projectsData.projects,
        });
      })
      .catch((error) => {
        if (cancelled) return;
        setPublicState(null);
        setPublicError({
          id: publicId,
          message: getApiErrorMessage(error, t, 'profile.loadError'),
        });
      });

    return () => {
      cancelled = true;
    };
  }, [isPublicView, publicId, t]);

  const isPublicLoading =
    isPublicView &&
    publicState?.profile.id !== publicId &&
    publicError?.id !== publicId;

  const syncSocialLinks = async () => {
    const currentLinks = user?.socialLinks || [];

    const linksToDelete = currentLinks.filter(
      current => !editLinks.some(edit => edit.id === current.id),
    );
    const linksToAdd = editLinks.filter(
      edit => !currentLinks.some(current => current.id === edit.id),
    );

    for (const link of linksToDelete) {
      await profileAPI.deleteSocialLink(link.id);
    }

    for (const link of linksToAdd) {
      await profileAPI.addSocialLink({ name: link.name, url: link.url });
    }
  };

  const handleSave = async () => {
    setSaveError('');

    if (editPassword) {
      if (editPassword !== editConfirmPassword) {
        setSaveError(t('profile.passwordsDoNotMatch'));
        return;
      }
      if (editPassword.length < 6) {
        setSaveError(t('profile.passwordTooShort'));
        return;
      }
    }

    const updates: ProfileUpdate = {
      username: editUsername,
      avatar_url: editAvatar,
      bio: editBio,
      language: editLanguage,
    };

    if (editEmail && editEmail !== user?.email) {
      updates.email = editEmail;
    }

    setIsSaving(true);
    try {
      await updateUser(updates);

      if (editPassword) {
        await updatePassword(editPassword);
      }

      await syncSocialLinks();

      const data = await profileAPI.getMe();
      setUser(data.user);
      setEditUsername(data.user.username);
      setEditAvatar(data.user.avatar_url || '');
      setEditBio(data.user.bio || '');
      setEditLanguage(normalizeLanguage(data.user.language));
      setEditEmail(data.user.email);
      setEditLinks(data.user.socialLinks || []);

      setIsEditing(false);
      setEditPassword('');
      setEditConfirmPassword('');
      setNewLinkName('');
      setNewLinkUrl('');
    } catch (error) {
      setSaveError(getApiErrorMessage(error, t, 'profile.saveError'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    if (!user) return;

    setEditUsername(user.username);
    setEditAvatar(user.avatar_url || '');
    setEditBio(user.bio || '');
    setEditLanguage(normalizeLanguage(user.language));
    setEditLinks(user.socialLinks || []);
    setEditEmail(user.email);
    setEditPassword('');
    setEditConfirmPassword('');
    setNewLinkName('');
    setNewLinkUrl('');
    setAvatarError('');
    setIsEditing(false);
  };

  const handleAvatarFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!AVATAR_TYPES.includes(file.type)) {
      setAvatarError(t('profile.avatarTypeError'));
      return;
    }

    if (file.size > AVATAR_MAX_SIZE) {
      setAvatarError(t('profile.avatarSizeError'));
      return;
    }

    setAvatarError('');
    setIsUploadingAvatar(true);

    try {
      const data = await profileAPI.uploadAvatar(file);
      const url = data.images[0]?.url;
      if (!url) throw new Error('No uploaded image URL');
      setEditAvatar(url);
    } catch (error) {
      setAvatarError(getApiErrorMessage(error, t, 'profile.avatarUploadError'));
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleAddLink = () => {
    const name = newLinkName.trim();
    const url = newLinkUrl.trim();
    if (!name || !url) return;

    if (!isHttpUrl(url)) {
      setSaveError(t('profile.invalidUrl'));
      return;
    }

    const newLink: SocialLink = {
      id: tempLinkId.current--,
      name,
      url,
    };

    setSaveError('');
    setEditLinks(current => [...current, newLink]);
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

  const handleProjectLikeChange = (projectId: number, state: ProjectLikeState) => {
    setPublicState((current) =>
      current
        ? {
            ...current,
            projects: current.projects.map((project) =>
              project.id === projectId ? { ...project, ...state } : project,
            ),
          }
        : current,
    );
  };

  if (hasPublicParam && !isValidPublicId) {
    return (
      <div className="page profile-page">
        <div className="wrap">
          <div className="state state--error">
            <Icon name="user-x" />
            <strong>{t('profile.profileNotFound')}</strong>
            <p>{t('common.errors.notFound')}</p>
            <Link to="/" className="btn btn--ghost btn--sm">
              <Icon name="arrow-left" />
              {t('profile.backToCatalog')}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!isPublicView && !user) {
    return <Navigate to="/login" replace />;
  }

  if (isPublicView) {
    const profile = publicState?.profile;
    const isOwnProfile = user?.id === profile?.id;

    return (
      <div className="page profile-page">
        <div className="wrap">
          <header className="page-head">
            <div className="page-head__main">
              <span className="kicker">{t('profile.publicKicker')}</span>
              <h1>{profile?.username ?? t('profile.profileTitle')}</h1>
              <p className="page-head__note">{t('profile.publicNote')}</p>
            </div>
            {isOwnProfile ? (
              <Link to="/profile" className="btn btn--primary btn--sm">
                <Icon name="pencil" />
                {t('profile.edit')}
              </Link>
            ) : (
              <Link to="/" className="btn btn--ghost btn--sm">
                <Icon name="arrow-left" />
                {t('profile.backToCatalog')}
              </Link>
            )}
          </header>

          {isPublicLoading ? (
            <div className="state">
              <span className="status-dot" />
              <p>{t('common.loading')}</p>
            </div>
          ) : publicError && publicError.id === publicId ? (
            <div className="state state--error">
              <Icon name="user-x" />
              <strong>{t('profile.loadError')}</strong>
              <p>{publicError.message}</p>
              <Link to="/" className="btn btn--ghost btn--sm">
                <Icon name="arrow-left" />
                {t('profile.backToCatalog')}
              </Link>
            </div>
          ) : !profile ? (
            <div className="state state--error">
              <Icon name="user-x" />
              <strong>{t('profile.loadError')}</strong>
              <Link to="/" className="btn btn--ghost btn--sm">
                <Icon name="arrow-left" />
                {t('profile.backToCatalog')}
              </Link>
            </div>
          ) : (
            <>
              <div className="profile-layout">
                <div className="profile-layout__main">
                  <div className="profile-card">
                    <div className="profile-card__banner">
                      <span>{t('profile.publicKicker')}</span>
                      <span className="badge badge--green">
                        <i className="status-dot status-dot--green" />
                        {t('profile.active')}
                      </span>
                    </div>

                    <div className="profile-card__body">
                      <img
                        src={getAvatarUrl(profile.avatar_url, profile.username)}
                        alt={profile.username}
                        className="profile-card__avatar"
                      />

                      <div className="profile-card__identity">
                        <span className="mono">{t('profile.developer')}</span>
                        <h2>{profile.username}</h2>
                      </div>

                      <p
                        className={
                          profile.bio
                            ? 'profile-card__bio'
                            : 'profile-card__bio is-empty'
                        }
                      >
                        {profile.bio || t('profile.noBio')}
                      </p>

                      <div className="profile-card__meta">
                        <span>
                          <Icon name="badge-check" />
                          {profile.role === 'admin'
                            ? t('admin.roleAdmin')
                            : t('admin.roleUser')}
                        </span>
                        <span>
                          <Icon name="calendar" />
                          {t('profile.memberSince')}{' '}
                          {formatDate(profile.created_at, i18n.language)}
                        </span>
                        <span>
                          <Icon name="globe" />
                          {profile.language === 'en' ? 'English' : 'Русский'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <aside className="profile-layout__aside">
                  <div className="profile-side">
                    <div className="panel__head">
                      <h3>{t('profile.socialLinks')}</h3>
                      <Icon name="link" />
                    </div>

                    {profile.socialLinks.length > 0 ? (
                      <div className="profile-side__links">
                        {profile.socialLinks.map((link) =>
                          isHttpUrl(link.url) ? (
                            <a
                              key={link.id}
                              href={link.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="profile-side__link"
                            >
                              <Icon name="external-link" />
                              <b>{link.name}</b>
                              <Icon
                                name="arrow-up-right"
                                className="profile-side__arrow"
                              />
                            </a>
                          ) : (
                            <span key={link.id} className="profile-side__link">
                              <Icon name="link" />
                              <b>{link.name}</b>
                            </span>
                          ),
                        )}
                      </div>
                    ) : (
                      <p className="profile-side__empty">
                        {t('profile.noLinks')}
                      </p>
                    )}
                  </div>
                </aside>
              </div>

              <section className="profile-projects">
                <div className="profile-projects__head">
                  <h2>{t('profile.publishedProjects')}</h2>
                </div>

                {publicState && publicState.projects.length > 0 ? (
                  <div className="profile-projects__grid">
                    {publicState.projects.map((project) => (
                      <ProjectCard
                        key={project.id}
                        project={project}
                        onLikeChange={handleProjectLikeChange}
                      />
                    ))}
                  </div>
                ) : (
                  <p className="profile-projects__empty">
                    {t('profile.noPublishedProjects')}
                  </p>
                )}
              </section>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="page profile-page">
      <div className="wrap">
        <header className="page-head">
          <div className="page-head__main">
            <span className="kicker">{t('profile.kicker')}</span>
            <h1>{t('profile.profileTitle')}</h1>
            <p className="page-head__note">{t('profile.note')}</p>
          </div>
          {!isEditing && (
            <button
              type="button"
              className="btn btn--primary btn--sm"
              onClick={() => setIsEditing(true)}
            >
              <Icon name="pencil" />
              {t('profile.edit')}
            </button>
          )}
        </header>

        <div className="profile-layout">
          <div className="profile-layout__main">
            {isEditing ? (
              <div className="panel profile-edit">
                <div className="panel__head">
                  <h3>{t('profile.edit')}</h3>
                </div>

                <div className="profile-edit__grid">
                  <div className="field profile-edit__wide">
                    <span>{t('profile.avatar')}</span>
                    <div className="avatar-upload">
                      <span className="avatar-upload__preview">
                        {editAvatar ? (
                          <img
                            src={getAvatarUrl(editAvatar, editUsername)}
                            alt={t('profile.avatarPreview')}
                          />
                        ) : (
                          <Icon name="user-round" />
                        )}
                      </span>

                      <div className="avatar-upload__actions">
                        <input
                          ref={avatarInputRef}
                          type="file"
                          accept={AVATAR_TYPES.join(',')}
                          onChange={handleAvatarFile}
                          hidden
                        />
                        <div className="avatar-upload__buttons">
                          <button
                            type="button"
                            className="btn btn--ghost btn--sm"
                            onClick={() => avatarInputRef.current?.click()}
                            disabled={isUploadingAvatar || isSaving}
                          >
                            <Icon name="image-plus" />
                            {isUploadingAvatar
                              ? t('profile.avatarUploading')
                              : t('profile.avatarUpload')}
                          </button>
                          {editAvatar && (
                            <button
                              type="button"
                              className="btn btn--danger btn--sm"
                              onClick={() => setEditAvatar('')}
                              disabled={isUploadingAvatar || isSaving}
                            >
                              <Icon name="trash-2" />
                              {t('profile.avatarRemove')}
                            </button>
                          )}
                        </div>
                        <span className="mono">{t('profile.avatarHint')}</span>
                      </div>
                    </div>
                    {avatarError && <p className="form-error">{avatarError}</p>}
                  </div>

                  <label className="field">
                    <span>{t('profile.username')}</span>
                    <input
                      type="text"
                      value={editUsername}
                      onChange={(e) => setEditUsername(e.target.value)}
                    />
                  </label>

                  <label className="field">
                    <span>{t('profile.language')}</span>
                    <select
                      value={editLanguage}
                      onChange={(e) =>
                        setEditLanguage(e.target.value === 'en' ? 'en' : 'ru')
                      }
                    >
                      <option value="ru">Русский</option>
                      <option value="en">English</option>
                    </select>
                  </label>

                  <label className="field profile-edit__wide">
                    <span>{t('profile.bio')}</span>
                    <textarea
                      value={editBio}
                      onChange={(e) => setEditBio(e.target.value)}
                      placeholder={t('profile.bioPlaceholder')}
                      rows={5}
                    />
                  </label>
                </div>

                {saveError && <p className="form-error">{saveError}</p>}

                <div className="profile-edit__actions">
                  <button
                    type="button"
                    className="btn btn--dark btn--sm"
                    onClick={() => void handleSave()}
                    disabled={isSaving || isUploadingAvatar}
                  >
                    <Icon name="save" />
                    {isSaving ? t('common.saving') : t('profile.save')}
                  </button>
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    onClick={handleCancel}
                    disabled={isSaving}
                  >
                    {t('profile.cancel')}
                  </button>
                </div>
              </div>
            ) : (
              <div className="profile-card">
                <div className="profile-card__banner">
                  <span>{t('profile.kicker')}</span>
                  <span className="badge badge--green">
                    <i className="status-dot status-dot--green" />
                    {t('profile.active')}
                  </span>
                </div>

                <div className="profile-card__body">
                  <img
                    src={getAvatarUrl(user!.avatar_url, user!.username)}
                    alt={user!.username}
                    className="profile-card__avatar"
                  />

                  <div className="profile-card__identity">
                    <span className="mono">{t('profile.developer')}</span>
                    <h2>{user!.username}</h2>
                    <span className="profile-card__email">
                      <Icon name="mail" />
                      {user!.email}
                    </span>
                  </div>

                  <p
                    className={
                      user!.bio
                        ? 'profile-card__bio'
                        : 'profile-card__bio is-empty'
                    }
                  >
                    {user!.bio || t('profile.noBio')}
                  </p>

                  <div className="profile-card__meta">
                    <span>
                      <Icon name="badge-check" />
                      {user!.role === 'admin'
                        ? t('admin.roleAdmin')
                        : t('admin.roleUser')}
                    </span>
                    <span>
                      <Icon name="calendar" />
                      {t('profile.memberSince')}
                    </span>
                    <span>
                      <Icon name="globe" />
                      {user!.language === 'en' ? 'English' : 'Русский'}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          <aside className="profile-layout__aside">
            <div className="profile-side">
              <div className="panel__head">
                <h3>{t('profile.socialLinks')}</h3>
                <Icon name="link" />
              </div>

              {isEditing ? (
                <div className="profile-side__edit">
                  <div className="profile-side__add">
                    <input
                      type="text"
                      placeholder={t('profile.linkNamePlaceholder')}
                      value={newLinkName}
                      onChange={(e) => setNewLinkName(e.target.value)}
                    />
                    <input
                      type="text"
                      placeholder={t('profile.linkUrlPlaceholder')}
                      value={newLinkUrl}
                      onChange={(e) => setNewLinkUrl(e.target.value)}
                    />
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm btn--block"
                      onClick={handleAddLink}
                      disabled={!newLinkName.trim() || !newLinkUrl.trim()}
                    >
                      <Icon name="plus" />
                      {t('profile.addLink')}
                    </button>
                  </div>

                  <div className="profile-side__links">
                    {editLinks.length === 0 ? (
                      <p className="profile-side__empty">{t('profile.noLinks')}</p>
                    ) : (
                      editLinks.map((link) => (
                        <div key={link.id} className="profile-side__link profile-side__link--edit">
                          <span>
                            <b>{link.name}</b>
                            <em>{link.url}</em>
                          </span>
                          <button
                            type="button"
                            className="icon-btn"
                            onClick={() => handleRemoveLink(link.id)}
                            aria-label={t('profile.removeLink')}
                          >
                            <Icon name="x" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              ) : user!.socialLinks && user!.socialLinks.length > 0 ? (
                <div className="profile-side__links">
                  {user!.socialLinks.map((link) =>
                    isHttpUrl(link.url) ? (
                      <a
                        key={link.id}
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="profile-side__link"
                      >
                        <Icon name="external-link" />
                        <b>{link.name}</b>
                        <Icon name="arrow-up-right" className="profile-side__arrow" />
                      </a>
                    ) : (
                      <span key={link.id} className="profile-side__link">
                        <Icon name="link" />
                        <b>{link.name}</b>
                      </span>
                    ),
                  )}
                </div>
              ) : (
                <p className="profile-side__empty">{t('profile.noLinks')}</p>
              )}
            </div>

            {isEditing && (
              <div className="profile-side">
                <div className="panel__head">
                  <h3>{t('profile.account')}</h3>
                  <Icon name="settings" />
                </div>

                <div className="profile-side__fields">
                  <label className="field">
                    <span>{t('profile.email')}</span>
                    <input
                      type="email"
                      value={editEmail}
                      onChange={(e) => setEditEmail(e.target.value)}
                      placeholder={t('profile.email')}
                    />
                  </label>

                  <label className="field">
                    <span>{t('profile.newPassword')}</span>
                    <input
                      type="password"
                      value={editPassword}
                      onChange={(e) => setEditPassword(e.target.value)}
                      placeholder={t('profile.passwordPlaceholder')}
                    />
                  </label>

                  <label className="field">
                    <span>{t('profile.confirmPassword')}</span>
                    <input
                      type="password"
                      value={editConfirmPassword}
                      onChange={(e) => setEditConfirmPassword(e.target.value)}
                      placeholder={t('profile.confirmPasswordPlaceholder')}
                    />
                  </label>
                </div>
              </div>
            )}

            <button
              type="button"
              className="profile-side__logout"
              onClick={handleLogout}
            >
              <Icon name="log-out" />
              {t('profile.logout')}
            </button>
          </aside>
        </div>
      </div>
    </div>
  );
}

export default ProfilePage;
