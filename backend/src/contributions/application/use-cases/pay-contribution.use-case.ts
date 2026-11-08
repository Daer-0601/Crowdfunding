import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { isRewardSoldOut } from '../../domain/contribution-validation.rules';
import { RewardUnavailableError } from '../../domain/reward-unavailable.error';
import {
  CONTRIBUTION_REPOSITORY_PORT,
  type ContributionRepositoryPort,
  type ContributionView,
} from '../ports/contribution.repository.port';
import {
  PAYMENT_GATEWAY_PORT,
  type PaymentChargeRequest,
  type PaymentGatewayPort,
  type PaymentMethod,
} from '../ports/payment-gateway.port';

export interface PayContributionCommand {
  contributionId: string;
  sponsorUserId: string;
  method: PaymentMethod;
  card?: PaymentChargeRequest['card'];
}

export interface PayContributionResult {
  approved: boolean;
  declineReason?: string;
  contribution: ContributionView;
}

/**
 * Segundo paso del checkout: cobra el aporte pendiente contra la pasarela.
 *
 * Orden de seguridad financiera (B+C):
 * 1. Claim atomico pending → processing + charge_intent_key.
 * 2. markChargeDispatched (evidencia local de que se invoca la pasarela).
 * 3. Cobro en pasarela (idempotente por contributionId cuando el adaptador lo permite).
 * 4. Persistencia de la referencia de cobro.
 * 5. Confirmacion local (cupo + recaudacion).
 * 6. Si 5 falla tras cobro OK → reembolso compensatorio; solo markFailed si el
 *    gateway confirma el reembolso; si no, refund_pending + conciliacion.
 *
 * Sin gateway_reference tras despacho: resultado desconocido → conciliacion
 * operativa (payment_reconciliations); no reintento automatico de charge.
 * Hasta una pasarela real con consulta de estado, esa recuperacion es manual.
 */
@Injectable()
export class PayContributionUseCase {
  constructor(
    @Inject(CONTRIBUTION_REPOSITORY_PORT)
    private readonly contributionRepository: ContributionRepositoryPort,
    @Inject(PAYMENT_GATEWAY_PORT)
    private readonly paymentGateway: PaymentGatewayPort,
  ) {}

  public async execute(command: PayContributionCommand): Promise<PayContributionResult> {
    const contribution = await this.contributionRepository.findById(command.contributionId);
    if (!contribution) {
      throw new NotFoundException('Aporte no encontrado');
    }
    if (contribution.sponsorUserId !== command.sponsorUserId) {
      throw new ForbiddenException('Este aporte no te pertenece');
    }

    if (contribution.status === 'confirmed') {
      throw new BadRequestException('Este aporte ya fue procesado');
    }
    if (contribution.status === 'refund_pending' || contribution.status === 'refund_failed') {
      throw new ConflictException(
        'Este aporte tiene un reembolso pendiente de conciliacion y no puede cobrarse de nuevo.',
      );
    }

    // Recuperacion: cobro ya registrado pero confirmacion local interrumpida.
    if (contribution.status === 'processing' && contribution.gatewayReference) {
      const method = (contribution.paymentMethod as PaymentMethod | null) ?? command.method;
      return this.resumeLocalConfirmation(contribution, method);
    }
    if (contribution.status === 'processing') {
      return this.handleProcessingWithoutReference(contribution);
    }
    if (contribution.status !== 'pending') {
      throw new BadRequestException('Este aporte ya fue procesado');
    }

    // Evita cobrar cuando ya se sabe que no hay cupo. La garantia real es la
    // comprobacion atomica de confirmPayment: este dato puede quedar viejo.
    if (contribution.rewardId) {
      const reward = await this.contributionRepository.findRewardForCheckout(contribution.rewardId);
      if (!reward || !reward.isActive || isRewardSoldOut(reward)) {
        const reason =
          'La recompensa elegida ya no tiene cupos disponibles. No se realizo ningun cobro.';
        const failed = await this.contributionRepository.markFailed(contribution.id, reason);
        return { approved: false, declineReason: reason, contribution: failed };
      }
    }

    const claimed = await this.contributionRepository.claimForPayment(
      contribution.id,
      command.method,
    );
    if (!claimed) {
      throw new ConflictException(
        'Este aporte ya esta siendo cobrado o fue procesado por otra solicitud.',
      );
    }

    return this.dispatchCharge(claimed, command);
  }

  /**
   * processing sin referencia:
   * - sin despacho → liberar claim (nunca se contacto la pasarela) y pedir reintento;
   * - con despacho → resultado desconocido: conciliacion, sin charge automatico.
   */
  private async handleProcessingWithoutReference(
    contribution: ContributionView,
  ): Promise<PayContributionResult> {
    if (!contribution.chargeDispatchedAt) {
      const released = await this.contributionRepository.releaseUndispatchedClaim(
        contribution.id,
      );
      if (released) {
        throw new ConflictException(
          'El intento de cobro se interrumpio antes de contactar la pasarela. Vuelve a intentar el pago.',
        );
      }
    }

    await this.openUnknownChargeReconciliation(contribution);
    throw new ConflictException(
      'El resultado del cobro es desconocido tras contactar la pasarela. El equipo debe conciliarlo; no se reintento el cobro automaticamente.',
    );
  }

