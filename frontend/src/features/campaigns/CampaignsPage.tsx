import type { FC } from 'react';
import { useEffect, useState } from 'react';
import { Card, Button, formatCurrency } from '../../shared/index.ts';
import { campaignsApi, type CampaignResponse } from '../../shared/api/campaignsApi.ts';
import { getApiErrorMessage } from '../auth/utils/getApiErrorMessage.ts';

export interface CampaignsPageProps {
  onSelectCampaign?: (campaignId: string) => void;
}

export const CampaignsPage: FC<CampaignsPageProps> = ({ onSelectCampaign }) => {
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
          setError(getApiErrorMessage(err, 'No se pudieron cargar las campañas.'));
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
    <div className="feature-page campaigns-page">
      <div className="page-header">
        <h1 className="page-title">Campañas Ecológicas Destacadas</h1>
        <p className="page-subtitle">
          Explora convocatorias publicadas en la plataforma Brotar.
        </p>
      </div>

      {isLoading ? <p>Cargando campañas publicadas…</p> : null}
      {error ? <p role="alert">{error}</p> : null}
      {!isLoading && !error && campaigns.length === 0 ? (
        <p>No hay campañas publicadas por ahora.</p>
      ) : null}

      <div className="campaigns-grid">
        {campaigns.map((campaign) => {
          const currency = campaign.currency || 'BOB';
          return (
            <Card key={campaign.id} padding="lg" className="campaign-card">
              {campaign.coverImageUrl ? (
                <img
                  src={campaign.coverImageUrl}
                  alt=""
                  style={{ width: '100%', maxHeight: 160, objectFit: 'cover', borderRadius: 8 }}
                />
              ) : (
                <div className="campaign-tag">Sin portada</div>
              )}
              <div className="campaign-tag">{campaign.category}</div>
              <h3>{campaign.title}</h3>
              <p>{campaign.shortSummary || 'Campaña publicada en Brotar.'}</p>
              <div className="campaign-meta">
                <span>
                  Meta: <strong>{formatCurrency(campaign.goalAmount, currency)}</strong>
                </span>
                <span>
                  Recaudado:{' '}
                  <strong>{formatCurrency(campaign.currentAmount, currency)}</strong>
                </span>
              </div>
              <Button
                size="md"
                variant="secondary"
                onClick={() => onSelectCampaign?.(campaign.id)}
              >
                Ver campaña
              </Button>
            </Card>
          );
        })}
      </div>
    </div>
  );
};
