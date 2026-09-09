import { Campaign } from './campaign.entity';
import { CampaignStatus } from '../value-objects/campaign-status.vo';

describe('Campaign Domain Entity', () => {
  const validFutureDate = new Date(Date.now() + 1000 * 60 * 60 * 24 * 30); // 30 days in future

  it('should create a valid active campaign', () => {
    const campaign = Campaign.create({
      title: 'Reforestación Bosque Nativo Sierra Verde',
      description: 'Plantación comunitaria de 5,000 especies autóctonas.',
      category: 'reforestacion',
      targetAmount: 25000,
      creatorId: 'creator-uuid-123',
      deadline: validFutureDate,
      location: 'Guadarrama, España',
    });

    expect(campaign.getId()).toBeDefined();
    expect(campaign.getTitle()).toBe('Reforestación Bosque Nativo Sierra Verde');
    expect(campaign.getStatus().isActive()).toBe(true);
    expect(campaign.getCurrentAmount()).toBe(0);
    expect(campaign.getProgressPercentage()).toBe(0);
  });

  it('should throw error when targetAmount is below minimum', () => {
    expect(() => {
      Campaign.create({
        title: 'Campaña Inválida',
        description: 'Descripción suficientemente larga para pasar la regla.',
        category: 'reforestacion',
        targetAmount: 5, // Below €10
        creatorId: 'creator-uuid-123',
        deadline: validFutureDate,
      });
    }).toThrow('La meta de recaudación debe ser de al menos €10.');
  });

  it('should throw error when category is invalid', () => {
    expect(() => {
      Campaign.create({
        title: 'Campaña Inválida',
        description: 'Descripción suficientemente larga para pasar la regla.',
        category: 'categoria-desconocida',
        targetAmount: 1000,
        creatorId: 'creator-uuid-123',
        deadline: validFutureDate,
      });
    }).toThrow('Categoría ecológica inválida');
  });

  it('should accept funds and mark as funded when target is reached', () => {
    const campaign = Campaign.create({
      title: 'Micro-Red Solar Rural',
      description: 'Instalación de paneles solares fotovoltaicos.',
      category: 'energia-renovable',
      targetAmount: 1000,
      creatorId: 'creator-uuid-123',
      deadline: validFutureDate,
    });

    campaign.addFunds(500);
    expect(campaign.getCurrentAmount()).toBe(500);
    expect(campaign.getProgressPercentage()).toBe(50);
    expect(campaign.getStatus().isActive()).toBe(true);

    campaign.addFunds(500);
    expect(campaign.getCurrentAmount()).toBe(1000);
    expect(campaign.getProgressPercentage()).toBe(100);
    expect(campaign.getStatus().isFunded()).toBe(true);
  });
});
