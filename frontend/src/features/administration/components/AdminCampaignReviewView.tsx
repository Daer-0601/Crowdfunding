import type { FC } from 'react';
import { useEffect, useState } from 'react';
import { campaignsApi, type CampaignResponse } from '../../../shared/api/campaignsApi.ts';
import { formatCurrency } from '../../../shared/index.ts';
import { getApiErrorMessage } from '../../auth/utils/getApiErrorMessage.ts';

export const AdminCampaignReviewView: FC = () => {
  const [items, setItems] = useState<CampaignResponse[]>([]);
  const [selected, setSelected] = useState<CampaignResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isActing, setIsActing] = useState(false);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const data = await campaignsApi.listPendingReview();
        if (cancelled) {
          return;
        }
        setItems(data);
        setError(null);
      } catch (err) {
        if (!cancelled) {
          setError(getApiErrorMessage(err, 'No se pudo cargar la cola de revisión.'));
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

  const reloadPending = async () => {
    try {
      const data = await campaignsApi.listPendingReview();
      setItems(data);
      setError(null);
    } catch (err) {
      setError(getApiErrorMessage(err, 'No se pudo cargar la cola de revisión.'));
    }
  };

  const runAction = async (
    action: 'approve' | 'reject' | 'requestChanges' | 'publish',
    id: string,
  ) => {
    setIsActing(true);
    setActionError(null);
    try {
      let updated: CampaignResponse;
      if (action === 'approve') {
        updated = await campaignsApi.approve(id);
      } else if (action === 'reject') {
        updated = await campaignsApi.reject(id);
      } else if (action === 'requestChanges') {
        updated = await campaignsApi.requestChanges(id);
      } else {
        updated = await campaignsApi.publish(id);
      }
      setSelected(updated);
      await reloadPending();
    } catch (err) {
      setActionError(getApiErrorMessage(err, 'No se pudo completar la acción.'));
    } finally {
      setIsActing(false);
    }
  };

  return (
    <div className="admin-users-view">
      <div className="admin-section-header">
        <div className="section-title-wrap">
          <h1 className="admin-page-title">Revisión de campañas</h1>
          <p className="admin-page-subtitle">
            Cola de campañas en pending_review, ordenadas por antigüedad.
          </p>
        </div>
      </div>

      {isLoading ? <p>Cargando…</p> : null}
      {error ? <p role="alert">{error}</p> : null}
      {!isLoading && !error && items.length === 0 ? (
        <p>No hay campañas pendientes de revisión.</p>
      ) : null}

      <div className="admin-table-card">
        <div className="verification-table-container">
          <table className="verification-table">
            <thead>
              <tr>
                <th>Título</th>
                <th>Categoría</th>
                <th>Meta</th>
                <th>Creada</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td>{item.title}</td>
                  <td>{item.category}</td>
                  <td>{formatCurrency(item.goalAmount)}</td>
                  <td>{new Date(item.createdAt).toLocaleDateString('es-BO')}</td>
                  <td>
                    <button
                      type="button"
                      className="btn-table-action"
                      onClick={() => setSelected(item)}
                    >
                      Ver detalle
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selected ? (
        <div className="admin-table-card" style={{ marginTop: 16, padding: 16 }}>
          <h3>{selected.title}</h3>
          <p>Estado actual: {selected.status}</p>
          <p>{selected.shortSummary}</p>
          <p>
            Ubicación: {selected.location || '—'} · Tipo: {selected.campaignType} · Modelo:{' '}
            {selected.fundingModel}
          </p>
          <p>Problema: {selected.problem || '—'}</p>
          <p>Solución: {selected.solution || '—'}</p>
          <p>Impacto: {selected.expectedImpact || '—'}</p>
          <p className="meta-text">
            Limitación: motivos/comentarios de revisión no se persisten (schema sin
            historial de campañas).
          </p>
          {actionError ? <p role="alert">{actionError}</p> : null}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {selected.status === 'pending_review' ? (
              <>
                <button
                  type="button"
                  disabled={isActing}
                  onClick={() => void runAction('approve', selected.id)}
                >
                  Aprobar
                </button>
                <button
                  type="button"
                  disabled={isActing}
                  onClick={() => void runAction('requestChanges', selected.id)}
                >
                  Solicitar cambios
                </button>
                <button
                  type="button"
                  disabled={isActing}
                  onClick={() => void runAction('reject', selected.id)}
                >
                  Rechazar
                </button>
              </>
            ) : null}
            {selected.status === 'approved' ? (
              <button
                type="button"
                disabled={isActing}
                onClick={() => void runAction('publish', selected.id)}
              >
                Publicar
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
};
