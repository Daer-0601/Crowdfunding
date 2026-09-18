import type { FC } from 'react';
import { useCallback, useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Landmark,
  PieChart,
  RefreshCw,
  Search,
  SendHorizontal,
  TrendingUp,
  TriangleAlert,
} from 'lucide-react';
import {
  financeApi,
  type FinanceSummary,
  type Paginated,
  type Payment,
} from '../../../../shared/api/financeApi.ts';
import { getApiErrorMessage } from '../../../auth/utils/getApiErrorMessage.ts';
import {
  downloadCsv,
  formatCompactMoney,
  formatDate,
  formatMoney,
  paymentStatusLabels,
  paymentStatusTone,
} from './financeLabels.ts';
import './FinanceModule.css';

const PAGE_SIZE = 8;

/** Pantalla "Resumen Financiero" del Figma (Finanzas - Brotar Admin). */
export const AdminFinanceView: FC = () => {
  const [summary, setSummary] = useState<FinanceSummary | null>(null);
  const [payments, setPayments] = useState<Paginated<Payment> | null>(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    try {
      const [summaryData, paymentsData] = await Promise.all([
        financeApi.getSummary(),
        financeApi.listPayments({ search: search || undefined, page, limit: PAGE_SIZE }),
      ]);
      setSummary(summaryData);
      setPayments(paymentsData);
      setError(null);
    } catch (err) {
      setError(getApiErrorMessage(err, 'No se pudo cargar el resumen financiero.'));
    } finally {
      setIsLoading(false);
    }
  }, [search, page]);

  useEffect(() => {
    const timer = setTimeout(() => void load(), search ? 350 : 0);
    return () => clearTimeout(timer);
  }, [load, search]);

  const exportCsv = () => {
    if (!payments) return;
    downloadCsv(
      `brotar-pagos-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Proyecto', 'Patrocinador', 'Fecha', 'Monto', 'Moneda', 'Estado'],
      payments.items.map((payment) => [
        payment.campaignTitle,
        payment.sponsorName,
        formatDate(payment.paidAt ?? payment.createdAt),
        payment.amount,
        payment.currency,
        paymentStatusLabels[payment.status],
      ]),
    );
  };

  const totalPages = payments ? Math.max(1, Math.ceil(payments.total / payments.limit)) : 1;

  return (
    <div className="brotar-finance">
      <header className="brotar-finance__header">
        <div>
          <h1 className="brotar-finance__title">Resumen Financiero</h1>
          <p className="brotar-finance__subtitle">
            Estado de cuentas y recaudación de campañas.
          </p>
        </div>
        <div className="brotar-finance__actions">
          <button
            type="button"
            className="brotar-finance__btn"
            onClick={exportCsv}
            disabled={!payments || payments.items.length === 0}
          >
            <Download size={16} />
            Exportar CSV
          </button>
          <button
            type="button"
            className="brotar-finance__btn brotar-finance__btn--accent"
            onClick={() => void load()}
            disabled={isLoading}
          >
            <RefreshCw size={16} />
            Sincronizar
          </button>
        </div>
      </header>

      {error ? <p className="brotar-finance__error">{error}</p> : null}

      <section className="brotar-finance__cards">
        <article className="brotar-finance-card brotar-finance-card--dark">
          <div className="brotar-finance-card__head">
            <p className="brotar-finance-card__label">Recaudación bruta</p>
            <span className="brotar-finance-card__icon">
              <Landmark size={16} />
            </span>
          </div>
          <p className="brotar-finance-card__value">
            {summary ? formatCompactMoney(summary.grossCollected, summary.currency) : '—'}
          </p>
          <p className="brotar-finance-card__foot">
            {summary?.growthVsPreviousMonth !== null && summary ? (
              <>
                <TrendingUp size={14} />
                {summary.growthVsPreviousMonth > 0 ? '+' : ''}
                {summary.growthVsPreviousMonth}% vs mes anterior
              </>
            ) : (
              'Sin histórico del mes anterior'
            )}
          </p>
        </article>

        <article className="brotar-finance-card">
          <div className="brotar-finance-card__head">
            <p className="brotar-finance-card__label">Comisiones Brotar (5%)</p>
            <span className="brotar-finance-card__icon">
              <PieChart size={16} />
            </span>
          </div>
          <p className="brotar-finance-card__value">
            {summary ? formatCompactMoney(summary.platformCommission, summary.currency) : '—'}
          </p>
          <p className="brotar-finance-card__foot">Ingresos operativos confirmados</p>
        </article>

        <article className="brotar-finance-card brotar-finance-card--tint">
          <div className="brotar-finance-card__head">
            <p className="brotar-finance-card__label">Pendiente de desembolso</p>
            <span className="brotar-finance-card__icon">
              <SendHorizontal size={16} />
            </span>
          </div>
          <p className="brotar-finance-card__value">
            {summary ? formatCompactMoney(summary.pendingDisbursement, summary.currency) : '—'}
          </p>
          <p className="brotar-finance-card__foot brotar-finance-card__foot--alert">
            <TriangleAlert size={14} />
            {summary?.campaignsAwaitingDisbursement ?? 0} campañas en espera
          </p>
        </article>
      </section>

      <section className="brotar-finance__panel">
        <div className="brotar-finance__panel-head">
          <div>
            <h2 className="brotar-finance__panel-title">Listado de pagos recibidos</h2>
            <p className="brotar-finance__panel-subtitle">
              Estado de recaudación y liquidación por proyecto activo.
            </p>
          </div>
          <div className="brotar-finance__search">
            <Search size={16} />
            <input
              type="search"
              value={search}
              placeholder="Buscar proyecto..."
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
          </div>
        </div>

        <div className="brotar-finance__table-wrap">
          <table className="brotar-finance__table">
            <thead>
              <tr>
                <th>Proyecto</th>
                <th>Patrocinador</th>
                <th>Fecha</th>
                <th className="is-numeric">Monto</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {payments?.items.map((payment) => (
                <tr key={payment.id}>
                  <td>
                    <strong>{payment.campaignTitle}</strong>
                  </td>
                  <td>{payment.sponsorName}</td>
                  <td>{formatDate(payment.paidAt ?? payment.createdAt)}</td>
                  <td className="is-numeric brotar-finance__amount-strong">
                    {formatMoney(payment.amount, payment.currency)}
                  </td>
                  <td>
                    <span
                      className={`brotar-finance__badge brotar-finance__badge--${paymentStatusTone[payment.status]}`}
                    >
                      {paymentStatusLabels[payment.status]}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {isLoading ? <p className="brotar-finance__state">Cargando pagos…</p> : null}
        {!isLoading && payments?.items.length === 0 ? (
          <p className="brotar-finance__state">No hay pagos que coincidan con la búsqueda.</p>
        ) : null}

        {payments && payments.total > 0 ? (
          <div className="brotar-finance__pagination">
            <span>
              Mostrando {(payments.page - 1) * payments.limit + 1}-
              {Math.min(payments.page * payments.limit, payments.total)} de {payments.total}
            </span>
            <button
              type="button"
              className="brotar-finance__page-btn"
              disabled={page <= 1}
              onClick={() => setPage((current) => current - 1)}
              aria-label="Página anterior"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              className="brotar-finance__page-btn"
              disabled={page >= totalPages}
              onClick={() => setPage((current) => current + 1)}
              aria-label="Página siguiente"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        ) : null}
      </section>
    </div>
  );
};
