import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { mockProjects } from '../../data/mockProjects';
import './DevlogPage.css';

interface DevlogEntry {
  id: string;
  projectId: string;
  title: string;
  content: string;
  imageUrl?: string;
  isPinned: boolean;
  publishedAt: string;
}

// Моковые данные девлогов
const mockDevlogs: DevlogEntry[] = [
  {
    id: '1',
    projectId: '1',
    title: 'Анонс игры и первые скриншоты',
    content: 'Привет всем! Наконец-то могу показать, над чем работал последние полгода. Cyber Quest 2077 — это...',
    imageUrl: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=800&h=450&fit=crop',
    isPinned: true,
    publishedAt: '2024-01-15',
  },
  {
    id: '2',
    projectId: '1',
    title: 'Система диалогов готова',
    content: 'Закончил работу над системой диалогов. Теперь NPC могут реагировать на ваши действия...',
    isPinned: false,
    publishedAt: '2024-01-10',
  },
];

function DevlogPage() {
  const { t } = useTranslation();
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [isEditing, setIsEditing] = useState(false);

  const project = mockProjects.find(p => p.id === id);
  const projectDevlogs = mockDevlogs
    .filter(d => d.projectId === id)
    .sort((a, b) => {
      if (a.isPinned && !b.isPinned) return -1;
      if (!a.isPinned && b.isPinned) return 1;
      return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
    });

  const isAuthor = user?.username === project?.author;

  if (!project) {
    return <div>Проект не найден</div>;
  }

  return (
    <div className="devlog-page">
      <div className="devlog__header">
        <button className="devlog__back-btn" onClick={() => navigate(`/project/${id}`)}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="15 18 9 12 15 6"></polyline>
          </svg>
          Назад к проекту
        </button>
        
        <div className="devlog__title-section">
          <h1 className="devlog__title">Devlog: {project.title}</h1>
          {isAuthor && (
            <button 
              className="devlog__edit-btn"
              onClick={() => setIsEditing(!isEditing)}
            >
              {isEditing ? 'Готово' : 'Написать запись'}
            </button>
          )}
        </div>
      </div>

      <div className="devlog__content">
        {projectDevlogs.length === 0 ? (
          <div className="devlog__empty">
            <p>Пока нет записей в дневнике разработки</p>
          </div>
        ) : (
          <div className="devlog__list">
            {projectDevlogs.map(entry => (
              <article key={entry.id} className={`devlog__entry ${entry.isPinned ? 'pinned' : ''}`}>
                {entry.isPinned && <div className="devlog__pin-badge"> Закреплено</div>}
                
                <h2 className="devlog__entry-title">{entry.title}</h2>
                <time className="devlog__entry-date">
                  {new Date(entry.publishedAt).toLocaleDateString('ru-RU')}
                </time>
                
                {entry.imageUrl && (
                  <img src={entry.imageUrl} alt={entry.title} className="devlog__entry-image" />
                )}
                
                <div className="devlog__entry-content">
                  <p>{entry.content}</p>
                </div>
              </article>
            ))}
          </div>
        )}

        {isEditing && (
          <div className="devlog__editor">
            <h3>Новая запись</h3>
            <input 
              type="text" 
              placeholder="Заголовок"
              className="devlog__input"
            />
            <textarea 
              placeholder="Текст записи..."
              className="devlog__textarea"
              rows={8}
            />
            <input 
              type="text" 
              placeholder="URL изображения (опционально)"
              className="devlog__input"
            />
            <div className="devlog__editor-actions">
              <button className="devlog__btn devlog__btn--primary">
                Опубликовать
              </button>
              <button 
                className="devlog__btn devlog__btn--secondary"
                onClick={() => setIsEditing(false)}
              >
                Отмена
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default DevlogPage;