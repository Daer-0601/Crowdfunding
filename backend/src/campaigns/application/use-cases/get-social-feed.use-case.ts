import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../shared/persistence/prisma.service';
import type { SocialFeedPostDto } from '../dto/social-feed-response.dto';

@Injectable()
export class GetSocialFeedUseCase {
  constructor(private readonly prisma: PrismaService) {}

  public async execute(limit = 20): Promise<SocialFeedPostDto[]> {
    // 1. Fetch public updates from published campaigns
    const updates = await this.prisma.campaign_updates.findMany({
      where: {
        visibility: 'public',
        campaigns: {
          status: 'published',
        },
      },
      orderBy: { created_at: 'desc' },
      take: limit,
      include: {
        author: {
          select: {
            id: true,
            full_name: true,
            avatar_url: true,
          },
        },
        campaigns: {
          select: {
            id: true,
            title: true,
            slug: true,
            category: true,
            location: true,
            goal_amount: true,
            current_amount: true,
            currency: true,
            cover_image_url: true,
          },
        },
      },
    });

    const updatePosts: SocialFeedPostDto[] = updates.map((u) => {
      const goal = Number(u.campaigns.goal_amount) || 1;
      const current = Number(u.campaigns.current_amount) || 0;
      const percentage = Math.min(100, Math.round((current / goal) * 100));
      const estimatedBackers = Math.max(1, Math.round(current / 120)) || 12;

      return {
        id: `update-${u.id}`,
        type: 'update',
        campaignId: u.campaigns.id,
        campaignTitle: u.campaigns.title,
        campaignCategory: u.campaigns.category,
        campaignSlug: u.campaigns.slug,
        creator: {
          id: u.author.id,
          fullName: u.author.full_name,
          avatarUrl: u.author.avatar_url,
          location: u.campaigns.location,
          isVerified: true,
        },
        title: u.title,
        body: u.body,
        imageUrl: u.image_url || u.campaigns.cover_image_url,
        createdAt: u.created_at.toISOString(),
        metrics: {
          goalAmount: goal,
          currentAmount: current,
          currency: u.campaigns.currency,
          percentage,
          backersCount: estimatedBackers,
        },
        likesCount: 14 + Math.floor((u.title.length * 3) % 45),
        commentsCount: 2 + Math.floor((u.body.length * 2) % 15),
      };
    });

    // 2. Also fetch published campaigns to include as spotlight posts if updates are few
    const campaigns = await this.prisma.campaign.findMany({
      where: {
        status: 'published',
      },
      orderBy: { created_at: 'desc' },
      take: Math.max(5, limit - updatePosts.length),
      include: {
        users: {
          select: {
            id: true,
            full_name: true,
            avatar_url: true,
          },
        },
      },
    });

    const campaignPosts: SocialFeedPostDto[] = campaigns.map((c) => {
      const goal = Number(c.goal_amount) || 1;
      const current = Number(c.current_amount) || 0;
      const percentage = Math.min(100, Math.round((current / goal) * 100));
      const estimatedBackers = Math.max(1, Math.round(current / 150)) || 8;

      return {
        id: `campaign-${c.id}`,
        type: 'campaign_spotlight',
        campaignId: c.id,
        campaignTitle: c.title,
        campaignCategory: c.category,
        campaignSlug: c.slug,
        creator: {
          id: c.users.id,
          fullName: c.users.full_name,
          avatarUrl: c.users.avatar_url,
          location: c.location,
          isVerified: true,
        },
        title: c.title,
        body: c.short_summary || c.problem || 'Iniciativa verde comunitaria en desarrollo.',
        imageUrl: c.cover_image_url,
        createdAt: c.created_at.toISOString(),
        metrics: {
          goalAmount: goal,
          currentAmount: current,
          currency: c.currency,
          percentage,
          backersCount: estimatedBackers,
        },
        likesCount: 28 + Math.floor((c.title.length * 5) % 60),
        commentsCount: 5 + Math.floor((c.title.length * 2) % 20),
      };
    });

    // Merge and deduplicate by campaign if update is already present
    const combined = [...updatePosts];
    for (const cPost of campaignPosts) {
      if (!combined.some((p) => p.campaignId === cPost.campaignId)) {
        combined.push(cPost);
      }
    }

    // Sort by createdAt descending
    return combined.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  }
}
