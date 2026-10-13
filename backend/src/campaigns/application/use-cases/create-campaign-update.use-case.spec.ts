import { jest } from '@jest/globals';
import { CreateCampaignUpdateUseCase } from './create-campaign-update.use-case';
import { Campaign } from '../../domain/entities/campaign.entity';
import type { CampaignRepositoryPort } from '../ports/campaign.repository.port';
import type { CampaignUpdateRepositoryPort } from '../ports/campaign-update.repository.port';

describe('CreateCampaignUpdateUseCase', () => {
  let campaignRepository: jest.Mocked<CampaignRepositoryPort>;
  let campaignUpdateRepository: jest.Mocked<CampaignUpdateRepositoryPort>;
  let useCase: CreateCampaignUpdateUseCase;

  const mockCampaign = Campaign.create({
    id: '11111111-1111-4111-8111-111111111111',
    ownerUserId: 'user-creator-1',
    title: 'Reforestación del Tunari',
    shortSummary: 'Proyecto de reforestación comunitaria con especies nativas.',
    category: 'ambiental',
    campaignType: 'donation',
    fundingModel: 'flexible',
    goalAmount: 50000,
    location: 'Cochabamba',
  });

  beforeEach(() => {
    campaignRepository = {
      findById: jest.fn(),
      save: jest.fn(),
      findAll: jest.fn(),
      findByOwnerUserId: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    };

    campaignUpdateRepository = {
      save: jest.fn(),
      findById: jest.fn(),
      findByCampaignId: jest.fn(),
      delete: jest.fn(),
      isUserCampaignSupporter: jest.fn(),
    };

    useCase = new CreateCampaignUpdateUseCase(campaignRepository, campaignUpdateRepository);
  });

  it('should create and save an update when user is campaign owner', async () => {
    campaignRepository.findById.mockResolvedValue(mockCampaign);
    campaignUpdateRepository.save.mockImplementation(async (update) => update);

    const result = await useCase.execute({
      campaignId: mockCampaign.getId(),
      authorUserId: 'user-creator-1',
      title: 'Primer hito alcanzado',
      body: 'Hemos plantado los primeros 500 plantines en la zona norte.',
      imageUrl: 'https://example.com/foto.jpg',
      visibility: 'public',
    });

    expect(result.title).toBe('Primer hito alcanzado');
    expect(result.visibility).toBe('public');
    expect(campaignUpdateRepository.save).toHaveBeenCalled();
  });

  it('should throw ForbiddenException if user is not campaign owner', async () => {
    campaignRepository.findById.mockResolvedValue(mockCampaign);

    await expect(
      useCase.execute({
        campaignId: mockCampaign.getId(),
        authorUserId: 'other-user',
        title: 'Intento no autorizado',
        body: 'Contenido de prueba.',
      }),
    ).rejects.toThrow('Solo el creador de la campaña puede publicar actualizaciones.');
  });

  it('should allow admin to post updates even if not owner', async () => {
    campaignRepository.findById.mockResolvedValue(mockCampaign);
    campaignUpdateRepository.save.mockImplementation(async (update) => update);

    const result = await useCase.execute({
      campaignId: mockCampaign.getId(),
      authorUserId: 'admin-user',
      authorRole: 'admin',
      title: 'Aviso del Administrador',
      body: 'Esta campaña ha sido revisada y certificada por el equipo de Brotar.',
    });

    expect(result.title).toBe('Aviso del Administrador');
    expect(campaignUpdateRepository.save).toHaveBeenCalled();
  });
});
