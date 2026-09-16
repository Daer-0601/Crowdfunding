import type { FC } from 'react';
import { useEffect, useState } from 'react';
import { campaignsApi, type CampaignResponse } from '../../../shared/api/campaignsApi.ts';
import { formatCurrency } from '../../../shared/index.ts';
import { getApiErrorMessage } from '../../auth/utils/getApiErrorMessage.ts';
import { CampaignDetailView } from '../../campaigns/components/CampaignDetailView.tsx';

export const AdminCampaignReviewView: FC = () => {
  const [items, setItems] = useState<CampaignResponse[]>([]);
  const [selected, setSelected] = useState<CampaignResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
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
    const data = await campaignsApi.listPendingReview();
    setItems(data);
  };

  const openDetail = async (id: string) => {
    setActionError(null);
    setActionFeedback(null);
    try {
      const full = await campaignsApi.getById(id);
      setSelected(full);
    } catch (err) {
      setActionError(getApiErrorMessage(err, 'No se pudo cargar el detalle.'));
    }
  };

  const runAction = async (
    action: 'approve' | 'reject' | 'requestChanges' | 'publish',
    id: string,
  ) => {
    if (isActing) {
      return;
    }
    setIsActing(true);
    setActionError(null);
    setActionFeedback(null);
    try {
      let updated: CampaignResponse;
      if (action === 'approve') {
        updated = await campaignsApi.approve(id);
        setActionFeedback('Campaña aprobada.');
      } else if (action === 'reject') {
        updated = await campaignsApi.reject(id);
        setActionFeedback('Campaña rechazada.');
      } else if (action === 'requestChanges') {
        updated = await campaignsApi.requestChanges(id);
        setActionFeedback('Se solicitaron cambios al creador.');
      } else {
        updated = await campaignsApi.publish(id);
        setActionFeedback('Campaña publicada.');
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
                <th>Propietario</th>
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
                  <td>
                    <code style={{ fontSize: 12 }}>{item.ownerUserId}</code>
                  </td>
                  <td>{formatCurrency(item.goalAmount, item.currency || 'BOB')}</td>
                  <td>{new Date(item.createdAt).toLocaleDateString('es-BO')}</td>
                  <td>
                    <button
                      type="button"
                      className="btn-table-action"
                      onClick={() => void openDetail(item.id)}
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
        <div style={{ marginTop: 16 }}>
          <p className="meta-text">
            Limitación: motivos/comentarios de revisión no se persisten (schema sin historial).
          </p>
          {actionFeedback ? <p>{actionFeedback}</p> : null}
          {actionError ? <p role="alert">{actionError}</p> : null}
          <CampaignDetailView campaign={selected} variant="panel" />
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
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
            <button type="button" disabled={isActing} onClick={() => setSelected(null)}>
              Cerrar detalle
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
};
