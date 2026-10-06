import type { FC } from 'react';
import { useEffect, useState, useRef, useCallback } from 'react';
import { X, ChevronLeft, ChevronRight, ExternalLink, Sprout } from 'lucide-react';
import type { CampaignStoryItem } from '../../../../shared/api/campaignsApi.ts';
import './StoryViewerModal.css';

interface StoryViewerModalProps {
  stories: CampaignStoryItem[];
  initialIndex: number;
  isOpen: boolean;
  onClose: () => void;
  onSelectCampaign: (campaignId: string) => void;
}

const STORY_DURATION_MS = 6000;

export const StoryViewerModal: FC<StoryViewerModalProps> = ({
  stories,
  initialIndex,
  isOpen,
  onClose,
  onSelectCampaign,
}) => {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [progress, setProgress] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const timerRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const pausedProgressRef = useRef<number>(0);

  // Sync index with initialIndex when modal opens
  useEffect(() => {
    if (isOpen) {
      setCurrentIndex(Math.max(0, Math.min(initialIndex, stories.length - 1)));
      setProgress(0);
      pausedProgressRef.current = 0;
    }
  }, [isOpen, initialIndex, stories.length]);

  const currentStory = stories[currentIndex];

  const handleNext = useCallback(() => {
    if (currentIndex < stories.length - 1) {
      setCurrentIndex((prev) => prev + 1);
      setProgress(0);
      pausedProgressRef.current = 0;
    } else {
      onClose();
    }
  }, [currentIndex, stories.length, onClose]);

  const handlePrev = useCallback(() => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
      setProgress(0);
      pausedProgressRef.current = 0;
    } else {
      setProgress(0);
      pausedProgressRef.current = 0;
    }
  }, [currentIndex]);

  // Story progress timer
  useEffect(() => {
    if (!isOpen || !currentStory || isPaused) {
      if (timerRef.current) {
        cancelAnimationFrame(timerRef.current);
      }
      return;
    }

    startTimeRef.current = performance.now() - (pausedProgressRef.current / 100) * STORY_DURATION_MS;

    const tick = (now: number) => {
      const elapsed = now - startTimeRef.current;
      const newProgress = Math.min(100, (elapsed / STORY_DURATION_MS) * 100);
      setProgress(newProgress);
      pausedProgressRef.current = newProgress;

      if (newProgress >= 100) {
        handleNext();
      } else {
        timerRef.current = requestAnimationFrame(tick);
      }
    };

    timerRef.current = requestAnimationFrame(tick);

    return () => {
      if (timerRef.current) {
        cancelAnimationFrame(timerRef.current);
      }
    };
  }, [isOpen, currentStory, currentIndex, isPaused, handleNext]);

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight') {
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        handlePrev();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, handleNext, handlePrev, onClose]);

  if (!isOpen || !currentStory) {
    return null;
  }

  const handleOpenCampaign = () => {
    onClose();
    onSelectCampaign(currentStory.campaignId);
  };

  const imageSrc = currentStory.coverImageUrl || 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=800&auto=format&fit=crop&q=80';

  return (
    <div
      className="brotar-story-modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Modal Close Button */}
      <button
        type="button"
        className="brotar-story-close-btn"
        onClick={onClose}
        aria-label="Cerrar historia"
      >
        <X size={22} />
      </button>

      {/* Prev / Next Outer Buttons for desktop */}
      <button
        type="button"
        className="brotar-story-nav-btn brotar-story-nav-left"
        onClick={handlePrev}
        disabled={currentIndex === 0}
        aria-label="Historia anterior"
      >
        <ChevronLeft size={24} />
      </button>

      <button
        type="button"
        className="brotar-story-nav-btn brotar-story-nav-right"
        onClick={handleNext}
        aria-label="Siguiente historia"
      >
        <ChevronRight size={24} />
      </button>

      {/* Story Card */}
      <div
        className="brotar-story-card"
        onPointerDown={() => setIsPaused(true)}
        onPointerUp={() => setIsPaused(false)}
        onPointerLeave={() => setIsPaused(false)}
      >
        {/* Progress Bars Row */}
        <div className="brotar-story-progress-row">
          {stories.map((s, idx) => {
            let barWidth = 0;
            if (idx < currentIndex) barWidth = 100;
            else if (idx === currentIndex) barWidth = progress;

            return (
              <div key={s.id || idx} className="brotar-story-progress-bar-bg">
                <div
                  className="brotar-story-progress-bar-fill"
                  style={{ width: `${barWidth}%` }}
                />
              </div>
            );
          })}
        </div>

        {/* Story Header */}
        <div className="brotar-story-header">
          <div className="brotar-story-creator-info">
            <div className="brotar-story-header-avatar">
              {currentStory.creatorAvatarUrl ? (
                <img
                  src={currentStory.creatorAvatarUrl}
                  alt={currentStory.creatorName}
                  className="brotar-story-header-avatar-img"
                />
              ) : (
                <Sprout size={16} color="#0e4b34" />
              )}
            </div>
            <div className="brotar-story-header-meta">
              <span className="brotar-story-header-name">{currentStory.creatorName}</span>
              <span className="brotar-story-header-tag">{currentStory.category}</span>
            </div>
          </div>
        </div>

        {/* Story Media Background */}
        <div className="brotar-story-media-wrap">
          <img
            src={imageSrc}
            alt={currentStory.campaignTitle}
            className="brotar-story-media-image"
          />
          <div className="brotar-story-media-gradient" />
        </div>

        {/* Touch zones for Left / Right Tap */}
        <div
          className="brotar-story-tap-zone brotar-story-tap-left"
          onClick={(e) => {
            e.stopPropagation();
            handlePrev();
          }}
        />
        <div
          className="brotar-story-tap-zone brotar-story-tap-right"
          onClick={(e) => {
            e.stopPropagation();
            handleNext();
          }}
        />

        {/* Story Content Bottom Overlay */}
        <div className="brotar-story-bottom-overlay">
          <div className="brotar-story-card-info">
            <h2 className="brotar-story-project-title">{currentStory.campaignTitle}</h2>
            {currentStory.latestUpdateTitle && (
              <p className="brotar-story-update-caption">
                <strong>{currentStory.latestUpdateTitle}</strong>
                {currentStory.latestUpdateBody && (
                  <span className="brotar-story-update-body"> — {currentStory.latestUpdateBody}</span>
                )}
              </p>
            )}

            {/* Funding Status Badge */}
            <div className="brotar-story-funding-pill">
              <div className="brotar-story-funding-progress">
                <div
                  className="brotar-story-funding-fill"
                  style={{ width: `${Math.min(100, currentStory.progressPercentage)}%` }}
                />
              </div>
              <span className="brotar-story-funding-text">
                {currentStory.progressPercentage}% recaudado
              </span>
            </div>
          </div>

          {/* Action Button */}
          <button
            type="button"
            className="brotar-story-cta-btn"
            onClick={handleOpenCampaign}
          >
            <span>Ver Proyecto Completo</span>
            <ExternalLink size={16} />
          </button>
        </div>
      </div>
    </div>
  );
};
