import { CreateCampaignUseCase } from './create-campaign.use-case';
import type { CampaignRepositoryPort } from '../ports/campaign.repository.port';
import { Campaign } from '../../domain/entities/campaign.entity';

describe('CreateCampaignUseCase', () => {
  let useCase: CreateCampaignUseCase;
  let mockRepository: jest.Mocked<CampaignRepositoryPort>;

  beforeEach(() => {
    mockRepository = {
      save: jest.fn().mockImplementation(async (c: Campaign) => c),
      findById: jest.fn(),
      findAll: jest.fn(),
      findByCreatorId: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    };

    useCase = new CreateCampaignUseCase(mockRepository);
  });

  it('should successfully execute creation and return CampaignResponseDto', async () => {
    const futureDate = new Date(Date.now() + 1000 * 60 * 60 * 24 * 15);

    const result = await useCase.execute({
      title: 'Conservación Marinas y Arrecifes',
      description: 'Protección de la biodiversidad marina en el Mediterráneo.',
      category: 'conservacion',
      targetAmount: 15000,
      creatorId: 'c0000000-0000-0000-0000-000000000001',
      deadline: futureDate,
      location: 'Cabo de Gata',
    });

    expect(result.id).toBeDefined();
    expect(result.title).toBe('Conservación Marinas y Arrecifes');
    expect(result.status).toBe('pending_review');
    expect(result.targetAmount).toBe(15000);
    expect(result.currentAmount).toBe(0);
    expect(mockRepository.save).toHaveBeenCalledTimes(1);
  });
});
