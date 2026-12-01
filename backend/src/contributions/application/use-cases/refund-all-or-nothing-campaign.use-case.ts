import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  CONTRIBUTION_REPOSITORY_PORT,
  type ContributionRepositoryPort,
} from '../ports/contribution.repository.port';
import { PAYMENT_GATEWAY_PORT, type PaymentGatewayPort } from '../ports/payment-gateway.port';

export interface RefundSettlementResult {
  campaignId: string;
  /** Solo aportes con evidencia de reembolso en pasarela. */
  refundedCount: number;
  refundedAmount: number;
  expiredPending: number;
  /** Aportes en refund_failed que requieren reintento o revision manual. */
  gatewayFailures: string[];
}

/**
 * Liquidacion todo-o-nada:
 * 1. Prepara aportes en refund_pending (sin liberar cupos ni descontar recaudacion).
 *    Incluye confirmed y processing con gateway_reference; no expira cobros en curso.
 * 2. Pide el reembolso a la pasarela.
 * 3. Solo con confirmacion de pasarela pasa a refunded; el ledger (cupo/recaudacion)
 *    solo se deshace si el aporte habia sido confirmed (paid_at).
 * 4. Si la pasarela falla, queda refund_failed — nunca se informa como reembolsado.
 *
 * Limitacion: el puerto actual no consulta el estado remoto de una operacion;
 * la conciliacion se basa en el resultado de refund() y en payment_reconciliations.
 */
@Injectable()
export class RefundAllOrNothingCampaignUseCase {
  private readonly logger = new Logger(RefundAllOrNothingCampaignUseCase.name);

  constructor(
    @Inject(CONTRIBUTION_REPOSITORY_PORT)
    private readonly contributionRepository: ContributionRepositoryPort,
    @Inject(PAYMENT_GATEWAY_PORT)
    private readonly paymentGateway: PaymentGatewayPort,
  ) {}

  public async execute(campaignId: string): Promise<RefundSettlementResult> {
    const preparation =
      await this.contributionRepository.prepareAllOrNothingRefunds(campaignId);

    const gatewayFailures: string[] = [];
    let refundedCount = 0;
    let refundedAmount = 0;

    for (const contribution of preparation.pendingRefunds) {
      let refunded = false;
      try {
        const result = await this.paymentGateway.refund({
          contributionId: contribution.id,
          reference: contribution.gatewayReference,
          amount: contribution.amount,
          currency: contribution.currency,
          reason: 'La campana todo o nada no alcanzo su meta',
        });
        refunded = Boolean(result.refunded);
      } catch (error) {
        this.logger.warn(`No se pudo devolver el aporte ${contribution.id}: ${String(error)}`);
        refunded = false;
      }

      if (refunded) {
        await this.contributionRepository.finalizeContributionRefund(contribution.id);
        refundedCount += 1;
        refundedAmount = Math.round((refundedAmount + contribution.amount) * 100) / 100;
        continue;
      }

      const reason = contribution.gatewayReference
        ? 'La pasarela no confirmo el reembolso'
        : 'Sin referencia de cobro: no se pudo solicitar reembolso a la pasarela';
      await this.contributionRepository.failContributionRefund(contribution.id, reason);
      await this.contributionRepository.recordPaymentDiscrepancy({
        contributionId: contribution.id,
        gatewayReference: contribution.gatewayReference ?? `missing:${contribution.id}`,
        internalAmount: contribution.amount,
        currency: contribution.currency,
        note: reason,
      });
      gatewayFailures.push(contribution.id);
    }

    return {
      campaignId,
      refundedCount,
      refundedAmount,
      expiredPending: preparation.expiredPending,
      gatewayFailures,
    };
  }
}
