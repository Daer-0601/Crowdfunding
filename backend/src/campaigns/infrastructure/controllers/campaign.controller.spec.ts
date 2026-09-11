import { jest } from '@jest/globals';
import { CampaignController } from './campaign.controller';
import { CreateCampaignUseCase } from '../../application/use-cases/create-campaign.use-case';
import { GetCampaignByIdUseCase } from '../../application/use-cases/get-campaign-by-id.use-case';
import { GetCampaignsUseCase } from '../../application/use-cases/get-campaigns.use-case';
import { CreateCampaignHttpDto } from './dto/create-campaign.http-dto';

describe('CampaignController', () => {
  let controller: CampaignController;
  let createCampaignUseCase: { execute: jest.Mock };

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

    controller = new CampaignController(
      createCampaignUseCase as unknown as CreateCampaignUseCase,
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
});
