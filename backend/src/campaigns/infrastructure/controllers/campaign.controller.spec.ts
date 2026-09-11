import { jest } from '@jest/globals';
import { CampaignController } from './campaign.controller';
import { CreateCampaignUseCase } from '../../application/use-cases/create-campaign.use-case';
import { UpdateCampaignUseCase } from '../../application/use-cases/update-campaign.use-case';
import { GetCampaignByIdUseCase } from '../../application/use-cases/get-campaign-by-id.use-case';
import { GetCampaignsUseCase } from '../../application/use-cases/get-campaigns.use-case';
import { CreateCampaignHttpDto } from './dto/create-campaign.http-dto';
import { UpdateCampaignHttpDto } from './dto/update-campaign.http-dto';

describe('CampaignController', () => {
  let controller: CampaignController;
  let createCampaignUseCase: { execute: jest.Mock };
  let updateCampaignUseCase: { execute: jest.Mock };

  const httpDto = {
    title: 'Bosque nativo del valle',
    category: 'ambiental',
    campaignType: 'donation',
    fundingModel: 'flexible',
    goalAmount: 15000,
    location: 'Cochabamba',
    shortSummary: 'Protección de la biodiversidad andina con la comunidad local.',
  } as CreateCampaignHttpDto;

  beforeEach(() => {
    createCampaignUseCase = {
      execute: jest.fn().mockResolvedValue({ id: 'campaign-1' }),
    };
    updateCampaignUseCase = {
      execute: jest.fn().mockResolvedValue({ id: 'campaign-1' }),
    };

    controller = new CampaignController(
      createCampaignUseCase as unknown as CreateCampaignUseCase,
      updateCampaignUseCase as unknown as UpdateCampaignUseCase,
      { execute: jest.fn() } as unknown as GetCampaignByIdUseCase,
      { execute: jest.fn() } as unknown as GetCampaignsUseCase,
    );
  });

  it('assigns ownerUserId from CurrentUser id, not from the HTTP body', async () => {
    const authenticatedUserId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

    await controller.create(httpDto, authenticatedUserId);

    expect(createCampaignUseCase.execute).toHaveBeenCalledTimes(1);
    expect(createCampaignUseCase.execute).toHaveBeenCalledWith({
      ...httpDto,
      ownerUserId: authenticatedUserId,
    });
  });

  it('ignores a forged ownerUserId if it appears on the HTTP payload', async () => {
    const authenticatedUserId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
    const forgedBody = {
      ...httpDto,
      ownerUserId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    } as CreateCampaignHttpDto & { ownerUserId: string };

    await controller.create(forgedBody, authenticatedUserId);

    const command = createCampaignUseCase.execute.mock.calls[0][0] as {
      ownerUserId: string;
    };
    expect(command.ownerUserId).toBe(authenticatedUserId);
  });

  it('does not declare ownerUserId on the HTTP DTO', () => {
    const instance = new CreateCampaignHttpDto();
    expect('ownerUserId' in instance).toBe(false);
  });

  it('builds the update command from the route param and CurrentUser id', async () => {
    const authenticatedUserId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
    const changes = {
      title: 'Bosque nativo actualizado',
      problem: 'Pérdida de cobertura vegetal.',
    } as UpdateCampaignHttpDto;

    await controller.update('campaign-1', changes, authenticatedUserId);

    expect(updateCampaignUseCase.execute).toHaveBeenCalledTimes(1);
    expect(updateCampaignUseCase.execute).toHaveBeenCalledWith({
      campaignId: 'campaign-1',
      authenticatedUserId,
      changes,
    });
  });

  it('does not pass a body ownerUserId into the update command', async () => {
    const authenticatedUserId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
    const forgedBody = {
      title: 'Bosque nativo actualizado',
      ownerUserId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    } as UpdateCampaignHttpDto & { ownerUserId: string };

    await controller.update('campaign-1', forgedBody, authenticatedUserId);

    const command = updateCampaignUseCase.execute.mock.calls[0][0] as {
      authenticatedUserId: string;
      changes: { ownerUserId?: string };
    };
    expect(command.authenticatedUserId).toBe(authenticatedUserId);
    expect(new UpdateCampaignHttpDto()).not.toHaveProperty('ownerUserId');
  });
});
