import type { FC } from 'react';
import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Banknote,
  CheckCircle2,
  CreditCard,
  Gift,
  Heart,
  Loader2,
  Lock,
  QrCode,
  ShoppingBag,
  XCircle,
} from 'lucide-react';
import { campaignsApi, type CampaignResponse } from '../../shared/api/campaignsApi.ts';
import {
  contributionsApi,
  type Contribution,
  type ContributionType,
  type PaymentMethod,
} from '../../shared/api/contributionsApi.ts';
import { getApiErrorMessage } from '../auth/utils/getApiErrorMessage.ts';
import { formatMoney, SUGGESTED_AMOUNTS } from './contributionLabels.ts';
import './ContributionsModule.css';

export interface ContributionCheckoutPageProps {
  campaignId: string | null;
  onBack: () => void;
  onFinished?: () => void;
}

type Step = 'amount' | 'payment' | 'result';

const TYPE_OPTIONS: { id: ContributionType; label: string; hint: string; icon: typeof Heart }[] = [
  { id: 'donation', label: 'Donación', hint: 'Apoyas el proyecto sin recibir nada a cambio', icon: Heart },
  { id: 'reward', label: 'Recompensa', hint: 'Eliges una recompensa del creador', icon: Gift },
  { id: 'presale', label: 'Preventa', hint: 'Reservas el producto antes de su lanzamiento', icon: ShoppingBag },
];

const METHOD_OPTIONS: { id: PaymentMethod; label: string; icon: typeof CreditCard }[] = [
  { id: 'card', label: 'Tarjeta', icon: CreditCard },
  { id: 'qr', label: 'QR simple', icon: QrCode },
  { id: 'transfer', label: 'Transferencia', icon: Banknote },
];

