import { useState } from 'react';
import Icon from '../Icon/Icon';
import './ProjectCover.css';

export type CoverTone = 'orange' | 'steel' | 'olive' | 'plum' | 'sand' | 'teal';

const TONES: CoverTone[] = ['orange', 'steel', 'olive', 'plum', 'sand', 'teal'];
const ICONS = ['gamepad-2', 'swords', 'joystick', 'target', 'zap', 'shield'];

function hash(value: string): number {
  let result = 0;
  for (let index = 0; index < value.length; index += 1) {
    result = (result * 31 + value.charCodeAt(index)) % 997;
  }
  return result;
}

interface ProjectCoverProps {
  title: string;
  coverUrl?: string | null;
  className?: string;
  tone?: CoverTone;
  icon?: string;
  subtitle?: string;
  showTitle?: boolean;
  eager?: boolean;
}

/** Обложка: изображение или заглушка, тон и иконка зависят от названия. */
function ProjectCover({
  title,
  coverUrl,
  className,
  tone,
  icon,
  subtitle = 'GameLib',
  showTitle = false,
  eager = false,
}: ProjectCoverProps) {
  const seed = hash(title || 'gamelib');
  const activeTone = tone ?? TONES[seed % TONES.length];
  const activeIcon = icon ?? ICONS[seed % ICONS.length];

  const [failed, setFailed] = useState(false);
  const hasImage = Boolean(coverUrl) && !failed;

  return (
    <div
      className={[
        'cover',
        `cover--${activeTone}`,
        hasImage ? 'cover--image' : '',
        className ?? '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {hasImage ? (
        <img
          src={coverUrl ?? undefined}
          alt={title}
          className="cover__img"
          loading={eager ? 'eager' : 'lazy'}
          onError={() => setFailed(true)}
        />
      ) : (
        <Icon name={activeIcon} className="cover__icon" />
      )}

      {showTitle && <span className="cover__title">{title}</span>}
      {subtitle && <span className="cover__sub">{subtitle}</span>}
    </div>
  );
}

export default ProjectCover;
