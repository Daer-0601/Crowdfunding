import { jest } from '@jest/globals';
import { ConflictException } from '@nestjs/common';
import type {
  ContributionRepositoryPort,
  ContributionView,
  SponsorDisputeView,
} from '../ports/contribution.repository.port';
import { CreateSponsorDisputeUseCase } from './create-sponsor-dispute.use-case';

const sponsorId = '33333333-3333-4333-8333-333333333333';
const contributionId = '66666666-6666-4666-8666-666666666666';
const campaignId = '11111111-1111-4111-8111-111111111111';

const contribution = (): ContributionView => ({
  id: contributionId,
  campaignId,
  campaignTitle: 'Huertos',
  campaignCoverUrl: null,
  sponsorUserId: sponsorId,
  sponsorName: 'Ana',
  amount: 100,
  commissionAmount: 5,
  netAmount: 95,
  currency: 'BOB',
  contributionType: 'donation',
  rewardId: null,
  rewardTitle: null,
  rewardEstimatedDeliveryOn: null,
  supporterMessage: null,
  isAnonymous: false,
  status: 'confirmed',
  paymentMethod: 'qr',
  gatewayReference: 'SIMQ-1',
  chargeIntentKey: null,
  chargeDispatchedAt: null,
  paidAt: '2026-01-01T00:00:00.000Z',
  cancelledAt: null,
  failureReason: null,
  createdAt: '2026-01-01T00:00:00.000Z',
});

const dispute = (overrides: Partial<SponsorDisputeView> = {}): SponsorDisputeView => ({
  id: '77777777-7777-4777-8777-777777777777',
  code: 'DSP-1234-A',
  contributionId,
  disputeType: 'refund_request',
  description: 'Quiero la devolucion de mi aporte, por favor.',
  status: 'open',
  resolution: null,
  openedAt: '2026-01-02T00:00:00.000Z',
  resolvedAt: null,
  ...overrides,
});

describe('CreateSponsorDisputeUseCase concurrency', () => {
  it('rejects a duplicate open dispute signaled by the DB unique index', async () => {
    const repository = {
      findByIdForSponsor: jest.fn(async () => contribution()),
      findOpenDisputeForContribution: jest.fn(async () => null),
      createSponsorDispute: jest
        .fn()
        .mockRejectedValue(
          new ConflictException(
            'Ya tienes un caso abierto para este aporte. Espera la respuesta del equipo.',
          ),
        ),
    } as unknown as jest.Mocked<ContributionRepositoryPort>;

    const useCase = new CreateSponsorDisputeUseCase(repository);

    await expect(
      useCase.execute({
        contributionId,
        sponsorUserId: sponsorId,
        disputeType: 'refund_request',
        description: 'Quiero la devolucion de mi aporte, por favor.',
      }),
    ).rejects.toThrow(/caso abierto/i);

    expect(repository.createSponsorDispute).toHaveBeenCalledTimes(1);
  });

  it('only one of two concurrent creates wins when the second hits the unique index', async () => {
    let openExists = false;
    const repository = {
      findByIdForSponsor: jest.fn(async () => contribution()),
      findOpenDisputeForContribution: jest.fn(async () =>
        openExists ? dispute() : null,
      ),
      createSponsorDispute: jest.fn(async (data) => {
        if (openExists) {
          throw new ConflictException(
            'Ya tienes un caso abierto para este aporte. Espera la respuesta del equipo.',
          );
        }
        openExists = true;
        return dispute({ code: data.code });
      }),
    } as unknown as jest.Mocked<ContributionRepositoryPort>;

    const useCase = new CreateSponsorDisputeUseCase(repository);
    const command = {
      contributionId,
      sponsorUserId: sponsorId,
      disputeType: 'refund_request' as const,
      description: 'Quiero la devolucion de mi aporte, por favor.',
    };

    const results = await Promise.allSettled([
      useCase.execute(command),
      useCase.execute(command),
    ]);

    const fulfilled = results.filter((result) => result.status === 'fulfilled');
    const rejected = results.filter((result) => result.status === 'rejected');
    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect(repository.createSponsorDispute.mock.calls.length).toBeGreaterThanOrEqual(1);
  });
});
