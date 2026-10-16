import type { FC } from 'react';
import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, BadgeCheck, ChevronDown, Star } from 'lucide-react';
import { calculateDaysRemaining, formatCurrency, formatPercentage } from '../../../shared/index.ts';
import { campaignsApi, type CampaignResponse } from '../../../shared/api/campaignsApi.ts';
import { getApiErrorMessage } from '../../auth/utils/getApiErrorMessage.ts';
import {
  categoryLabels,
  heroContent,
  impactStats,
  PROJECTS_PAGE_SIZE,
  purposeCards,
  purposeContent,
} from './homeContent.ts';
import './HomePage.css';

export interface HomePageProps {
  onNavigate?: (route: string) => void;
  onSelectProject?: (projectId: string) => void;
}

const ALL_CATEGORIES = 'all';

/**
 * El layout publico centra el contenido en 1200px (.brotar-main-content), asi que
 * las bandas a sangre completa se sacan con margenes negativos. Usamos el ancho real
 * del viewport (sin la barra de scroll) en vez de 100vw para no provocar desborde
 * horizontal, que rompia el header sticky.
 */
function useViewportWidthVariable(): void {
  useEffect(() => {
    const sync = () => {
      document.documentElement.style.setProperty(
        '--brotar-viewport-width',
        `${document.documentElement.clientWidth}px`,
      );
    };
    sync();
    window.addEventListener('resize', sync);
    return () => window.removeEventListener('resize', sync);
  }, []);
}

