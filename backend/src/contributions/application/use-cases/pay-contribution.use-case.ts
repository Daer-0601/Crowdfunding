import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { isRewardSoldOut } from '../../domain/contribution-validation.rules';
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
 * Orden de seguridad financiera:
 * 1. Claim atomico pending → processing (evita cobros concurrentes).
 * 2. Cobro en pasarela (idempotente por contributionId cuando el adaptador lo permite).
 * 3. Persistencia de la referencia de cobro.
 * 4. Confirmacion local (cupo + recaudacion).
 * 5. Si 4 falla tras cobro OK → reembolso compensatorio; solo markFailed si el
 *    gateway confirma el reembolso; si no, refund_pending + conciliacion.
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
      throw new ConflictException(
        'Este aporte ya tiene un cobro en curso. Espera un momento e intenta de nuevo si no se confirma.',
      );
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

    let chargeResult: Awaited<ReturnType<PaymentGatewayPort['charge']>>;
    try {
      chargeResult = await this.paymentGateway.charge({
        contributionId: contribution.id,
        amount: contribution.amount,
        currency: contribution.currency,
        method: command.method,
        card: command.card,
      });
    } catch (error) {
      await this.contributionRepository.markFailed(
        contribution.id,
        'La pasarela no pudo procesar el cobro',
      );
      throw error;
    }

    if (!chargeResult.approved || !chargeResult.reference) {
      const failed = await this.contributionRepository.markFailed(
        contribution.id,
        chargeResult.declineReason ?? 'El pago fue rechazado',
      );
      return {
        approved: false,
        declineReason: chargeResult.declineReason ?? 'El pago fue rechazado',
        contribution: failed,
      };
    }

    await this.contributionRepository.attachGatewayReference(
      contribution.id,
      chargeResult.reference,
    );

    try {
      const confirmed = await this.contributionRepository.confirmPayment(contribution.id, {
        paymentMethod: command.method,
        gatewayReference: chargeResult.reference,
      });
      return { approved: true, contribution: confirmed };
    } catch (error) {
      return this.compensateFailedConfirmation(contribution, chargeResult.reference, error);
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

  /**
   * Cobro externo ya ocurrio: hay que gestionar el reembolso sin depender de
   * rewardId. Solo se informa devolucion al usuario si la pasarela confirma.
   */
  private async compensateFailedConfirmation(
    contribution: ContributionView,
    chargeReference: string,
    error: unknown,
  ): Promise<PayContributionResult> {
    const soldOut =
      error instanceof ConflictException &&
      /recompensa|agot/i.test(error.message);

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
