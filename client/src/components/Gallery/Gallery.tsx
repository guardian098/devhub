import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import Icon from '../Icon/Icon';
import './Gallery.css';

interface GalleryProps {
  images: string[];
  videoUrl?: string;
}

function Gallery({ images, videoUrl }: GalleryProps) {
  const { t } = useTranslation();
  const [activeIndex, setActiveIndex] = useState(0);

  const hasVideo = Boolean(videoUrl);
  const videoOffset = hasVideo ? 1 : 0;
  const totalItems = images.length + videoOffset;

  if (totalItems === 0) {
    return (
      <div className="gallery">
        <div className="gallery__main gallery__main--empty">
          <span>{t('gallery.empty')}</span>
        </div>
      </div>
    );
  }

  const isVideo = hasVideo && activeIndex === 0;
  const imageIndex = activeIndex - videoOffset;

  const goTo = (index: number) => setActiveIndex(index);
  const goPrev = () => setActiveIndex((current) => Math.max(0, current - 1));
  const goNext = () =>
    setActiveIndex((current) => Math.min(totalItems - 1, current + 1));

  return (
    <div className="gallery">
      <div className="gallery__main">
        {isVideo && videoUrl ? (
          <iframe
            src={videoUrl}
            className="gallery__video"
            allowFullScreen
            title={t('gallery.video')}
          />
        ) : (
          <img
            src={images[imageIndex]}
            alt={`${t('gallery.screenshot')} ${imageIndex + 1}`}
            className="gallery__image"
          />
        )}

        {totalItems > 1 && (
          <>
            <button
              type="button"
              className="gallery__arrow gallery__arrow--prev"
              onClick={goPrev}
              disabled={activeIndex === 0}
              aria-label={t('gallery.previous')}
            >
              <Icon name="arrow-left" />
            </button>
            <button
              type="button"
              className="gallery__arrow gallery__arrow--next"
              onClick={goNext}
              disabled={activeIndex === totalItems - 1}
              aria-label={t('gallery.next')}
            >
              <Icon name="arrow-right" />
            </button>
          </>
        )}
      </div>

      {totalItems > 1 && (
        <div className="gallery__thumbnails">
          {hasVideo && (
            <button
              type="button"
              className={`gallery__thumb ${activeIndex === 0 ? 'active' : ''}`}
              onClick={() => goTo(0)}
              aria-label={t('gallery.video')}
            >
              <Icon name="play" />
            </button>
          )}
          {images.map((img, index) => {
            const itemIndex = index + videoOffset;
            return (
              <button
                type="button"
                key={img}
                className={`gallery__thumb ${activeIndex === itemIndex ? 'active' : ''}`}
                onClick={() => goTo(itemIndex)}
                aria-label={`${t('gallery.screenshot')} ${index + 1}`}
              >
                <img src={img} alt={`${t('gallery.screenshot')} ${index + 1}`} />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default Gallery;
