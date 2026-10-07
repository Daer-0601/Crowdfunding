import type { FC } from 'react';
import { useState, useEffect, useMemo } from 'react';
import {
  Sparkles,
  LayoutGrid,
  Sprout,
  RefreshCw,
  AlertCircle,
  Compass,
  Camera,
} from 'lucide-react';
import {
  campaignsApi,
  type SocialFeedPost as SocialFeedPostType,
  type CampaignStoryItem,
  type CampaignResponse,
} from '../../../shared/api/campaignsApi.ts';
import { useAuth } from '../../auth/context/useAuth.ts';
import { StoriesTray } from './components/StoriesTray.tsx';
import { StoryViewerModal } from './components/StoryViewerModal.tsx';
import { CreateStoryModal } from './components/CreateStoryModal.tsx';
import { SocialFeedPost } from './components/SocialFeedPost.tsx';
import { SuggestedSidebar } from './components/SuggestedSidebar.tsx';
import { ExploreProjectsPage } from '../explore-projects/ExploreProjectsPage.tsx';
import { getApiErrorMessage } from '../../auth/utils/getApiErrorMessage.ts';
import './ExploreSocialFeedPage.css';

export interface ExploreSocialFeedPageProps {
  onSelectProject?: (projectId: string) => void;
  onNavigate?: (route: string) => void;
  initialMode?: 'feed' | 'catalog';
}

const CATEGORIES = [
  { id: 'all', label: 'Para ti' },
  { id: 'ambiental', label: 'Naturaleza' },
  { id: 'social', label: 'Comunidad' },
  { id: 'educacion', label: 'Educación' },
  { id: 'productivo', label: 'Productivo' },
  { id: 'salud', label: 'Salud' },
  { id: 'cultura', label: 'Cultura' },
];

const SAVED_CAMPAIGNS_STORAGE_KEY = 'brotar_saved_campaign_ids';

