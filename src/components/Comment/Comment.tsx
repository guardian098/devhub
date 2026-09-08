import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import './Comment.css';

interface CommentData {
  id: string;
  userId: string;
  username: string;
  avatar: string;
  content: string;
  createdAt: string;
}

const mockComments: CommentData[] = [
  {
    id: '1',
    userId: '100',
    username: 'GamerPro',
    avatar: 'https://ui-avatars.com/api/?name=Gamer+Pro&background=0d6efd&color=fff',
    content: 'Отличная игра! Графика потрясающая, сюжет держит до конца.',
    createdAt: '2024-01-20',
  },
  {
    id: '2',
    userId: '101',
    username: 'IndieFan',
    avatar: 'https://ui-avatars.com/api/?name=Indie+Fan&background=28a745&color=fff',
    content: 'Давно ждал что-то подобное. Обязательно попробую!',
    createdAt: '2024-01-21',
  },
  {
    id: '3',
    userId: '102',
    username: 'CriticMaster',
    avatar: 'https://ui-avatars.com/api/?name=Critic+Master&background=dc3545&color=fff',
    content: 'Неплохо, но есть баги. Надеюсь, разработчик исправит.',
    createdAt: '2024-01-22',
  },
];

interface CommentsSectionProps {
  projectId: string;
}

function CommentsSection({ projectId }: CommentsSectionProps) {
  const { t } = useTranslation();
  const { isAuthenticated, user } = useAuth();
  const [comments, setComments] = useState<CommentData[]>(mockComments);
  const [newComment, setNewComment] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() || !user) return;

    const comment: CommentData = {
      id: Date.now().toString(),
      userId: user.id,
      username: user.username,
      avatar: user.avatar,
      content: newComment.trim(),
      createdAt: new Date().toISOString().split('T')[0],
    };

    setComments([comment, ...comments]);
    setNewComment('');
  };

  return (
    <div className="comments">
      <h2 className="comments__title">{t('project.comments')} ({comments.length})</h2>

      {isAuthenticated ? (
        <form className="comments__form" onSubmit={handleSubmit}>
          <img src={user?.avatar} alt={user?.username} className="comments__avatar" />
          <input
            type="text"
            className="comments__input"
            placeholder={t('project.writeComment')}
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
          />
          <button 
            type="submit" 
            className="comments__submit"
            disabled={!newComment.trim()}
          >
            {t('common.send')}
          </button>
        </form>
      ) : (
        <p className="comments__login-hint">{t('project.loginToComment')}</p>
      )}

      <div className="comments__list">
        {comments.map(comment => (
          <div key={comment.id} className="comment">
            <img src={comment.avatar} alt={comment.username} className="comment__avatar" />
            <div className="comment__content">
              <div className="comment__header">
                <span className="comment__username">{comment.username}</span>
                <span className="comment__date">{comment.createdAt}</span>
              </div>
              <p className="comment__text">{comment.content}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default CommentsSection;