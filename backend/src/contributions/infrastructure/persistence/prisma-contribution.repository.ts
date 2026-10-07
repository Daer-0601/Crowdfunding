import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { contribution_status } from '@prisma/client';
import { PrismaService } from '../../../shared/persistence/prisma.service';
import { toPersistenceUnavailable } from '../../../shared/persistence/prisma-errors';
import type {
  CampaignCheckoutView,
  CampaignSupportSummary,
  ConfirmPaymentData,
  ContributionRepositoryPort,
  ContributionStatus,
  ContributionType,
  ContributionView,
  CreateContributionData,
  MyContributionFilters,
  PaginatedContributions,
  RewardCheckoutView,
  RewardGuard,
} from '../../application/ports/contribution.repository.port';

type ContributionRecord = Prisma.contributionsGetPayload<{
  include: {
    campaigns: { select: { id: true; title: true; cover_image_url: true } };
    users: { select: { full_name: true } };
    reward: { select: { title: true; estimated_delivery_on: true } };
  };
}>;

const WITH_RELATIONS = {
  campaigns: { select: { id: true, title: true, cover_image_url: true } },
  users: { select: { full_name: true } },
  reward: { select: { title: true, estimated_delivery_on: true } },
} as const;

interface RewardRow {
  id: string;
  campaign_id: string;
  title: string;
  min_amount: Prisma.Decimal | number | string;
  currency: string;
  quantity_total: number | null;
  quantity_claimed: number;
  is_active: boolean;
}

function toNumber(value: Prisma.Decimal | number | string | null | undefined): number {
  if (value === null || value === undefined) return 0;
  if (typeof value === 'number') return value;
  return Number(value.toString());
}

function toRewardView(row: RewardRow): RewardCheckoutView {
  return {
    id: row.id,
    campaignId: row.campaign_id,
    title: row.title,
    minimumContribution: toNumber(row.min_amount),
    currency: row.currency,
    quantityTotal: row.quantity_total,
    quantityClaimed: row.quantity_claimed,
    isActive: row.is_active,
  };
}

@Injectable()
export class PrismaContributionRepository implements ContributionRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  public async findCampaignForCheckout(campaignId: string): Promise<CampaignCheckoutView | null> {
    const campaign = await this.prisma.campaign.findUnique({ where: { id: campaignId } });
    if (!campaign) {
      return null;
    }