export const ExploreSocialFeedPage: FC<ExploreSocialFeedPageProps> = ({
  onSelectProject,
  onNavigate,
  initialMode = 'feed',
}) => {
  const { user, isAuthenticated } = useAuth();

  const [viewMode, setViewMode] = useState<'feed' | 'catalog'>(initialMode);
  const [selectedCategory, setSelectedCategory] = useState('all');

  const [feedPosts, setFeedPosts] = useState<SocialFeedPostType[]>([]);
  const [stories, setStories] = useState<CampaignStoryItem[]>([]);
  const [suggestedCampaigns, setSuggestedCampaigns] = useState<CampaignResponse[]>([]);

  const [savedCampaignIds, setSavedCampaignIds] = useState<Set<string>>(() => {
    try {
      const stored = localStorage.getItem(SAVED_CAMPAIGNS_STORAGE_KEY);
      return stored ? new Set(JSON.parse(stored)) : new Set();
    } catch {
      return new Set();
    }
  });

  const [isLoadingFeed, setIsLoadingFeed] = useState(true);
  const [isLoadingStories, setIsLoadingStories] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Story Viewer & Story Creator Modal states
  const [selectedStoryIndex, setSelectedStoryIndex] = useState<number | null>(null);
  const [isCreateStoryOpen, setIsCreateStoryOpen] = useState(false);

  const handleOpenCreateStory = () => {
    if (!isAuthenticated) {
      if (onNavigate) onNavigate('login');
      return;
    }
    setIsCreateStoryOpen(true);
  };

  const fetchData = async () => {
    setError(null);
    setIsLoadingFeed(true);
    setIsLoadingStories(true);

    try {
      const [feedData, storiesData, suggestedData] = await Promise.all([
        campaignsApi.getFeed(30),
        campaignsApi.getStories(15),
        campaignsApi.getSuggested(5),
      ]);

      setFeedPosts(feedData);
      setStories(storiesData);
      setSuggestedCampaigns(suggestedData);
    } catch (err) {
      setError(getApiErrorMessage(err, 'No se pudo cargar el feed social'));
    } finally {
      setIsLoadingFeed(false);
      setIsLoadingStories(false);
    }
  };

  useEffect(() => {
    void fetchData();
  }, []);

  const handleToggleFavorite = (campaignId: string) => {
    setSavedCampaignIds((prev) => {
      const next = new Set(prev);
      if (next.has(campaignId)) {
        next.delete(campaignId);
      } else {
        next.add(campaignId);
      }
      try {
        localStorage.setItem(SAVED_CAMPAIGNS_STORAGE_KEY, JSON.stringify(Array.from(next)));
      } catch {
        // storage fallback
      }
      return next;
    });
  };

  const handleSelectCampaign = (campaignId: string) => {
    if (onSelectProject) {
      onSelectProject(campaignId);
    } else if (onNavigate) {
      onNavigate(`proyectos/${campaignId}`);
    }
  };

  const handleSponsorCampaign = (campaignId: string) => {
    if (onSelectProject) {
      onSelectProject(campaignId);
    } else if (onNavigate) {
      onNavigate(isAuthenticated ? 'sponsor' : 'login');
    }
  };

  const filteredPosts = useMemo(() => {
    if (selectedCategory === 'all') return feedPosts;
    return feedPosts.filter(
      (p) => p.campaignCategory?.toLowerCase() === selectedCategory.toLowerCase(),
    );
  }, [feedPosts, selectedCategory]);

  return (
    <div className="brotar-explore-social-page">
      {/* Discrete Top Control Bar */}
      <div className="brotar-social-discrete-header">
        <div className="brotar-social-discrete-container">
          {/* Category Filter Chips Inline */}
          <div className="brotar-social-filter-row">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={`brotar-social-filter-chip ${
                  selectedCategory === cat.id ? 'is-active' : ''
                }`}
                onClick={() => setSelectedCategory(cat.id)}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Minimalist Discreet Mode Switcher Tabs */}
          <div className="brotar-view-toggle-bar">
            <button
              type="button"
              className={`brotar-view-tab ${viewMode === 'feed' ? 'is-active' : ''}`}
              onClick={() => setViewMode('feed')}
              title="Vista Feed Social"
            >
              <Sparkles size={15} />
              <span>Feed Social</span>
            </button>

            <button
              type="button"
              className={`brotar-view-tab ${viewMode === 'catalog' ? 'is-active' : ''}`}
              onClick={() => setViewMode('catalog')}
              title="Vista Catálogo Completo"
            >
              <LayoutGrid size={15} />
              <span>Catálogo</span>
            </button>
          </div>
        </div>
      </div>

      {/* Mode 1: Feed Social */}
      {viewMode === 'feed' ? (
        <div className="brotar-social-feed-layout">
          {/* Main Feed Column */}
          <main className="brotar-social-main-column">
            {/* Horizontal Stories Carousel */}
            <StoriesTray
              stories={stories}
              isLoading={isLoadingStories}
              onSelectStory={(index) => setSelectedStoryIndex(index)}
              currentUserAvatarUrl={user?.avatarUrl}
              onCreateUpdate={handleOpenCreateStory}
            />

            {/* Quick Story Upload Banner for Authenticated Creators & Users */}
            {isAuthenticated && (
              <div
                className="brotar-quick-story-banner"
                onClick={handleOpenCreateStory}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') handleOpenCreateStory();
                }}
              >
                <div className="brotar-quick-story-avatar">
                  {user?.avatarUrl ? (
                    <img src={user.avatarUrl} alt={user.fullName || 'Usuario'} />
                  ) : (
                    <Sprout size={18} color="#0e4b34" />
                  )}
                </div>
                <div className="brotar-quick-story-input-mock">
                  <span>¿Qué avance o novedad lograste hoy en tu proyecto?</span>
                </div>
                <button type="button" className="brotar-quick-story-btn">
                  <Camera size={15} />
                  <span>Subir Historia</span>
                </button>
              </div>
            )}

            {/* Error banner */}
            {error && (
              <div className="brotar-social-error-banner">
                <AlertCircle size={18} />
                <span>{error}</span>
                <button
                  type="button"
                  className="brotar-social-retry-btn"
                  onClick={fetchData}
                >
                  <RefreshCw size={14} /> Reintentar
                </button>
              </div>
            )}

            {/* Loading Skeletons */}
            {isLoadingFeed && (
              <div className="brotar-feed-skeletons">
                {[1, 2, 3].map((idx) => (
                  <div key={idx} className="brotar-feed-card-skeleton">
                    <div className="brotar-feed-skeleton-header">
                      <div className="brotar-feed-skeleton-avatar" />
                      <div className="brotar-feed-skeleton-line-wrap">
                        <div className="brotar-feed-skeleton-line w-40" />
                        <div className="brotar-feed-skeleton-line w-20" />
                      </div>
                    </div>
                    <div className="brotar-feed-skeleton-media" />
                    <div className="brotar-feed-skeleton-body">
                      <div className="brotar-feed-skeleton-line w-80" />
                      <div className="brotar-feed-skeleton-line w-60" />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Empty State */}
            {!isLoadingFeed && filteredPosts.length === 0 && (
              <div className="brotar-feed-empty-state">
                <Sprout size={48} className="brotar-feed-empty-icon" />
                <h3>No hay publicaciones en esta categoría aún</h3>
                <p>
                  Sé el primero en apoyar o revisar todos los proyectos en el catálogo.
                </p>
                <button
                  type="button"
                  className="brotar-feed-empty-btn"
                  onClick={() => setViewMode('catalog')}
                >
                  <Compass size={16} />
                  <span>Explorar Catálogo</span>
                </button>
              </div>
            )}

            {/* Feed Posts */}
            {!isLoadingFeed &&
              filteredPosts.map((post) => (
                <SocialFeedPost
                  key={post.id}
                  post={post}
                  onSelectCampaign={handleSelectCampaign}
                  onSponsorCampaign={handleSponsorCampaign}
                  isAuthenticated={isAuthenticated}
                  onRequireAuth={() => onNavigate && onNavigate('login')}
                  isSaved={savedCampaignIds.has(post.campaignId)}
                  onToggleSave={handleToggleFavorite}
                />
              ))}
          </main>

          {/* Right Sticky Sidebar on Desktop */}
          <div className="brotar-social-sidebar-column">
            <SuggestedSidebar
              suggestedCampaigns={suggestedCampaigns}
              onSelectCampaign={handleSelectCampaign}
              onNavigate={(route) => onNavigate && onNavigate(route)}
            />
          </div>
        </div>
      ) : (
        /* Mode 2: Catalog View */
        <div className="brotar-social-catalog-wrapper">
          <ExploreProjectsPage
            onSelectProject={onSelectProject}
            onNavigate={onNavigate}
          />
        </div>
      )}

      {/* Story Viewer Modal */}
      {selectedStoryIndex !== null && stories.length > 0 && (
        <StoryViewerModal
          stories={stories}
          initialIndex={selectedStoryIndex}
          isOpen={selectedStoryIndex !== null}
          onClose={() => setSelectedStoryIndex(null)}
          onSelectCampaign={handleSelectCampaign}
        />
      )}

      {/* Story / Campaign Update Creator Modal */}
      <CreateStoryModal
        isOpen={isCreateStoryOpen}
        onClose={() => setIsCreateStoryOpen(false)}
        onSuccess={fetchData}
        onNavigate={onNavigate}
      />
    </div>
  );
};
