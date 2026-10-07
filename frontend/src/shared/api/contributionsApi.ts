import { apiClient } from './apiClient.ts';

/** Aportes del patrocinador: checkout, pago simulado y "mis aportes". */

export type ContributionType = 'donation' | 'reward' | 'presale';

export type ContributionStatus =
  | 'pending'
  | 'confirmed'
  | 'expired'
  | 'failed'
  | 'refunded'
  | 'cancelled';

export type PaymentMethod = 'card' | 'qr' | 'transfer';

export interface Contribution {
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
  rewardTitle: string | null;
  /** YYYY-MM-DD. */
  rewardEstimatedDeliveryOn: string | null;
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

export interface PaginatedContributions {
  items: Contribution[];
  total: number;
  page: number;
  limit: number;
}

export interface CampaignSupportSummary {
  campaignId: string;
  supportersCount: number;
  confirmedAmount: number;
  currency: string;
  /** Cupos adjudicados por recompensa (solo aportes confirmados). */
  claimedByReward: Record<string, number>;
}

export interface CreateContributionRequest {
  campaignId: string;
  amount: number;
  contributionType: ContributionType;
  rewardId?: string;
  supporterMessage?: string;
  isAnonymous?: boolean;
}

export interface PaymentCard {
  number: string;
  holder: string;
  expiry: string;
  cvv: string;
}

export interface PayContributionResult {
  approved: boolean;
  declineReason?: string;
  contribution: Contribution;
}

export const contributionsApi = {
  async create(payload: CreateContributionRequest): Promise<Contribution> {
    const { data } = await apiClient.post<Contribution>('/contributions', payload);
    return data;
  },

  async pay(
    id: string,
    method: PaymentMethod,
    card?: PaymentCard,
  ): Promise<PayContributionResult> {
    const { data } = await apiClient.post<PayContributionResult>(`/contributions/${id}/pay`, {
      method,
      card,
    });
    return data;
  },

  async cancel(id: string): Promise<Contribution> {
    const { data } = await apiClient.patch<Contribution>(`/contributions/${id}/cancel`);
    return data;
  },

  async listMine(params: {
    status?: ContributionStatus;
    page?: number;
    limit?: number;
  }): Promise<PaginatedContributions> {
    const { data } = await apiClient.get<PaginatedContributions>('/contributions/me', { params });
    return data;
  },

  async getById(id: string): Promise<Contribution> {
    const { data } = await apiClient.get<Contribution>(`/contributions/${id}`);
    return data;
  },

  async getCampaignSummary(campaignId: string): Promise<CampaignSupportSummary> {
    const { data } = await apiClient.get<CampaignSupportSummary>(
      `/contributions/campaign/${campaignId}/summary`,
    );
    return data;
  },
};