    return {
      id: campaign.id,
      title: campaign.title,
      slug: campaign.slug,
      coverImageUrl: campaign.cover_image_url,
      ownerUserId: campaign.owner_user_id,
      status: campaign.status,
      campaignType: campaign.campaign_type,
      fundingModel: campaign.funding_model,
      currency: campaign.currency,
      goalAmount: toNumber(campaign.goal_amount),
      currentAmount: toNumber(campaign.current_amount),
      endDate: campaign.end_date ? campaign.end_date.toISOString() : null,
    };
  }

  public async findRewardForCheckout(rewardId: string): Promise<RewardCheckoutView | null> {
    return this.run(async () => {
      const reward = await this.prisma.campaign_rewards.findUnique({
        where: { id: rewardId },
        select: {
          id: true,
          campaign_id: true,
          title: true,
          min_amount: true,
          currency: true,
          quantity_total: true,
          quantity_claimed: true,
          is_active: true,
        },
      });
      return reward ? toRewardView(reward) : null;
    });
  }

  public async create(
    data: CreateContributionData,
    rewardGuard?: RewardGuard,
  ): Promise<ContributionView> {
    const insert = (client: Prisma.TransactionClient | PrismaService) =>
      client.contributions.create({
        data: {
          campaign_id: data.campaignId,
          sponsor_user_id: data.sponsorUserId,
          amount: data.amount,
          commission_rate: data.commissionRate,
          commission_amount: data.commissionAmount,
          net_amount: data.netAmount,
          currency: data.currency,
          contribution_type: data.contributionType,
          reward_id: data.rewardId,
          supporter_message: data.supporterMessage,
          is_anonymous: data.isAnonymous,
          status: 'pending',
        },
        include: WITH_RELATIONS,
      });

    return this.run(async () => {
      if (!rewardGuard || !data.rewardId) {
        return this.toView(await insert(this.prisma));
      }
      const rewardId = data.rewardId;
      return this.prisma.$transaction(async (tx) => {
        // FOR SHARE: una edicion o borrado de la recompensa (FOR UPDATE) espera
        // a que este aporte termine, y luego lo encuentra y queda bloqueado.
        const rows = await tx.$queryRaw<RewardRow[]>`
          SELECT id, campaign_id, title, min_amount, currency, quantity_total, quantity_claimed, is_active
          FROM campaign_rewards WHERE id = ${rewardId}::uuid FOR SHARE`;
        rewardGuard(rows[0] ? toRewardView(rows[0]) : null);
        return this.toView(await insert(tx));
      });
    });
  }

  public async findById(id: string): Promise<ContributionView | null> {
    return this.run(async () => {
      const record = await this.prisma.contributions.findUnique({
        where: { id },
        include: WITH_RELATIONS,
      });
      return record ? this.toView(record) : null;
    });
  }

  public async findByIdForSponsor(
    id: string,
    sponsorUserId: string,
  ): Promise<ContributionView | null> {
    return this.run(async () => {
      const record = await this.prisma.contributions.findFirst({
        where: { id, sponsor_user_id: sponsorUserId },
        include: WITH_RELATIONS,
      });
      return record ? this.toView(record) : null;
    });
  }

  public async listBySponsor(
    sponsorUserId: string,
    filters: MyContributionFilters,
  ): Promise<PaginatedContributions> {
    const page = Math.max(1, filters.page ?? 1);
    const limit = Math.min(50, Math.max(1, filters.limit ?? 10));

    const where: Prisma.contributionsWhereInput = { sponsor_user_id: sponsorUserId };
    if (filters.status) {
      where.status = filters.status as contribution_status;
    }

    return this.run(async () => {
      const [records, total] = await Promise.all([
        this.prisma.contributions.findMany({
          where,
          include: WITH_RELATIONS,
          orderBy: { created_at: 'desc' },
          skip: (page - 1) * limit,
          take: limit,
        }),
        this.prisma.contributions.count({ where }),
      ]);

      return { items: records.map((record) => this.toView(record)), total, page, limit };
    });
  }

  /**
   * Una sola transaccion. El UPDATE condicional sobre el aporte deja ganar a
   * una sola confirmacion: una segunda solicitud espera el bloqueo de la fila,
   * la encuentra confirmada y no suma nada. El UPDATE condicional sobre la
   * recompensa hace lo mismo con el ultimo cupo. Si no hay cupo, se revierte
   * todo y el aporte queda pendiente, sin sumar a la recaudacion.
   */
  public async confirmPayment(id: string, data: ConfirmPaymentData): Promise<ContributionView> {
    return this.run(() =>
      this.prisma.$transaction(async (tx) => {
        const now = new Date();
        const claimed = await tx.contributions.updateMany({
          where: { id, status: 'pending' },
          data: {
            status: 'confirmed',
            payment_method: data.paymentMethod,
            gateway_reference: data.gatewayReference,
            paid_at: now,
            updated_at: now,
          },
        });
        if (claimed.count === 0) {
          const exists = await tx.contributions.findUnique({ where: { id }, select: { id: true } });
          if (!exists) {
            throw new NotFoundException('Aporte no encontrado');
          }
          throw new ConflictException('Este aporte ya fue procesado');
        }

        const record = await tx.contributions.findUniqueOrThrow({
          where: { id },
          include: WITH_RELATIONS,
        });

        if (record.reward_id) {
          const adjudicated = await tx.$executeRaw`
            UPDATE campaign_rewards
            SET quantity_claimed = quantity_claimed + 1, updated_at = now()
            WHERE id = ${record.reward_id}::uuid
              AND campaign_id = ${record.campaign_id}::uuid
              AND is_active
              AND (quantity_total IS NULL OR quantity_claimed < quantity_total)`;
          if (adjudicated === 0) {
            throw new ConflictException(
              'La recompensa se agoto o dejo de estar disponible antes de confirmar el pago. El aporte no se confirmo ni se sumo a la recaudacion.',
            );
          }
        }

        await tx.campaign.update({
          where: { id: record.campaign_id },
          data: {
            current_amount: { increment: record.amount },
            updated_at: now,
          },
        });

        return this.toView(record);
      }),
    );
  }

  public async markFailed(id: string, reason: string): Promise<ContributionView> {
    return this.run(async () => {
      await this.prisma.contributions.updateMany({
        where: { id, status: 'pending' },
        data: { status: 'failed', failure_reason: reason, updated_at: new Date() },
      });
      const record = await this.prisma.contributions.findUnique({
        where: { id },
        include: WITH_RELATIONS,
      });
      if (!record) {
        throw new NotFoundException('Aporte no encontrado');
      }
      return this.toView(record);
    });
  }

  public async cancel(id: string): Promise<ContributionView> {
    return this.run(async () => {
      const now = new Date();
      const cancelled = await this.prisma.contributions.updateMany({
        where: { id, status: 'pending' },
        data: { status: 'cancelled', cancelled_at: now, updated_at: now },
      });
      const record = await this.prisma.contributions.findUnique({
        where: { id },
        include: WITH_RELATIONS,
      });
      if (!record) {
        throw new NotFoundException('Aporte no encontrado');
      }
      if (cancelled.count === 0) {
        throw new BadRequestException('Solo se puede cancelar un aporte pendiente de pago');
      }
      return this.toView(record);
    });
  }

  public async getCampaignSupportSummary(campaignId: string): Promise<CampaignSupportSummary> {
    return this.run(async () => {
      const [confirmed, supporters, rewards, campaign] = await Promise.all([
        this.prisma.contributions.aggregate({
          where: { campaign_id: campaignId, status: 'confirmed' },
          _sum: { amount: true },
        }),
        this.prisma.contributions.findMany({
          where: { campaign_id: campaignId, status: 'confirmed' },
          distinct: ['sponsor_user_id'],
          select: { sponsor_user_id: true },
        }),
        this.prisma.campaign_rewards.findMany({
          where: { campaign_id: campaignId },
          select: { id: true, quantity_claimed: true },
        }),
        this.prisma.campaign.findUnique({
          where: { id: campaignId },
          select: { currency: true },
        }),
      ]);

      const claimedByReward: Record<string, number> = {};
      for (const reward of rewards) {
        claimedByReward[reward.id] = reward.quantity_claimed;
      }

      return {
        campaignId,
        supportersCount: supporters.length,
        confirmedAmount: toNumber(confirmed._sum.amount),
        currency: campaign?.currency ?? 'BOB',
        claimedByReward,
      };
    });
  }

  private async run<T>(operation: () => Promise<T>): Promise<T> {
    try {
      return await operation();
    } catch (error) {
      throw toPersistenceUnavailable(error);
    }
  }

  private toView(record: ContributionRecord): ContributionView {
    return {
      id: record.id,
      campaignId: record.campaigns.id,
      campaignTitle: record.campaigns.title,
      campaignCoverUrl: record.campaigns.cover_image_url,
      sponsorUserId: record.sponsor_user_id,
      sponsorName: record.users.full_name,
      amount: toNumber(record.amount),
      commissionAmount: toNumber(record.commission_amount),
      netAmount: toNumber(record.net_amount),
      currency: record.currency,
      contributionType: record.contribution_type as ContributionType,
      rewardId: record.reward_id,
      rewardTitle: record.reward?.title ?? null,
      rewardEstimatedDeliveryOn: record.reward
        ? record.reward.estimated_delivery_on.toISOString().slice(0, 10)
        : null,
      supporterMessage: record.supporter_message,
      isAnonymous: record.is_anonymous,
      status: record.status as ContributionStatus,
      paymentMethod: record.payment_method,
      gatewayReference: record.gateway_reference,
      paidAt: record.paid_at ? record.paid_at.toISOString() : null,
      cancelledAt: record.cancelled_at ? record.cancelled_at.toISOString() : null,
      failureReason: record.failure_reason,
      createdAt: record.created_at.toISOString(),
    };
  }
}
