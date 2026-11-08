import { jest } from '@jest/globals';
import { BadRequestException } from '@nestjs/common';
import { GetCampaignsUseCase } from './get-campaigns.use-case';
import type { CampaignRepositoryPort } from '../ports/campaign.repository.port';
import { Campaign } from '../../domain/entities/campaign.entity';

describe('GetCampaignsUseCase', () => {
  const published = Campaign.create({
    title: 'Campaña publicada visible',
    category: 'social',
    campaignType: 'donation',
    fundingModel: 'flexible',
    goalAmount: 2000,
    ownerUserId: '11111111-1111-4111-8111-111111111111',
    location: 'La Paz',
    shortSummary: 'Resumen suficientemente largo para validar.',
  });
  published.submitForReview();
  published.approve();
  published.publish();

  function repository(): jest.Mocked<CampaignRepositoryPort> {
    return {
      save: jest.fn(),
      findById: jest.fn(),
      findAccessById: jest.fn(),
      findAll: jest.fn(),
      findPage: jest.fn(async ({ page, limit }) => ({
        items: [published],
        total: 1,
        page,
        limit,
      })),
      findByOwnerUserId: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    };
  }

  it('returns a paginated page with safe defaults', async () => {
    const mockRepository = repository();
    const useCase = new GetCampaignsUseCase(mockRepository);
    const result = await useCase.execute({ status: 'published' });

    expect(mockRepository.findPage).toHaveBeenCalledWith({
      category: undefined,
      status: 'published',
      ownerUserId: undefined,
      page: 1,
      limit: 24,
    });
    expect(result.items).toHaveLength(1);
    expect(result.total).toBe(1);
    expect(result.page).toBe(1);
    expect(result.limit).toBe(24);
    expect(result.items[0].status).toBe('published');
  });

  it('rejects an invalid limit above the maximum', async () => {
    const useCase = new GetCampaignsUseCase(repository());
    await expect(useCase.execute({ limit: 100 })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('honors explicit page and limit within bounds', async () => {
    const mockRepository = repository();
    const useCase = new GetCampaignsUseCase(mockRepository);
    await useCase.execute({ status: 'published', page: 2, limit: 10 });
    expect(mockRepository.findPage).toHaveBeenCalledWith(
      expect.objectContaining({ page: 2, limit: 10 }),
    );
  });
});
