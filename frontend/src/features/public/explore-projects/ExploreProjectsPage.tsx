import type { FC } from 'react';
import { useEffect, useState } from 'react';
import { Card, Button, formatCurrency, formatPercentage } from '../../../shared/index.ts';
import { campaignsApi, type CampaignResponse } from '../../../shared/api/campaignsApi.ts';
import { getApiErrorMessage } from '../../auth/utils/getApiErrorMessage.ts';

export interface ExploreProjectsPageProps {
  onSelectProject?: (projectId: string) => void;
}

export const ExploreProjectsPage: FC<ExploreProjectsPageProps> = ({ onSelectProject }) => {
  const [campaigns, setCampaigns] = useState<CampaignResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  return (
    <div className="feature-page explore-page">
      <div className="page-header">
        <h1 className="page-title">Explorar Proyectos Verdes</h1>
        <p className="page-subtitle">
          Descubre iniciativas ecológicas publicadas y apóyalas directamente.
        </p>
      </div>

      {isLoading ? <p>Cargando proyectos publicados…</p> : null}
      {error ? <p role="alert">{error}</p> : null}
      {!isLoading && !error && campaigns.length === 0 ? (
        <p>No hay proyectos publicados por ahora.</p>
      ) : null}

      <div className="projects-grid">
        {campaigns.map((campaign) => {
          const currency = campaign.currency || 'BOB';
          const percentage = formatPercentage(campaign.currentAmount, campaign.goalAmount);
          return (
            <Card key={campaign.id} className="project-card" padding="lg">
              {campaign.coverImageUrl ? (
                <img
                  src={campaign.coverImageUrl}
                  alt=""
                  style={{ width: '100%', maxHeight: 140, objectFit: 'cover', borderRadius: 8 }}
                />
              ) : (
                <div className="project-icon-banner">🌱</div>
              )}
              <div className="project-category-badge">{campaign.category}</div>
              <h3 className="project-title">{campaign.title}</h3>
              <p className="project-desc">
                {campaign.shortSummary || 'Campaña publicada en Brotar.'}
              </p>

              <div className="project-progress-container">
                <div className="progress-bar-bg">
                  <div className="progress-bar-fill" style={{ width: `${percentage}%` }} />
                </div>
                <div className="progress-metrics">
                  <span className="metric-current">
                    {formatCurrency(campaign.currentAmount, currency)}
                  </span>
                  <span className="metric-percentage">{percentage}%</span>
                </div>
              </div>

              <div className="project-footer">
                <span className="backers-count">
                  Meta {formatCurrency(campaign.goalAmount, currency)}
                </span>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => onSelectProject?.(campaign.id)}
                >
                  Ver Detalles
                </Button>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
};