export const HomePage: FC<HomePageProps> = ({ onNavigate, onSelectProject }) => {
  const [campaigns, setCampaigns] = useState<CampaignResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<string>(ALL_CATEGORIES);
  const [visibleCount, setVisibleCount] = useState(PROJECTS_PAGE_SIZE);

  useViewportWidthVariable();

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const data = await campaignsApi.listPublic();
        if (!cancelled) {
          setCampaigns(data);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(getApiErrorMessage(err, 'No se pudieron cargar los proyectos.'));
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  /** El destacado es la campana publicada mas cerca de su meta. */
  const featured = useMemo(() => {
    if (campaigns.length === 0) return null;
    return campaigns.reduce((best, candidate) =>
      formatPercentage(candidate.currentAmount, candidate.goalAmount) >
      formatPercentage(best.currentAmount, best.goalAmount)
        ? candidate
        : best,
    );
  }, [campaigns]);

  const gridCampaigns = useMemo(
    () => campaigns.filter((campaign) => campaign.id !== featured?.id),
    [campaigns, featured],
  );

  /** Solo mostramos filtros de categorias que existen de verdad en la base. */
  const availableCategories = useMemo(() => {
    const unique = new Set(gridCampaigns.map((campaign) => campaign.category));
    return Array.from(unique);
  }, [gridCampaigns]);

  const filteredCampaigns = useMemo(
    () =>
      activeCategory === ALL_CATEGORIES
        ? gridCampaigns
        : gridCampaigns.filter((campaign) => campaign.category === activeCategory),
    [gridCampaigns, activeCategory],
  );

  const visibleCampaigns = filteredCampaigns.slice(0, visibleCount);
  const hasMore = visibleCount < filteredCampaigns.length;

  const selectCategory = (category: string) => {
    setActiveCategory(category);
    setVisibleCount(PROJECTS_PAGE_SIZE);
  };

  const renderDaysRemaining = (campaign: CampaignResponse) => {
    if (!campaign.endDate) return 'Sin fecha límite';
    const days = calculateDaysRemaining(campaign.endDate);
    return days === 0 ? 'Último día' : `${days} días restantes`;
  };

  /** Banda de impacto: datos reales de las campañas publicadas. */
  const impactValues = useMemo(() => {
    const raised = campaigns.reduce((sum, campaign) => sum + (Number(campaign.currentAmount) || 0), 0);
    const progress =
      campaigns.length > 0
        ? Math.round(
            campaigns.reduce(
              (sum, campaign) => sum + formatPercentage(campaign.currentAmount, campaign.goalAmount),
              0,
            ) / campaigns.length,
          )
        : 0;
    const currency = campaigns[0]?.currency || 'BOB';
    return {
      projects: String(campaigns.length),
      raised: formatCurrency(raised, currency),
      progress: `${progress}%`,
    };
  }, [campaigns]);

  return (
    <div className="brotar-landing">
      <section className="brotar-landing__bleed brotar-hero">
        <div className="brotar-hero__overlay" />
        <div className="brotar-landing__inner brotar-hero__content">
          <span className="brotar-hero__badge">
            <BadgeCheck size={14} aria-hidden="true" />
            {heroContent.badge}
          </span>
          <h1 className="brotar-hero__title">{heroContent.title}</h1>
          <p className="brotar-hero__description">{heroContent.description}</p>
          <div className="brotar-hero__actions">
            <button
              type="button"
              className="brotar-landing__btn brotar-landing__btn--primary"
              onClick={() => onNavigate?.('explore-projects')}
            >
              {heroContent.primaryAction}
              <ArrowRight size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="brotar-landing__btn brotar-landing__btn--ghost"
              onClick={() => onNavigate?.('how-it-works')}
            >
              {heroContent.secondaryAction}
            </button>
          </div>
        </div>
      </section>

      <section className="brotar-landing__bleed brotar-impact">
        <div className="brotar-landing__inner brotar-impact__grid">
          {impactStats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div className="brotar-impact__item" key={stat.id}>
                <span className="brotar-impact__icon">
                  <Icon size={18} aria-hidden="true" />
                </span>
                <div>
                  <p className="brotar-impact__value">
                    {isLoading || error ? '—' : impactValues[stat.id]}
                  </p>
                  <p className="brotar-impact__label">{stat.label}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="brotar-purpose">
        <p className="brotar-purpose__eyebrow">{purposeContent.eyebrow}</p>
        <h2 className="brotar-purpose__title">{purposeContent.title}</h2>
        <p className="brotar-purpose__description">{purposeContent.description}</p>
        <div className="brotar-purpose__grid">
          {purposeCards.map((card) => {
            const Icon = card.icon;
            return (
              <article className="brotar-purpose__card" key={card.id}>
                <span className="brotar-purpose__card-icon">
                  <Icon size={20} aria-hidden="true" />
                </span>
                <h3 className="brotar-purpose__card-title">{card.title}</h3>
                <p className="brotar-purpose__card-text">{card.description}</p>
              </article>
            );
          })}
        </div>
      </section>

      {error ? (
        <p className="brotar-landing__message" role="alert">
          {error}
        </p>
      ) : null}

      {isLoading ? (
        <p className="brotar-landing__message">Cargando proyectos publicados…</p>
      ) : null}

      {!isLoading && !error && campaigns.length === 0 ? (
        <p className="brotar-landing__message">
          Todavía no hay proyectos publicados. Vuelve pronto.
        </p>
      ) : null}

      {featured ? (
        <section className="brotar-featured">
          <h2 className="brotar-section-title">Proyecto Destacado</h2>
          <article className="brotar-featured__card">
            <div className="brotar-featured__media">
              {featured.coverImageUrl ? (
                <img src={featured.coverImageUrl} alt="" loading="lazy" />
              ) : (
                <div className="brotar-featured__media-fallback" aria-hidden="true" />
              )}
            </div>
            <div className="brotar-featured__body">
              <p className="brotar-featured__eyebrow">
                {categoryLabels[featured.category] ?? featured.category}
                {featured.location ? ` · ${featured.location}` : ''}
              </p>
              <h3 className="brotar-featured__title">{featured.title}</h3>
              <p className="brotar-featured__summary">
                {featured.shortSummary ?? 'Campaña publicada en Brotar.'}
              </p>

              <div className="brotar-progress">
                <div className="brotar-progress__track">
                  <div
                    className="brotar-progress__fill"
                    style={{
                      width: `${formatPercentage(featured.currentAmount, featured.goalAmount)}%`,
                    }}
                  />
                </div>
              </div>

              <div className="brotar-featured__metrics">
                <div>
                  <p className="brotar-featured__amount">
                    {formatCurrency(featured.currentAmount, featured.currency || 'BOB')}
                  </p>
                  <p className="brotar-featured__amount-label">
                    de meta de {formatCurrency(featured.goalAmount, featured.currency || 'BOB')}
                  </p>
                </div>
                <div className="brotar-featured__metrics-right">
                  <p className="brotar-featured__percentage">
                    {formatPercentage(featured.currentAmount, featured.goalAmount)}%
                  </p>
                  <p className="brotar-featured__amount-label">{renderDaysRemaining(featured)}</p>
                </div>
              </div>

              <div className="brotar-featured__footer">
                <span className="brotar-featured__backers">
                  <Star size={14} aria-hidden="true" />
                  {categoryLabels[featured.category] ?? featured.category} ·{' '}
                  {featured.fundingModel === 'all_or_nothing' ? 'Todo o nada' : 'Financiación flexible'}
                </span>
                <button
                  type="button"
                  className="brotar-landing__btn brotar-landing__btn--dark"
                  onClick={() => onSelectProject?.(featured.id)}
                >
                  Apoyar ahora
                </button>
              </div>
            </div>
          </article>
        </section>
      ) : null}

      {gridCampaigns.length > 0 ? (
        <section className="brotar-projects">
          <header className="brotar-projects__header">
            <h2 className="brotar-section-title">Proyectos Activos</h2>
            <div className="brotar-projects__filters">
              <button
                type="button"
                className={`brotar-chip ${activeCategory === ALL_CATEGORIES ? 'is-active' : ''}`}
                onClick={() => selectCategory(ALL_CATEGORIES)}
              >
                Todos los proyectos
              </button>
              {availableCategories.map((category) => (
                <button
                  type="button"
                  key={category}
                  className={`brotar-chip ${activeCategory === category ? 'is-active' : ''}`}
                  onClick={() => selectCategory(category)}
                >
                  {categoryLabels[category] ?? category}
                </button>
              ))}
            </div>
          </header>

          <p className="brotar-projects__count">
            {filteredCampaigns.length}{' '}
            {filteredCampaigns.length === 1 ? 'campaña activa' : 'campañas activas'}
          </p>

          <div className="brotar-projects__grid">
            {visibleCampaigns.map((campaign) => {
              const percentage = formatPercentage(campaign.currentAmount, campaign.goalAmount);
              return (
                <article className="brotar-project-card" key={campaign.id}>
                  <div className="brotar-project-card__media">
                    {campaign.coverImageUrl ? (
                      <img src={campaign.coverImageUrl} alt="" loading="lazy" />
                    ) : (
                      <div className="brotar-project-card__media-fallback" aria-hidden="true" />
                    )}
                    <span className="brotar-project-card__badge">
                      {categoryLabels[campaign.category] ?? campaign.category}
                    </span>
                  </div>
                  <div className="brotar-project-card__body">
                    <h3 className="brotar-project-card__title">{campaign.title}</h3>
                    <p className="brotar-project-card__summary">
                      {campaign.shortSummary ?? 'Campaña publicada en Brotar.'}
                    </p>

                    <div className="brotar-progress">
                      <div className="brotar-progress__track">
                        <div className="brotar-progress__fill" style={{ width: `${percentage}%` }} />
                      </div>
                    </div>

                    <div className="brotar-project-card__metrics">
                      <span className="brotar-project-card__amount">
                        <strong>
                          {formatCurrency(campaign.currentAmount, campaign.currency || 'BOB')}
                        </strong>{' '}
                        recaudados
                      </span>
                      <span className="brotar-project-card__percentage">{percentage}%</span>
                    </div>

                    <footer className="brotar-project-card__footer">
                      <span>{renderDaysRemaining(campaign)}</span>
                      <button
                        type="button"
                        className="brotar-project-card__link"
                        onClick={() => onSelectProject?.(campaign.id)}
                      >
                        Ver detalles
                        <ArrowRight size={14} aria-hidden="true" />
                      </button>
                    </footer>
                  </div>
                </article>
              );
            })}
          </div>

          {hasMore ? (
            <button
              type="button"
              className="brotar-projects__more"
              onClick={() => setVisibleCount((count) => count + PROJECTS_PAGE_SIZE)}
            >
              Cargar más proyectos
              <ChevronDown size={16} aria-hidden="true" />
            </button>
          ) : null}
        </section>
      ) : null}
    </div>
  );
};
