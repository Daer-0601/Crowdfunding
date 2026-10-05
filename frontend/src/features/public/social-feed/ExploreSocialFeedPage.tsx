import type { FC } from 'react';
import { useState, useEffect, useMemo } from 'react';
import {
  Sparkles,
  LayoutGrid,
  Sprout,
  RefreshCw,
  AlertCircle,
  Compass,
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

  const [isLoadingFeed, setIsLoadingFeed] = useState(true);
  const [isLoadingStories, setIsLoadingStories] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Story Viewer Modal state
  const [selectedStoryIndex, setSelectedStoryIndex] = useState<number | null>(null);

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
      {/* Top Header & View Switcher */}
      <div className="brotar-social-top-header">
        <div className="brotar-social-header-container">
          <div className="brotar-social-title-wrap">
            <h1 className="brotar-social-title">Explorar Brotar</h1>
            <p className="brotar-social-subtitle">
              Sigue en tiempo real las novedades, historias e impacto de las iniciativas verdes.
            </p>
          </div>

          {/* Mode Switcher Tabs */}
          <div className="brotar-view-toggle-bar">
            <button
              type="button"
              className={`brotar-view-tab ${viewMode === 'feed' ? 'is-active' : ''}`}
              onClick={() => setViewMode('feed')}
            >
              <Sparkles size={16} />
              <span>Feed Social</span>
            </button>

            <button
              type="button"
              className={`brotar-view-tab ${viewMode === 'catalog' ? 'is-active' : ''}`}
              onClick={() => setViewMode('catalog')}
            >
              <LayoutGrid size={16} />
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
              isCreator={user?.role === 'creator'}
              onCreateUpdate={() => {
                if (onNavigate) onNavigate('creator-projects');
              }}
            />

            {/* Category Filter Pills */}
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
                />
              ))}
          </main>

          {/* Right Sticky Sidebar on Desktop */}
          <div className="brotar-social-sidebar-column">
            <SuggestedSidebar
              user={user}
              isAuthenticated={isAuthenticated}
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
    </div>
  );
};
