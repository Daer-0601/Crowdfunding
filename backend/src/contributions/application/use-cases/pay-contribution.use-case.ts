import { BadRequestException, ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common';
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
 * Si se aprueba, el repositorio confirma el aporte y suma el monto a la
 * campana en una sola transaccion; si se rechaza, el aporte queda fallido con
 * el motivo, sin tocar el recaudado.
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
    if (contribution.status !== 'pending') {
      throw new BadRequestException('Este aporte ya fue procesado');
    }

    const result = await this.paymentGateway.charge({
      contributionId: contribution.id,
      amount: contribution.amount,
      currency: contribution.currency,
      method: command.method,
      card: command.card,
    });

    if (!result.approved || !result.reference) {
      const failed = await this.contributionRepository.markFailed(
        contribution.id,
        result.declineReason ?? 'El pago fue rechazado',
      );
      return {
        approved: false,
        declineReason: result.declineReason ?? 'El pago fue rechazado',
        contribution: failed,
      };
    }

    const confirmed = await this.contributionRepository.confirmPayment(contribution.id, {
      paymentMethod: command.method,
      gatewayReference: result.reference,
    });

    return { approved: true, contribution: confirmed };
  }
}
