import { BadRequestException, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type {
  PaymentChargeRequest,
  PaymentChargeResult,
  PaymentGatewayPort,
  PaymentRefundRequest,
  PaymentRefundResult,
} from '../../application/ports/payment-gateway.port';

/**
 * Pasarela de pago simulada.
 *
 * No existe integracion real todavia, asi que el resultado se decide por los
 * ultimos cuatro digitos de la tarjeta. Es deterministico a proposito: permite
 * probar el camino feliz y los rechazos sin depender de un servicio externo.
 *
 *   termina en 0000 -> rechazado por fondos insuficientes
 *   termina en 1111 -> rechazado porque la tarjeta esta reportada
 *   termina en 9999 -> rechazado por error de la pasarela
 *   cualquier otro  -> aprobado
 *
 * QR y transferencia se aprueban siempre: representan un pago ya acreditado.
 *
 * Idempotencia: charge/refund se memoizan por contributionId / reference para
 * que reintentos no inventen un segundo cobro o un segundo reembolso.
 * Esto NO simula conciliacion remota real: no hay consulta de estado al proveedor.
 */
@Injectable()
export class SimulatedPaymentGateway implements PaymentGatewayPort {
  private static readonly DECLINE_REASONS: Record<string, string> = {
    '0000': 'Fondos insuficientes',
    '1111': 'Tarjeta reportada por el emisor',
    '9999': 'La pasarela no pudo procesar el cobro',
  };

  private readonly chargesByContribution = new Map<string, PaymentChargeResult>();
  private readonly refundsByKey = new Map<string, PaymentRefundResult>();

  /** Hooks de prueba: forzar fallo de reembolso sin inventar API del proveedor. */
  public failNextRefunds = 0;

  public async charge(request: PaymentChargeRequest): Promise<PaymentChargeResult> {
    const cached = this.chargesByContribution.get(request.contributionId);
    if (cached) {
      return cached;
    }

    if (request.method !== 'card') {
      const approved = {
        approved: true as const,
        reference: this.buildReference(request.method),
      };
      this.chargesByContribution.set(request.contributionId, approved);
      return approved;
    }

    const card = request.card;
    if (!card) {
      throw new BadRequestException('Faltan los datos de la tarjeta');
    }

    this.validateCard(card);

    const digits = card.number.replace(/\D/g, '');
    const declineReason = SimulatedPaymentGateway.DECLINE_REASONS[digits.slice(-4)];

    // Pequena espera para que el frontend muestre su estado de "procesando".
    await new Promise((resolve) => setTimeout(resolve, 400));

    if (declineReason) {
      const declined = { approved: false as const, declineReason };
      // Los rechazos no se cachean como cobro exitoso: un reintento legitimo puede repetirse.
      return declined;
    }

    const approved = {
      approved: true as const,
      reference: this.buildReference('card'),
    };
    this.chargesByContribution.set(request.contributionId, approved);
    return approved;
  }

  /**
   * La devolucion simulada se acepta cuando existe el cobro original.
   * Reintentos con la misma referencia reutilizan el resultado (no doble reembolso).
   */
  public async refund(request: PaymentRefundRequest): Promise<PaymentRefundResult> {
    if (!request.reference) {
      return { refunded: false };
    }

    const key = `${request.contributionId}:${request.reference}`;
    const cached = this.refundsByKey.get(key);
    if (cached) {
      return cached;
    }

    if (this.failNextRefunds > 0) {
      this.failNextRefunds -= 1;
      const failed = { refunded: false as const };
      // No cachear fallos: un reintento seguro debe poder intentarlo de nuevo.
      return failed;
    }

    const ok = { refunded: true as const, reference: this.buildReference('refund') };
    this.refundsByKey.set(key, ok);
    return ok;
  }

  /** Contadores de prueba para verificar invocaciones reales. */
  public getChargeInvocationKeys(): string[] {
    return [...this.chargesByContribution.keys()];
  }

  private validateCard(card: NonNullable<PaymentChargeRequest['card']>): void {
    const digits = card.number.replace(/\D/g, '');

    if (digits.length !== 16) {
      throw new BadRequestException('El numero de tarjeta debe tener 16 digitos');
    }
    if (card.holder.trim().length < 3) {
      throw new BadRequestException('El nombre del titular no es valido');
    }
    if (!/^\d{3,4}$/.test(card.cvv)) {
      throw new BadRequestException('El CVV no es valido');
    }

    const expiryMatch = /^(\d{2})\/(\d{2})$/.exec(card.expiry.trim());
    if (!expiryMatch) {
      throw new BadRequestException('La fecha de vencimiento debe tener el formato MM/AA');
    }

    const month = Number(expiryMatch[1]);
    const year = 2000 + Number(expiryMatch[2]);
    if (month < 1 || month > 12) {
      throw new BadRequestException('El mes de vencimiento no es valido');
    }

    // Vence al final del mes indicado.
    const expiresAt = new Date(year, month, 1);
    if (expiresAt <= new Date()) {
      throw new BadRequestException('La tarjeta esta vencida');
    }
  }

  private buildReference(method: string): string {
    const prefixes: Record<string, string> = { card: 'SIMC', qr: 'SIMQ', refund: 'SIMR' };
    const prefix = prefixes[method] ?? 'SIMT';
    return `${prefix}-${randomUUID().slice(0, 8).toUpperCase()}`;
  }
}

/** Fail closed: production must explicitly identify itself as a demo. */
export function createConfiguredPaymentGateway(): PaymentGatewayPort {
  const mode = process.env.PAYMENTS_MODE;
  if ((mode && mode !== 'demo') || (process.env.NODE_ENV === 'production' && mode !== 'demo')) {
    throw new Error('No hay pasarela real configurada. PAYMENTS_MODE=demo habilita únicamente pagos simulados.');
  }
  return new SimulatedPaymentGateway();
}
