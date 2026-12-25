import { useRef, useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import Icon from '../Icon/Icon';
import './Carousel.css';

interface CarouselProps {
  children: React.ReactNode;
}

function Carousel({ children }: CarouselProps) {
  const { t } = useTranslation();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [showLeftArrow, setShowLeftArrow] = useState(false);
  const [showRightArrow, setShowRightArrow] = useState(false);

  const checkScrollability = () => {
    if (scrollRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
      setShowLeftArrow(scrollLeft > 0);
      setShowRightArrow(scrollWidth > clientWidth && scrollLeft < scrollWidth - clientWidth - 10);
    }
  };

  useEffect(() => {
    const container = scrollRef.current;
    const frame = requestAnimationFrame(checkScrollability);

    const resizeObserver = container ? new ResizeObserver(checkScrollability) : null;
    resizeObserver?.observe(container!);

    // Пересчитываем, когда отфильтрованные элементы добавлены, удалены или изменены.
    const mutationObserver = container
      ? new MutationObserver(checkScrollability)
      : null;
    mutationObserver?.observe(container!, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['src', 'style', 'class'],
    });

    window.addEventListener('resize', checkScrollability);
    return () => {
      cancelAnimationFrame(frame);
      resizeObserver?.disconnect();
      mutationObserver?.disconnect();
      window.removeEventListener('resize', checkScrollability);
    };
  }, [children]);

  const scroll = (direction: 'left' | 'right') => {
    if (scrollRef.current) {
      const scrollAmount = 400;
      const newScrollLeft = direction === 'left' 
        ? scrollRef.current.scrollLeft - scrollAmount
        : scrollRef.current.scrollLeft + scrollAmount;
      
      scrollRef.current.scrollTo({
        left: newScrollLeft,
        behavior: 'smooth'
      });
    }
  };

  const handleScroll = () => {
    checkScrollability();
  };

  return (
    <div className="carousel">
      {showLeftArrow && (
        <button 
          className="carousel__arrow carousel__arrow--left"
          onClick={() => scroll('left')}
          aria-label={t('gallery.previous')}
        >
          <Icon name="arrow-left" />
        </button>
      )}
      
      <div 
        className="carousel__container"
        ref={scrollRef}
        onScroll={handleScroll}
      >
        {children}
      </div>
      
      {showRightArrow && (
        <button 
          className="carousel__arrow carousel__arrow--right"
          onClick={() => scroll('right')}
          aria-label={t('gallery.next')}
        >
          <Icon name="arrow-right" />
        </button>
      )}
    </div>
  );
}

export default Carousel;