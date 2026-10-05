import type { FC } from 'react';
import { useState } from 'react';
import {
  Heart,
  MessageCircle,
  Share2,
  Bookmark,
  CheckCircle2,
  Sprout,
  Users,
  ArrowRight,
  Send,
} from 'lucide-react';
import type { SocialFeedPost as SocialFeedPostType } from '../../../../shared/api/campaignsApi.ts';
import { formatCurrency } from '../../../../shared/index.ts';
import './SocialFeedPost.css';

interface SocialFeedPostProps {
  post: SocialFeedPostType;
  onSelectCampaign: (campaignId: string) => void;
  onSponsorCampaign?: (campaignId: string) => void;
  isAuthenticated?: boolean;
  onRequireAuth?: () => void;
}

export const SocialFeedPost: FC<SocialFeedPostProps> = ({
  post,
  onSelectCampaign,
  onSponsorCampaign,
  isAuthenticated = false,
  onRequireAuth,
}) => {
  const [isLiked, setIsLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(post.likesCount || 0);
  const [isSaved, setIsSaved] = useState(false);
  const [showFullCaption, setShowFullCaption] = useState(false);
  const [showHeartAnim, setShowHeartAnim] = useState(false);
  const [copiedToast, setCopiedToast] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [localComments, setLocalComments] = useState<string[]>([]);

  const handleLike = () => {
    if (!isAuthenticated && onRequireAuth) {
      onRequireAuth();
      return;
    }
    if (isLiked) {
      setIsLiked(false);
      setLikesCount((prev) => Math.max(0, prev - 1));
    } else {
      setIsLiked(true);
      setLikesCount((prev) => prev + 1);
    }
  };

  const handleDoubleTap = () => {
    if (!isLiked) {
      setIsLiked(true);
      setLikesCount((prev) => prev + 1);
    }
    setShowHeartAnim(true);
    setTimeout(() => setShowHeartAnim(false), 900);
  };

  const handleBookmark = () => {
    if (!isAuthenticated && onRequireAuth) {
      onRequireAuth();
      return;
    }
    setIsSaved((prev) => !prev);
  };

  const handleShare = async () => {
    const url = `${window.location.origin}/proyectos/${post.campaignId}`;
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(url);
        setCopiedToast(true);
        setTimeout(() => setCopiedToast(false), 2500);
      }
    } catch {
      // Fallback
    }
  };

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    if (!isAuthenticated && onRequireAuth) {
      onRequireAuth();
      return;
    }
    setLocalComments((prev) => [...prev, commentText.trim()]);
    setCommentText('');
  };

  const timeAgo = (dateStr: string) => {
    try {
      const diff = Date.now() - new Date(dateStr).getTime();
      const mins = Math.floor(diff / 60000);
      if (mins < 60) return `Hace ${Math.max(1, mins)} min`;
      const hours = Math.floor(mins / 60);
      if (hours < 24) return `Hace ${hours} h`;
      const days = Math.floor(hours / 24);
      return `Hace ${days} d`;
    } catch {
      return 'Reciente';
    }
  };

  const isLongBody = post.body.length > 180;
  const displayBody = showFullCaption || !isLongBody
    ? post.body
    : `${post.body.slice(0, 180)}…`;

  const coverSrc = post.imageUrl || 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=800&auto=format&fit=crop&q=80';

  return (
    <article className="brotar-feed-card">
      {/* Post Header */}
      <header className="brotar-feed-header">
        <div className="brotar-feed-header-left">
          <div className="brotar-feed-avatar-wrap">
            {post.creator.avatarUrl ? (
              <img
                src={post.creator.avatarUrl}
                alt={post.creator.fullName}
                className="brotar-feed-avatar-img"
              />
            ) : (
              <div className="brotar-feed-avatar-fallback">
                <Sprout size={16} />
              </div>
            )}
          </div>
          <div className="brotar-feed-meta">
            <div className="brotar-feed-creator-row">
              <span className="brotar-feed-creator-name">{post.creator.fullName}</span>
              {post.creator.isVerified && (
                <CheckCircle2 size={14} className="brotar-feed-verified-badge" />
              )}
              <span className="brotar-feed-dot">•</span>
              <span className="brotar-feed-time">{timeAgo(post.createdAt)}</span>
            </div>
            <button
              type="button"
              className="brotar-feed-campaign-link"
              onClick={() => onSelectCampaign(post.campaignId)}
            >
              {post.campaignTitle}
            </button>
          </div>
        </div>

        <div className="brotar-feed-header-right">
          <span className="brotar-feed-category-pill">{post.campaignCategory}</span>
        </div>
      </header>

      {/* Post Media with Double Tap Like */}
      <div className="brotar-feed-media-container" onDoubleClick={handleDoubleTap}>
        <img
          src={coverSrc}
          alt={post.title}
          className="brotar-feed-media-img"
          loading="lazy"
        />

        {/* Floating Sprout Heart Animation */}
        {showHeartAnim && (
          <div className="brotar-feed-doubletap-heart">
            <Heart size={64} fill="#8cc63f" color="#ffffff" />
          </div>
        )}

        {/* Post Type Badge overlay */}
        {post.type === 'update' && (
          <span className="brotar-feed-type-badge">
            Avance del Proyecto
          </span>
        )}
      </div>

      {/* Campaign Funding Progress Bar (Instagram + Kickstarter hybrid) */}
      <div className="brotar-feed-funding-bar-box">
        <div className="brotar-feed-funding-info">
          <div className="brotar-feed-funding-raised">
            <span className="brotar-feed-funding-current">
              {formatCurrency(post.metrics.currentAmount, post.metrics.currency)}
            </span>
            <span className="brotar-feed-funding-goal">
              de {formatCurrency(post.metrics.goalAmount, post.metrics.currency)}
            </span>
          </div>
          <div className="brotar-feed-funding-stat-right">
            <span className="brotar-feed-funding-percent">
              {post.metrics.percentage}%
            </span>
            <span className="brotar-feed-funding-backers">
              <Users size={13} />
              {post.metrics.backersCount} apoyos
            </span>
          </div>
        </div>
        <div className="brotar-feed-progress-track">
          <div
            className="brotar-feed-progress-fill"
            style={{ width: `${Math.min(100, post.metrics.percentage)}%` }}
          />
        </div>
      </div>

      {/* Action Bar */}
      <div className="brotar-feed-action-bar">
        <div className="brotar-feed-actions-left">
          <button
            type="button"
            className={`brotar-feed-action-btn ${isLiked ? 'is-liked' : ''}`}
            onClick={handleLike}
            aria-label="Dar semilla de apoyo"
          >
            <Heart size={20} fill={isLiked ? '#8cc63f' : 'none'} color={isLiked ? '#17913f' : '#334155'} />
            <span className="brotar-feed-count">{likesCount}</span>
          </button>

          <button
            type="button"
            className="brotar-feed-action-btn"
            onClick={() => setShowComments((prev) => !prev)}
            aria-label="Comentarios"
          >
            <MessageCircle size={20} color="#334155" />
            <span className="brotar-feed-count">
              {(post.commentsCount || 0) + localComments.length}
            </span>
          </button>

          <button
            type="button"
            className="brotar-feed-action-btn brotar-feed-share-btn"
            onClick={handleShare}
            aria-label="Compartir"
          >
            <Share2 size={20} color="#334155" />
            {copiedToast && <span className="brotar-feed-copied-toast">¡Enlace copiado!</span>}
          </button>
        </div>

        <div className="brotar-feed-actions-right">
          <button
            type="button"
            className={`brotar-feed-action-btn ${isSaved ? 'is-saved' : ''}`}
            onClick={handleBookmark}
            aria-label="Guardar en favoritos"
          >
            <Bookmark size={20} fill={isSaved ? '#0e4b34' : 'none'} color={isSaved ? '#0e4b34' : '#334155'} />
          </button>
        </div>
      </div>

      {/* Caption & Content */}
      <div className="brotar-feed-caption-box">
        <h3 className="brotar-feed-post-title">{post.title}</h3>
        <p className="brotar-feed-post-body">
          {displayBody}{' '}
          {isLongBody && (
            <button
              type="button"
              className="brotar-feed-more-btn"
              onClick={() => setShowFullCaption((prev) => !prev)}
            >
              {showFullCaption ? 'ver menos' : 'más'}
            </button>
          )}
        </p>

        {/* Quick CTA to Support / View */}
        <div className="brotar-feed-cta-row">
          <button
            type="button"
            className="brotar-feed-support-cta"
            onClick={() => {
              if (onSponsorCampaign) {
                onSponsorCampaign(post.campaignId);
              } else {
                onSelectCampaign(post.campaignId);
              }
            }}
          >
            <span>Apoyar este proyecto</span>
            <ArrowRight size={16} />
          </button>

          <button
            type="button"
            className="brotar-feed-view-cta"
            onClick={() => onSelectCampaign(post.campaignId)}
          >
            Ver detalles
          </button>
        </div>
      </div>

      {/* Comments section if toggled */}
      {showComments && (
        <div className="brotar-feed-comments-section">
          {localComments.length > 0 && (
            <div className="brotar-feed-comments-list">
              {localComments.map((c, i) => (
                <div key={i} className="brotar-feed-comment-item">
                  <span className="brotar-feed-comment-author">Tú:</span>
                  <span className="brotar-feed-comment-text">{c}</span>
                </div>
              ))}
            </div>
          )}

          <form onSubmit={handleAddComment} className="brotar-feed-comment-form">
            <input
              type="text"
              placeholder="Deja un mensaje de ánimo a los creadores…"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              className="brotar-feed-comment-input"
            />
            <button
              type="submit"
              disabled={!commentText.trim()}
              className="brotar-feed-comment-submit"
              aria-label="Publicar comentario"
            >
              <Send size={15} />
            </button>
          </form>
        </div>
      )}
    </article>
  );
};