  private async dispatchCharge(
    claimed: ContributionView,
    command: PayContributionCommand,
  ): Promise<PayContributionResult> {
    const dispatched = await this.contributionRepository.markChargeDispatched(claimed.id);

    let chargeResult: Awaited<ReturnType<PaymentGatewayPort['charge']>>;
    try {
      chargeResult = await this.paymentGateway.charge({
        contributionId: claimed.id,
        amount: claimed.amount,
        currency: claimed.currency,
        method: command.method,
        card: command.card,
      });
    } catch {
      // Tras el despacho no afirmamos fallo local: el cobro pudo haberse aceptado.
      await this.openUnknownChargeReconciliation(dispatched);
      throw new ConflictException(
        'No se pudo confirmar el resultado del cobro en la pasarela. El equipo debe conciliarlo; no se marco el aporte como fallido ni cobrado.',
      );
    }

    if (!chargeResult.approved || !chargeResult.reference) {
      const failed = await this.contributionRepository.markFailed(
        claimed.id,
        chargeResult.declineReason ?? 'El pago fue rechazado',
      );
      return {
        approved: false,
        declineReason: chargeResult.declineReason ?? 'El pago fue rechazado',
        contribution: failed,
      };
    }

    await this.contributionRepository.attachGatewayReference(
      claimed.id,
      chargeResult.reference,
    );

    try {
      const confirmed = await this.contributionRepository.confirmPayment(claimed.id, {
        paymentMethod: command.method,
        gatewayReference: chargeResult.reference,
      });
      return { approved: true, contribution: confirmed };
    } catch (error) {
      return this.compensateFailedConfirmation(claimed, chargeResult.reference, error);
    }
  }

  /**
   * Reanuda la confirmacion local cuando ya existe referencia de cobro.
   * No vuelve a llamar a charge: evita un segundo intento de cobro tras un crash.
   */
  private async resumeLocalConfirmation(
    contribution: ContributionView,
    method: PaymentMethod,
  ): Promise<PayContributionResult> {
    const reference = contribution.gatewayReference;
    if (!reference) {
      throw new ConflictException(
        'Este aporte ya tiene un cobro en curso. Espera un momento e intenta de nuevo si no se confirma.',
      );
    }
    try {
      const confirmed = await this.contributionRepository.confirmPayment(contribution.id, {
        paymentMethod: method,
        gatewayReference: reference,
      });
      return { approved: true, contribution: confirmed };
    } catch (error) {
      return this.compensateFailedConfirmation(contribution, reference, error);
    }
  }

  private async openUnknownChargeReconciliation(contribution: ContributionView): Promise<void> {
    const intentKey = contribution.chargeIntentKey ?? contribution.id;
    await this.contributionRepository.recordPaymentDiscrepancy({
      contributionId: contribution.id,
      gatewayReference: `intent:${intentKey}`,
      internalAmount: contribution.amount,
      currency: contribution.currency,
      note:
        'Resultado de cobro desconocido tras invocar la pasarela (sin gateway_reference). Conciliacion manual hasta integrar consulta remota del proveedor.',
    });
  }

  /**
   * Cobro externo ya ocurrio: hay que gestionar el reembolso sin depender de
   * rewardId. Solo se informa devolucion al usuario si la pasarela confirma.
   */
  private async compensateFailedConfirmation(
    contribution: ContributionView,
    chargeReference: string,
    error: unknown,
  ): Promise<PayContributionResult> {
    const soldOut = error instanceof RewardUnavailableError;

    const refundReason = soldOut
      ? 'Recompensa agotada antes de confirmar el pago'
      : 'Confirmacion local fallida tras cobro aprobado';

    let refunded = false;
    try {
      const refundResult = await this.paymentGateway.refund({
        contributionId: contribution.id,
        reference: chargeReference,
        amount: contribution.amount,
        currency: contribution.currency,
        reason: refundReason,
      });
      refunded = Boolean(refundResult.refunded);
    } catch {
      refunded = false;
    }

    if (refunded) {
      const reason = soldOut
        ? 'La recompensa se agoto mientras procesabamos tu pago. Te devolvimos el cobro; puedes elegir otra recompensa o apoyar con una donacion.'
        : 'No pudimos confirmar tu aporte despues del cobro. Te devolvimos el importe; puedes intentar de nuevo.';
      const failed = await this.contributionRepository.markFailed(contribution.id, reason);
      return { approved: false, declineReason: reason, contribution: failed };
    }

    const pendingReason =
      'El cobro se registro en la pasarela pero el reembolso automatico no se confirmo. El equipo debe conciliarlo; no se marco como reembolsado.';
    await this.contributionRepository.markRefundPending(
      contribution.id,
      pendingReason,
      chargeReference,
    );
    await this.contributionRepository.recordPaymentDiscrepancy({
      contributionId: contribution.id,
      gatewayReference: chargeReference,
      internalAmount: contribution.amount,
      currency: contribution.currency,
      note: pendingReason,
    });

    // No fingimos reembolso confirmado: el cliente recibe conflicto operativo.
    throw new ConflictException(pendingReason);
  }
}
