import { useState } from 'react';
import './Gallery.css';

interface GalleryProps {
  images: string[];
  videoUrl?: string;
}

function Gallery({ images, videoUrl }: GalleryProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isVideo, setIsVideo] = useState(false);

  const hasVideo = !!videoUrl;
  const totalItems = hasVideo ? images.length + 1 : images.length;

  const goNext = () => {
    if (isVideo && currentIndex === 0) {
      setCurrentIndex(1);
      setIsVideo(false);
    } else if (currentIndex < images.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setIsVideo(false);
    }
  };

  const goPrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
      setIsVideo(false);
    } else if (hasVideo && !isVideo) {
      setIsVideo(true);
    }
  };

  const goTo = (index: number) => {
    if (hasVideo && index === 0) {
      setIsVideo(true);
      setCurrentIndex(0);
    } else {
      setIsVideo(false);
      setCurrentIndex(hasVideo ? index - 1 : index);
    }
  };

  const getImageIndex = () => {
    if (isVideo) return -1;
    return hasVideo ? currentIndex - 1 : currentIndex;
  };

  return (
    <div className="gallery">
      <div className="gallery__main">
        {isVideo && videoUrl ? (
          <iframe
            src={videoUrl}
            className="gallery__video"
            allowFullScreen
            title="Game trailer"
          />
        ) : (
          <img
            src={images[getImageIndex()]}
            alt={`Screenshot ${getImageIndex() + 1}`}
            className="gallery__image"
          />
        )}

        {totalItems > 1 && (
          <>
            <button 
              className="gallery__arrow gallery__arrow--prev"
              onClick={goPrev}
              disabled={currentIndex === 0 && !isVideo && !hasVideo}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="15 18 9 12 15 6"></polyline>
              </svg>
            </button>
            <button 
              className="gallery__arrow gallery__arrow--next"
              onClick={goNext}
              disabled={currentIndex === images.length - 1 && !isVideo}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="9 18 15 12 9 6"></polyline>
              </svg>
            </button>
          </>
        )}
      </div>

      {totalItems > 1 && (
        <div className="gallery__thumbnails">
          {hasVideo && (
            <button
              className={`gallery__thumb ${isVideo ? 'active' : ''}`}
              onClick={() => goTo(0)}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="5 3 19 12 5 21 5 3"></polygon>
              </svg>
            </button>
          )}
          {images.map((img, index) => (
            <button
              key={index}
              className={`gallery__thumb ${!isVideo && getImageIndex() === index ? 'active' : ''}`}
              onClick={() => goTo(hasVideo ? index + 1 : index)}
            >
              <img src={img} alt={`Thumb ${index + 1}`} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default Gallery;