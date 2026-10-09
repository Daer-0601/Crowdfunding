import { BadRequestException, ForbiddenException } from '@nestjs/common';
import type {
  CampaignCheckoutView,
  ContributionType,
  RewardForCheckout,
} from '../application/ports/contribution.repository.port';

/** Aporte minimo aceptado por la plataforma. */
export const MIN_CONTRIBUTION_AMOUNT = 10;

/** Tope por aporte: evita montos absurdos en el pago simulado. */
export const MAX_CONTRIBUTION_AMOUNT = 1_000_000;

export const MAX_SUPPORTER_MESSAGE_LENGTH = 500;

/** Estados de campana que admiten aportes. */
const CAMPAIGN_OPEN_STATUSES = new Set(['published']);

export class ContributionValidationRules {
  public static validateAmount(amount: number): void {
    if (!Number.isFinite(amount)) {
      throw new BadRequestException('El monto del aporte no es valido');
    }
    if (amount < MIN_CONTRIBUTION_AMOUNT) {
      throw new BadRequestException(`El aporte minimo es de ${MIN_CONTRIBUTION_AMOUNT} BOB`);
    }
    if (amount > MAX_CONTRIBUTION_AMOUNT) {
      throw new BadRequestException('El monto del aporte supera el maximo permitido');
    }
    if (Math.round(amount * 100) !== amount * 100) {
      throw new BadRequestException('El monto no puede tener mas de dos decimales');
    }
  }

  public static validateCampaignAcceptsContributions(campaign: CampaignCheckoutView): void {
    if (!CAMPAIGN_OPEN_STATUSES.has(campaign.status)) {
      throw new BadRequestException('La campana no esta recibiendo aportes en este momento');
    }
    if (campaign.endDate && new Date(campaign.endDate) < new Date()) {
      throw new BadRequestException('La campana ya cerro su periodo de recaudacion');
    }
  }

  public static validateSponsorIsNotOwner(
    campaign: CampaignCheckoutView,
    sponsorUserId: string,
  ): void {
    if (campaign.ownerUserId === sponsorUserId) {
      throw new ForbiddenException('No puedes aportar a tu propia campana');
    }
  }

  /**
   * El tipo de aporte tiene que ser coherente con la campana: una campana de
   * donacion no entrega recompensas ni preventas.
   */
  public static validateTypeMatchesCampaign(
    contributionType: ContributionType,
    campaign: CampaignCheckoutView,
    rewardId: string | null,
  ): void {
    if (contributionType !== 'donation' && campaign.campaignType === 'donation') {
      throw new BadRequestException('Esta campana solo acepta donaciones');
    }
    if (contributionType === 'reward' && campaign.campaignType !== 'reward') {
      throw new BadRequestException('Esta campana no ofrece recompensas');
    }
    if (contributionType === 'presale' && campaign.campaignType !== 'presale') {
      throw new BadRequestException('Esta campana no ofrece preventa');
    }
    if (contributionType === 'reward' && !rewardId) {
      throw new BadRequestException('Debes elegir una recompensa');
    }
    if (contributionType === 'donation' && rewardId) {
      throw new BadRequestException('Una donacion no puede llevar recompensa asociada');
    }
  }

  /**
   * Valida la recompensa elegida contra la campana, el monto y los cupos.
   *
   * Los cupos se bloquean contando aportes confirmados mas pendientes: si solo
   * se contaran los confirmados, dos personas podrian estar pagando el ultimo
   * cupo al mismo tiempo y ambas lo conseguirian.
   */
  public static validateReward(
    reward: RewardForCheckout,
    campaign: CampaignCheckoutView,
    amount: number,
    reservedSlots: number,
  ): void {
    if (reward.campaignId !== campaign.id) {
      throw new BadRequestException('La recompensa no pertenece a esta campana');
    }
    if (!reward.isActive) {
      throw new BadRequestException('La recompensa ya no esta disponible');
    }
    if (reward.currency !== campaign.currency) {
      throw new BadRequestException('La recompensa usa una moneda distinta a la de la campana');
    }
    if (amount < reward.minAmount) {
      throw new BadRequestException(
        `Esta recompensa requiere un aporte minimo de ${reward.minAmount} ${reward.currency}`,
      );
    }
    if (reward.quantityTotal !== null && reservedSlots >= reward.quantityTotal) {
      throw new BadRequestException('Esta recompensa ya no tiene cupos disponibles');
    }
  }

  public static validateSupporterMessage(message: string | null): void {
    if (message && message.trim().length > MAX_SUPPORTER_MESSAGE_LENGTH) {
      throw new BadRequestException(
        `El mensaje no puede superar los ${MAX_SUPPORTER_MESSAGE_LENGTH} caracteres`,
      );
    }
  }
}
