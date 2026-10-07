import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { contribution_status } from '@prisma/client';
import { PrismaService } from '../../../shared/persistence/prisma.service';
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
} from '../../application/ports/contribution.repository.port';

type ContributionRecord = Prisma.contributionsGetPayload<{
  include: {
    campaigns: { select: { id: true; title: true; cover_image_url: true } };
    users: { select: { full_name: true } };
  };
}>;

const WITH_RELATIONS = {
  campaigns: { select: { id: true, title: true, cover_image_url: true } },
  users: { select: { full_name: true } },
} as const;

function toNumber(value: Prisma.Decimal | number | null | undefined): number {
  if (value === null || value === undefined) return 0;
  return typeof value === 'number' ? value : value.toNumber();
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

  public async create(data: CreateContributionData): Promise<ContributionView> {
    const record = await this.prisma.contributions.create({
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

    return this.toView(record);
  }

  public async findById(id: string): Promise<ContributionView | null> {
    const record = await this.prisma.contributions.findUnique({
      where: { id },
      include: WITH_RELATIONS,
    });
    return record ? this.toView(record) : null;
  }

  public async findByIdForSponsor(
    id: string,
    sponsorUserId: string,
  ): Promise<ContributionView | null> {
    const record = await this.prisma.contributions.findFirst({
      where: { id, sponsor_user_id: sponsorUserId },
      include: WITH_RELATIONS,
    });
    return record ? this.toView(record) : null;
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
  }

  /**
   * Confirma el aporte y suma el neto recaudado a la campana dentro de una
   * transaccion: si falla cualquiera de los dos, no se aplica ninguno.
   */
  public async confirmPayment(id: string, data: ConfirmPaymentData): Promise<ContributionView> {
    const existing = await this.prisma.contributions.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Aporte no encontrado');
    }
    if (existing.status !== 'pending') {
      throw new BadRequestException('Este aporte ya fue procesado');
    }

    const [record] = await this.prisma.$transaction([
      this.prisma.contributions.update({
        where: { id },
        data: {
          status: 'confirmed',
          payment_method: data.paymentMethod,
          gateway_reference: data.gatewayReference,
          paid_at: new Date(),
          updated_at: new Date(),
        },
        include: WITH_RELATIONS,
      }),
      this.prisma.campaign.update({
        where: { id: existing.campaign_id },
        data: {
          current_amount: { increment: existing.amount },
          updated_at: new Date(),
        },
      }),
    ]);

    return this.toView(record);
  }

  public async markFailed(id: string, reason: string): Promise<ContributionView> {
    const record = await this.prisma.contributions.update({
      where: { id },
      data: { status: 'failed', failure_reason: reason, updated_at: new Date() },
      include: WITH_RELATIONS,
    });
    return this.toView(record);
  }

  public async cancel(id: string): Promise<ContributionView> {
    const existing = await this.prisma.contributions.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Aporte no encontrado');
    }
    if (existing.status !== 'pending') {
      throw new BadRequestException('Solo se puede cancelar un aporte pendiente de pago');
    }

    const record = await this.prisma.contributions.update({
      where: { id },
      data: { status: 'cancelled', cancelled_at: new Date(), updated_at: new Date() },
      include: WITH_RELATIONS,
    });
    return this.toView(record);
  }

  public async getCampaignSupportSummary(campaignId: string): Promise<CampaignSupportSummary> {
    const [confirmed, supporters, byReward, campaign] = await Promise.all([
      this.prisma.contributions.aggregate({
        where: { campaign_id: campaignId, status: 'confirmed' },
        _sum: { amount: true },
      }),
      this.prisma.contributions.findMany({
        where: { campaign_id: campaignId, status: 'confirmed' },
        distinct: ['sponsor_user_id'],
        select: { sponsor_user_id: true },
      }),
      // Los cupos tomados se cuentan desde los aportes: un pendiente ya reserva
      // el cupo mientras el patrocinador termina de pagar.
      this.prisma.contributions.groupBy({
        by: ['reward_id'],
        where: {
          campaign_id: campaignId,
          reward_id: { not: null },
          status: { in: ['pending', 'confirmed'] },
        },
        _count: { _all: true },
      }),
      this.prisma.campaign.findUnique({
        where: { id: campaignId },
        select: { currency: true },
      }),
    ]);

    const claimedByReward: Record<string, number> = {};
    for (const row of byReward) {
      if (row.reward_id) {
        claimedByReward[row.reward_id] = row._count._all;
      }
    }

    return {
      campaignId,
      supportersCount: supporters.length,
      confirmedAmount: toNumber(confirmed._sum.amount),
      currency: campaign?.currency ?? 'BOB',
      claimedByReward,
    };
  }

  public async countClaimedForReward(rewardId: string): Promise<number> {
    return this.prisma.contributions.count({
      where: { reward_id: rewardId, status: { in: ['pending', 'confirmed'] } },
    });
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
