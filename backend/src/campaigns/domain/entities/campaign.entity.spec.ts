import { Campaign } from './campaign.entity';

describe('Campaign Domain Entity', () => {
  const validFutureDate = new Date(Date.now() + 1000 * 60 * 60 * 24 * 30); // 30 days in future

  it('should create a valid campaign in pending_review status', () => {
    const campaign = Campaign.create({
      title: 'Reforestación Bosque Nativo Sierra Verde',
      description: 'Plantación comunitaria de 5,000 especies autóctonas.',
      category: 'reforestacion',
      targetAmount: 25000,
      creatorId: 'c0000000-0000-0000-0000-000000000001',
      deadline: validFutureDate,
      location: 'Guadarrama, España',
    });

    expect(campaign.getId()).toBeDefined();
    expect(campaign.getTitle()).toBe('Reforestación Bosque Nativo Sierra Verde');
    expect(campaign.getStatus().isPendingReview()).toBe(true);
    expect(campaign.getCurrentAmount()).toBe(0);
    expect(campaign.getProgressPercentage()).toBe(0);
  });

  it('should throw error when targetAmount is below minimum', () => {
    expect(() => {
      Campaign.create({
        title: 'Campaña Inválida',
        description: 'Descripción suficientemente larga para pasar la regla.',
        category: 'reforestacion',
        targetAmount: 5,
        creatorId: 'c0000000-0000-0000-0000-000000000001',
        deadline: validFutureDate,
      });
    }).toThrow('La meta de recaudación debe ser de al menos €10.');
  });

  it('should accept funds when published and mark as completed when target is reached', () => {
    const campaign = Campaign.create({
      title: 'Micro-Red Solar Rural',
      description: 'Instalación de paneles solares fotovoltaicos.',
      category: 'energia-renovable',
      targetAmount: 1000,
      creatorId: 'c0000000-0000-0000-0000-000000000001',
      deadline: validFutureDate,
    });

    campaign.publish();
    expect(campaign.getStatus().isPublished()).toBe(true);

    campaign.addFunds(500);
    expect(campaign.getCurrentAmount()).toBe(500);
    expect(campaign.getProgressPercentage()).toBe(50);

    campaign.addFunds(500);
    expect(campaign.getCurrentAmount()).toBe(1000);
    expect(campaign.getProgressPercentage()).toBe(100);
    expect(campaign.getStatus().isCompleted()).toBe(true);
  });
});
