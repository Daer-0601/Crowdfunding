export const CONTRIBUTION_REPOSITORY_PORT = Symbol('CONTRIBUTION_REPOSITORY_PORT');

export type ContributionType = 'donation' | 'reward' | 'presale';

export type ContributionStatus =
  | 'pending'
  | 'confirmed'
  | 'expired'
  | 'failed'
  | 'refunded'
  | 'cancelled';

/** Datos de la campana que el checkout necesita para validar el aporte. */
export interface CampaignCheckoutView {
  id: string;
  title: string;
  slug: string;
  coverImageUrl: string | null;
  ownerUserId: string;
  status: string;
  campaignType: string;
  fundingModel: string;
  currency: string;
  goalAmount: number;
  currentAmount: number;
  endDate: string | null;
}

export interface CreateContributionData {
  campaignId: string;
  sponsorUserId: string;
  amount: number;
  commissionRate: number;
  commissionAmount: number;
  netAmount: number;
  currency: string;
  contributionType: ContributionType;
  rewardId: string | null;
  supporterMessage: string | null;
  isAnonymous: boolean;
}

export interface ContributionView {
  id: string;
  campaignId: string;
  campaignTitle: string;
  campaignCoverUrl: string | null;
  sponsorUserId: string;
  sponsorName: string;
  amount: number;
  commissionAmount: number;
  netAmount: number;
  currency: string;
  contributionType: ContributionType;
  rewardId: string | null;
  supporterMessage: string | null;
  isAnonymous: boolean;
  status: ContributionStatus;
  paymentMethod: string | null;
  gatewayReference: string | null;
  paidAt: string | null;
  cancelledAt: string | null;
  failureReason: string | null;
  createdAt: string;
}

export interface ConfirmPaymentData {
  paymentMethod: string;
  gatewayReference: string;
}

/** Totales publicos de apoyo a una campana. */
export interface CampaignSupportSummary {
  campaignId: string;
  supportersCount: number;
  confirmedAmount: number;
  currency: string;
  /** Cupos ya tomados por recompensa: { rewardId: cantidad }. */
  claimedByReward: Record<string, number>;
}

export interface MyContributionFilters {
  status?: ContributionStatus;
  page?: number;
  limit?: number;
}

export interface PaginatedContributions {
  items: ContributionView[];
  total: number;
  page: number;
  limit: number;
}

export interface ContributionRepositoryPort {
  findCampaignForCheckout(campaignId: string): Promise<CampaignCheckoutView | null>;
  create(data: CreateContributionData): Promise<ContributionView>;
  findById(id: string): Promise<ContributionView | null>;
  findByIdForSponsor(id: string, sponsorUserId: string): Promise<ContributionView | null>;
  listBySponsor(
    sponsorUserId: string,
    filters: MyContributionFilters,
  ): Promise<PaginatedContributions>;
  /**
   * Confirma el pago y suma el monto a la campana en una sola transaccion,
   * para que el recaudado nunca quede desfasado respecto a los aportes.
   */
  confirmPayment(id: string, data: ConfirmPaymentData): Promise<ContributionView>;
  markFailed(id: string, reason: string): Promise<ContributionView>;
  cancel(id: string): Promise<ContributionView>;
  getCampaignSupportSummary(campaignId: string): Promise<CampaignSupportSummary>;
  countClaimedForReward(rewardId: string): Promise<number>;
}
