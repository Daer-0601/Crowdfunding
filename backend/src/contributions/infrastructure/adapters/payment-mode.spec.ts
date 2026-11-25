import { createConfiguredPaymentGateway, SimulatedPaymentGateway } from './simulated-payment.gateway';
describe('Payment deployment boundary', () => {
  const previousMode = process.env.PAYMENTS_MODE; const previousEnv = process.env.NODE_ENV;
  afterEach(() => {
    if (previousMode === undefined) delete process.env.PAYMENTS_MODE; else process.env.PAYMENTS_MODE = previousMode;
    if (previousEnv === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = previousEnv;
  });
  it('does not silently approve simulated money in production', () => {
    process.env.NODE_ENV = 'production'; delete process.env.PAYMENTS_MODE;
    expect(() => createConfiguredPaymentGateway()).toThrow();
  });
  it('allows an explicitly configured demonstration', () => {
    process.env.NODE_ENV = 'production'; process.env.PAYMENTS_MODE = 'demo';
    expect(createConfiguredPaymentGateway()).toBeInstanceOf(SimulatedPaymentGateway);
  });
  it('never falls back to simulation for an unimplemented live mode', () => {
    process.env.NODE_ENV = 'development'; process.env.PAYMENTS_MODE = 'live';
    expect(() => createConfiguredPaymentGateway()).toThrow();
  });
});
