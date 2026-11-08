import { SimulatedPaymentGateway } from './simulated-payment.gateway';

describe('SimulatedPaymentGateway idempotency', () => {
  let gateway: SimulatedPaymentGateway;

  beforeEach(() => {
    gateway = new SimulatedPaymentGateway();
  });

  it('reuses the same charge for the same contributionId', async () => {
    const first = await gateway.charge({
      contributionId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      amount: 10,
      currency: 'BOB',
      method: 'qr',
    });
    const second = await gateway.charge({
      contributionId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      amount: 10,
      currency: 'BOB',
      method: 'qr',
    });

    expect(first.approved).toBe(true);
    expect(second).toEqual(first);
    expect(gateway.getChargeInvocationKeys()).toEqual([
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    ]);
  });

  it('allows independent charges for different contributions', async () => {
    await gateway.charge({
      contributionId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      amount: 10,
      currency: 'BOB',
      method: 'qr',
    });
    await gateway.charge({
      contributionId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      amount: 20,
      currency: 'BOB',
      method: 'qr',
    });

    expect(gateway.getChargeInvocationKeys()).toHaveLength(2);
  });

  it('does not double-refund the same charge reference', async () => {
    const charge = await gateway.charge({
      contributionId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      amount: 10,
      currency: 'BOB',
      method: 'qr',
    });
    const first = await gateway.refund({
      contributionId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      reference: charge.reference!,
      amount: 10,
      currency: 'BOB',
      reason: 'test',
    });
    const second = await gateway.refund({
      contributionId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      reference: charge.reference!,
      amount: 10,
      currency: 'BOB',
      reason: 'test',
    });

    expect(first.refunded).toBe(true);
    expect(second).toEqual(first);
  });

  it('can fail a refund without marking it refunded, then succeed on retry', async () => {
    gateway.failNextRefunds = 1;
    const charge = await gateway.charge({
      contributionId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      amount: 10,
      currency: 'BOB',
      method: 'qr',
    });

    const failed = await gateway.refund({
      contributionId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      reference: charge.reference!,
      amount: 10,
      currency: 'BOB',
      reason: 'test',
    });
    const retried = await gateway.refund({
      contributionId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      reference: charge.reference!,
      amount: 10,
      currency: 'BOB',
      reason: 'test',
    });

    expect(failed.refunded).toBe(false);
    expect(retried.refunded).toBe(true);
  });
});
