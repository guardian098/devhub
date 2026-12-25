import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { commentsAPI } from '../../api/comments';
import { useAuth } from '../../context/AuthContext';
import { useConfirm } from '../../context/ConfirmContext';
import { formatDateTime, getAvatarUrl } from '../../utils/display';
import { getApiErrorMessage } from '../../utils/errors';
import type { Comment } from '../../types/models';
import Icon from '../Icon/Icon';
import './Comment.css';

interface CommentsSectionProps {
  projectId: number;
}

interface CommentsState {
  projectId: number;
  comments: Comment[];
  error: string;
  loaded: boolean;
}

function CommentsSection({ projectId }: CommentsSectionProps) {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const confirm = useConfirm();

  const [state, setState] = useState<CommentsState | null>(null);
  const [newComment, setNewComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [actionError, setActionError] = useState('');

  const [replyingTo, setReplyingTo] = useState<number | null>(null);
  const [replyText, setReplyText] = useState('');
  const [isReplying, setIsReplying] = useState(false);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editText, setEditText] = useState('');
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    commentsAPI
      .list(projectId, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setState({
          projectId,
          comments: data.comments,
          error: '',
          loaded: true,
        });
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setState({
          projectId,
          comments: [],
          error: getApiErrorMessage(err, t, 'comments.loadError'),
          loaded: true,
        });
      });

    return () => controller.abort();
  }, [projectId, t]);

  const isCurrent = state?.projectId === projectId;
  const comments = isCurrent && state ? state.comments : [];
  const isLoading = !isCurrent || !state?.loaded;
  const loadError = isCurrent ? (state?.error ?? '') : '';

  const topLevelComments = comments.filter((comment) => comment.parent_id === null);
  const repliesFor = (commentId: number) =>
    comments.filter((comment) => comment.parent_id === commentId);

  const canEdit = (comment: Comment) => user?.id === comment.user_id;
  const canDelete = (comment: Comment) =>
    user?.id === comment.user_id || user?.role === 'admin';

  const replaceComment = (comment: Comment) => {
    setState((current) =>
      current
        ? {
            ...current,
            comments: current.comments.map((item) =>
              item.id === comment.id ? comment : item,
            ),
          }
        : current,
    );
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const content = newComment.trim();
    if (!content || !user || isSubmitting) return;

    setIsSubmitting(true);
    setFormError('');

    try {
      const data = await commentsAPI.create(projectId, { content });
      setState((current) =>
        current
          ? { ...current, comments: [...current.comments, data.comment] }
          : current,
      );
      setNewComment('');
    } catch (err) {
      setFormError(getApiErrorMessage(err, t, 'comments.submitError'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReply = async (parentId: number) => {
    const content = replyText.trim();
    if (!content || !user || isReplying) return;

    setIsReplying(true);
    setActionError('');

    try {
      const data = await commentsAPI.create(projectId, {
        content,
        parent_id: parentId,
      });
      setState((current) =>
        current
          ? { ...current, comments: [...current.comments, data.comment] }
          : current,
      );
      setReplyingTo(null);
      setReplyText('');
    } catch (err) {
      setActionError(getApiErrorMessage(err, t, 'comments.submitError'));
    } finally {
      setIsReplying(false);
    }
  };

  const startEdit = (comment: Comment) => {
    setEditingId(comment.id);
    setEditText(comment.content);
    setReplyingTo(null);
    setActionError('');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditText('');
  };

  const handleSaveEdit = async (event: FormEvent, comment: Comment) => {
    event.preventDefault();
    const content = editText.trim();
    if (!content || isSavingEdit) return;

    setIsSavingEdit(true);
    setActionError('');

    try {
      const data = await commentsAPI.update(projectId, comment.id, content);
      replaceComment(data.comment);
      cancelEdit();
    } catch (err) {
      setActionError(getApiErrorMessage(err, t, 'comments.saveError'));
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleDelete = async (comment: Comment) => {
    const confirmed = await confirm({
      message: t('comments.confirmDelete'),
      danger: true,
    });
    if (!confirmed) return;

    setDeletingId(comment.id);
    setActionError('');

    try {
      const data = await commentsAPI.remove(projectId, comment.id);
      const deleted = new Set(data.deleted_ids);

      setState((current) =>
        current
          ? {
              ...current,
              comments: current.comments.filter((item) => !deleted.has(item.id)),
            }
          : current,
      );

      if (editingId !== null && deleted.has(editingId)) cancelEdit();
      if (replyingTo !== null && deleted.has(replyingTo)) {
        setReplyingTo(null);
        setReplyText('');
      }
    } catch (err) {
      setActionError(getApiErrorMessage(err, t, 'comments.deleteError'));
    } finally {
      setDeletingId(null);
    }
  };

  const renderComment = (comment: Comment, isReply: boolean) => {
    const isEditing = editingId === comment.id;
    const isReplyingHere = replyingTo === comment.id;
    const isDeleting = deletingId === comment.id;

    return (
      <div
        key={comment.id}
        className={`comment ${isReply ? 'comment--reply' : ''}`}
      >
        <img
          src={getAvatarUrl(comment.author.avatar_url, comment.author.username)}
          alt={comment.author.username}
          className="comment__avatar"
        />

        <div className="comment__content">
          <div className="comment__header">
            <div className="comment__meta">
              <span className="comment__username">{comment.author.username}</span>
              <span className="comment__date">
                {formatDateTime(comment.created_at, i18n.language)}
              </span>
            </div>

            {user && (
              <div className="comment__actions">
                {!isReply && (
                  <button
                    type="button"
                    className="comment__action"
                    onClick={() => {
                      setReplyingTo(isReplyingHere ? null : comment.id);
                      setReplyText('');
                      setEditingId(null);
                    }}
                  >
                    {t('comments.reply')}
                  </button>
                )}
                {canEdit(comment) && (
                  <button
                    type="button"
                    className="comment__action"
                    onClick={() => startEdit(comment)}
                  >
                    {t('common.edit')}
                  </button>
                )}
                {canDelete(comment) && (
                  <button
                    type="button"
                    className="comment__action comment__action--danger"
                    onClick={() => handleDelete(comment)}
                    disabled={isDeleting}
                  >
                    {isDeleting ? t('common.loading') : t('common.delete')}
                  </button>
                )}
              </div>
            )}
          </div>

          {isEditing ? (
            <form
              className="comment__edit-form"
              onSubmit={(event) => handleSaveEdit(event, comment)}
            >
              <textarea
                className="comments__textarea"
                value={editText}
                onChange={(event) => setEditText(event.target.value)}
                maxLength={2000}
                rows={3}
              />
              <div className="comment__form-actions">
                <button
                  type="submit"
                  className="comment__action comment__action--primary"
                  disabled={!editText.trim() || isSavingEdit}
                >
                  {isSavingEdit ? t('common.saving') : t('common.save')}
                </button>
                <button
                  type="button"
                  className="comment__action"
                  onClick={cancelEdit}
                >
                  {t('common.cancel')}
                </button>
              </div>
            </form>
          ) : (
            <p className="comment__text">{comment.content}</p>
          )}

          {isReplyingHere && (
            <form
              className="comment__reply-form"
              onSubmit={(event) => {
                event.preventDefault();
                handleReply(comment.id);
              }}
            >
              <textarea
                className="comments__textarea"
                value={replyText}
                onChange={(event) => setReplyText(event.target.value)}
                placeholder={t('comments.replyPlaceholder')}
                maxLength={2000}
                rows={2}
                autoFocus
              />
              <div className="comment__form-actions">
                <button
                  type="submit"
                  className="comment__action comment__action--primary"
                  disabled={!replyText.trim() || isReplying}
                >
                  {isReplying ? t('common.saving') : t('common.send')}
                </button>
                <button
                  type="button"
                  className="comment__action"
                  onClick={() => {
                    setReplyingTo(null);
                    setReplyText('');
                  }}
                >
                  {t('common.cancel')}
                </button>
              </div>
            </form>
          )}

          {!isReply && repliesFor(comment.id).length > 0 && (
            <div className="comment__replies">
              {repliesFor(comment.id).map((reply) => renderComment(reply, true))}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="comments">
      <div className="comments__head">
        <h2 className="comments__title">
          {t('comments.titleWithCount', { count: comments.length })}
        </h2>
      </div>

      {user ? (
        <form className="comments__form" onSubmit={handleSubmit}>
          <img
            src={getAvatarUrl(user.avatar_url, user.username)}
            alt={user.username}
            className="comments__avatar"
          />
          <div className="comments__form-body">
            <textarea
              className="comments__textarea"
              placeholder={t('comments.placeholder')}
              value={newComment}
              onChange={(event) => setNewComment(event.target.value)}
              maxLength={2000}
              rows={3}
            />
            <div className="comments__form-footer">
              {formError && <span className="comments__error">{formError}</span>}
              <button
                type="submit"
                className="comments__submit"
                disabled={!newComment.trim() || isSubmitting}
              >
                {isSubmitting ? t('common.saving') : t('common.send')}
                <Icon name="send" />
              </button>
            </div>
          </div>
        </form>
      ) : (
        <p className="comments__login-hint">
          <Icon name="lock" />
          <span>
            {t('comments.loginHint')}{' '}
            <Link to="/login" className="comments__login-link">
              {t('header.login')}
            </Link>
          </span>
        </p>
      )}

      {actionError && <p className="comments__error">{actionError}</p>}

      {isLoading ? (
        <p className="comments__state">{t('common.loading')}</p>
      ) : loadError ? (
        <p className="comments__state comments__state--error">{loadError}</p>
      ) : topLevelComments.length === 0 ? (
        <p className="comments__state">{t('comments.empty')}</p>
      ) : (
        <div className="comments__list">
          {topLevelComments.map((comment) => renderComment(comment, false))}
        </div>
      )}
    </div>
  );
}

export default CommentsSection;