/** Checkout de aporte: elegir, pagar (simulado) y ver el comprobante. */
export const ContributionCheckoutPage: FC<ContributionCheckoutPageProps> = ({
  campaignId,
  onBack,
  onFinished,
}) => {
  const [campaign, setCampaign] = useState<CampaignResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [step, setStep] = useState<Step>('amount');
  const [amount, setAmount] = useState<string>('');
  const [contributionType, setContributionType] = useState<ContributionType>('donation');
  const [supporterMessage, setSupporterMessage] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);

  const [method, setMethod] = useState<PaymentMethod>('card');
  const [cardNumber, setCardNumber] = useState('');
  const [cardHolder, setCardHolder] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');

  const [contribution, setContribution] = useState<Contribution | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [declineReason, setDeclineReason] = useState<string | null>(null);

  useEffect(() => {
    if (!campaignId) {
      setIsLoading(false);
      setError('No se indicó la campaña a apoyar.');
      return;
    }

    let cancelled = false;
    void (async () => {
      try {
        const data = await campaignsApi.getById(campaignId);
        if (!cancelled) {
          setCampaign(data);
          // El tipo por defecto es el que acepta la campaña.
          setContributionType((data.campaignType as ContributionType) ?? 'donation');
          setError(null);
        }
      } catch (err) {
        if (!cancelled) setError(getApiErrorMessage(err, 'No se pudo cargar la campaña.'));
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [campaignId]);

  const currency = campaign?.currency || 'BOB';
  const numericAmount = Number(amount);
  const isAmountValid = Number.isFinite(numericAmount) && numericAmount >= 10;

  /**
   * Las campañas de recompensa y preventa necesitan que el creador haya
   * cargado recompensas. Ese módulo todavía no está en la base, así que el
   * checkout solo ofrece donación en esos casos y lo dice claramente.
   */
  const availableTypes = useMemo(() => {
    if (!campaign) return TYPE_OPTIONS.filter((option) => option.id === 'donation');
    return TYPE_OPTIONS.filter((option) => option.id === 'donation' || option.id === campaign.campaignType);
  }, [campaign]);

  const commission = useMemo(
    () => (isAmountValid ? Math.round(numericAmount * 5) / 100 : 0),
    [isAmountValid, numericAmount],
  );

  const goToPayment = async () => {
    if (!campaign || !isAmountValid) return;
    setIsSubmitting(true);
    try {
      const created = await contributionsApi.create({
        campaignId: campaign.id,
        amount: numericAmount,
        contributionType,
        supporterMessage: supporterMessage.trim() || undefined,
        isAnonymous,
      });
      setContribution(created);
      setStep('payment');
      setError(null);
    } catch (err) {
      setError(getApiErrorMessage(err, 'No se pudo registrar el aporte.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const submitPayment = async () => {
    if (!contribution) return;
    setIsSubmitting(true);
    setDeclineReason(null);
    try {
      const result = await contributionsApi.pay(
        contribution.id,
        method,
        method === 'card'
          ? { number: cardNumber, holder: cardHolder, expiry: cardExpiry, cvv: cardCvv }
          : undefined,
      );
      setContribution(result.contribution);
      setDeclineReason(result.approved ? null : (result.declineReason ?? 'El pago fue rechazado'));
      setStep('result');
      setError(null);
    } catch (err) {
      setError(getApiErrorMessage(err, 'No se pudo procesar el pago.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const retry = async () => {
    if (!campaign) return;
    setContribution(null);
    setDeclineReason(null);
    setStep('amount');
  };

  const cancelCheckout = async () => {
    if (contribution && contribution.status === 'pending') {
      try {
        await contributionsApi.cancel(contribution.id);
      } catch {
        // Si no se pudo cancelar, el aporte queda pendiente y el patrocinador
        // lo verá en "Mis aportes"; no tiene sentido bloquear la salida.
      }
    }
    onBack();
  };

  if (isLoading) {
    return <p className="brotar-checkout__state">Cargando campaña…</p>;
  }

  if (error && !campaign) {
    return (
      <div className="brotar-checkout">
        <button type="button" className="brotar-checkout__back" onClick={onBack}>
          <ArrowLeft size={16} /> Volver
        </button>
        <p className="brotar-checkout__error">{error}</p>
      </div>
    );
  }

  return (
    <div className="brotar-checkout">
      <button type="button" className="brotar-checkout__back" onClick={cancelCheckout}>
        <ArrowLeft size={16} /> Volver al proyecto
      </button>

      <header className="brotar-checkout__header">
        <h1 className="brotar-checkout__title">Apoyar este proyecto</h1>
        <p className="brotar-checkout__subtitle">{campaign?.title}</p>
      </header>

      <ol className="brotar-checkout__steps">
        {[
          { id: 'amount', label: 'Tu aporte' },
          { id: 'payment', label: 'Pago' },
          { id: 'result', label: 'Comprobante' },
        ].map((item, index) => (
          <li
            key={item.id}
            className={`brotar-checkout__step ${step === item.id ? 'is-active' : ''} ${
              ['amount', 'payment', 'result'].indexOf(step) > index ? 'is-done' : ''
            }`}
          >
            <span>{index + 1}</span>
            {item.label}
          </li>
        ))}
      </ol>

      {error ? <p className="brotar-checkout__error">{error}</p> : null}

      {step === 'amount' ? (
        <section className="brotar-checkout__panel">
          <h2 className="brotar-checkout__panel-title">¿Cómo quieres apoyar?</h2>
          <div className="brotar-checkout__types">
            {availableTypes.map((option) => {
              const Icon = option.icon;
              return (
                <button
                  type="button"
                  key={option.id}
                  className={`brotar-checkout__type ${contributionType === option.id ? 'is-active' : ''}`}
                  onClick={() => setContributionType(option.id)}
                >
                  <Icon size={18} />
                  <strong>{option.label}</strong>
                  <span>{option.hint}</span>
                </button>
              );
            })}
          </div>

          {campaign && campaign.campaignType !== 'donation' ? (
            <p className="brotar-checkout__notice">
              Las recompensas de esta campaña todavía no están publicadas. Puedes apoyarla con una
              donación mientras tanto.
            </p>
          ) : null}

          <h2 className="brotar-checkout__panel-title">Monto del aporte</h2>
          <div className="brotar-checkout__amounts">
            {SUGGESTED_AMOUNTS.map((value) => (
              <button
                type="button"
                key={value}
                className={`brotar-checkout__amount ${Number(amount) === value ? 'is-active' : ''}`}
                onClick={() => setAmount(String(value))}
              >
                {formatMoney(value, currency)}
              </button>
            ))}
          </div>

          <label className="brotar-checkout__field">
            <span>Otro monto ({currency})</span>
            <input
              type="number"
              min={10}
              step="0.01"
              value={amount}
              placeholder="Mínimo 10"
              onChange={(event) => setAmount(event.target.value)}
            />
          </label>

          <label className="brotar-checkout__field">
            <span>Mensaje para el creador (opcional)</span>
            <textarea
              maxLength={500}
              value={supporterMessage}
              placeholder="Cuéntale por qué apoyas este proyecto…"
              onChange={(event) => setSupporterMessage(event.target.value)}
            />
          </label>

          <label className="brotar-checkout__checkbox">
            <input
              type="checkbox"
              checked={isAnonymous}
              onChange={(event) => setIsAnonymous(event.target.checked)}
            />
            Quiero que mi aporte figure como anónimo
          </label>

          {isAmountValid ? (
            <div className="brotar-checkout__summary">
              <div>
                <span>Tu aporte</span>
                <strong>{formatMoney(numericAmount, currency)}</strong>
              </div>
              <div>
                <span>Comisión Brotar (5%)</span>
                <strong>{formatMoney(commission, currency)}</strong>
              </div>
              <div className="is-total">
                <span>Llega al proyecto</span>
                <strong>{formatMoney(numericAmount - commission, currency)}</strong>
              </div>
            </div>
          ) : null}

          <button
            type="button"
            className="brotar-checkout__cta"
            disabled={!isAmountValid || isSubmitting}
            onClick={() => void goToPayment()}
          >
            {isSubmitting ? <Loader2 size={16} className="brotar-checkout__spin" /> : null}
            Continuar al pago
          </button>
        </section>
      ) : null}

      {step === 'payment' && contribution ? (
        <section className="brotar-checkout__panel">
          <h2 className="brotar-checkout__panel-title">Método de pago</h2>
          <div className="brotar-checkout__methods">
            {METHOD_OPTIONS.map((option) => {
              const Icon = option.icon;
              return (
                <button
                  type="button"
                  key={option.id}
                  className={`brotar-checkout__method ${method === option.id ? 'is-active' : ''}`}
                  onClick={() => setMethod(option.id)}
                >
                  <Icon size={18} />
                  {option.label}
                </button>
              );
            })}
          </div>

          {method === 'card' ? (
            <div className="brotar-checkout__card-form">
              <label className="brotar-checkout__field">
                <span>Número de tarjeta</span>
                <input
                  inputMode="numeric"
                  maxLength={19}
                  value={cardNumber}
                  placeholder="4111 1111 1111 1111"
                  onChange={(event) => setCardNumber(event.target.value)}
                />
              </label>
              <label className="brotar-checkout__field">
                <span>Titular</span>
                <input
                  value={cardHolder}
                  placeholder="Como figura en la tarjeta"
                  onChange={(event) => setCardHolder(event.target.value)}
                />
              </label>
              <div className="brotar-checkout__field-row">
                <label className="brotar-checkout__field">
                  <span>Vencimiento</span>
                  <input
                    maxLength={5}
                    value={cardExpiry}
                    placeholder="MM/AA"
                    onChange={(event) => setCardExpiry(event.target.value)}
                  />
                </label>
                <label className="brotar-checkout__field">
                  <span>CVV</span>
                  <input
                    inputMode="numeric"
                    maxLength={4}
                    value={cardCvv}
                    placeholder="123"
                    onChange={(event) => setCardCvv(event.target.value)}
                  />
                </label>
              </div>
              <p className="brotar-checkout__hint">
                <Lock size={13} /> Pago simulado: no se cobra nada ni se guarda el número de la
                tarjeta. Para probar un rechazo, usa una tarjeta terminada en 0000.
              </p>
            </div>
          ) : (
            <p className="brotar-checkout__notice">
              {method === 'qr'
                ? 'Se generará un QR simulado y el aporte se dará por acreditado al confirmar.'
                : 'La transferencia se dará por acreditada al confirmar. Es un pago simulado.'}
            </p>
          )}

          <div className="brotar-checkout__summary">
            <div>
              <span>Aporte a {contribution.campaignTitle}</span>
              <strong>{formatMoney(contribution.amount, contribution.currency)}</strong>
            </div>
            <div className="is-total">
              <span>Total a pagar</span>
              <strong>{formatMoney(contribution.amount, contribution.currency)}</strong>
            </div>
          </div>

          <button
            type="button"
            className="brotar-checkout__cta"
            disabled={isSubmitting}
            onClick={() => void submitPayment()}
          >
            {isSubmitting ? <Loader2 size={16} className="brotar-checkout__spin" /> : null}
            {isSubmitting ? 'Procesando pago…' : 'Pagar ahora'}
          </button>
        </section>
      ) : null}

      {step === 'result' && contribution ? (
        <section className="brotar-checkout__panel brotar-checkout__panel--result">
          {contribution.status === 'confirmed' ? (
            <>
              <CheckCircle2 size={44} className="brotar-checkout__result-icon is-ok" />
              <h2 className="brotar-checkout__result-title">¡Gracias por tu aporte!</h2>
              <p className="brotar-checkout__result-text">
                Aportaste {formatMoney(contribution.amount, contribution.currency)} a{' '}
                {contribution.campaignTitle}.
              </p>
              <dl className="brotar-checkout__receipt">
                <div>
                  <dt>Comprobante</dt>
                  <dd>{contribution.gatewayReference}</dd>
                </div>
                <div>
                  <dt>Método</dt>
                  <dd>{contribution.paymentMethod}</dd>
                </div>
                <div>
                  <dt>Llega al proyecto</dt>
                  <dd>{formatMoney(contribution.netAmount, contribution.currency)}</dd>
                </div>
              </dl>
              <div className="brotar-checkout__result-actions">
                <button type="button" className="brotar-checkout__cta" onClick={() => onFinished?.()}>
                  Ver mis aportes
                </button>
                <button type="button" className="brotar-checkout__ghost" onClick={onBack}>
                  Volver al proyecto
                </button>
              </div>
            </>
          ) : (
            <>
              <XCircle size={44} className="brotar-checkout__result-icon is-error" />
              <h2 className="brotar-checkout__result-title">No pudimos cobrar tu aporte</h2>
              <p className="brotar-checkout__result-text">
                {declineReason ?? contribution.failureReason ?? 'El pago fue rechazado.'}
              </p>
              <div className="brotar-checkout__result-actions">
                <button type="button" className="brotar-checkout__cta" onClick={() => void retry()}>
                  Intentar de nuevo
                </button>
                <button type="button" className="brotar-checkout__ghost" onClick={onBack}>
                  Volver al proyecto
                </button>
              </div>
            </>
          )}
        </section>
      ) : null}
    </div>
  );
};
