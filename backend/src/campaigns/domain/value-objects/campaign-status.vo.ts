export type CampaignStatusType = 'DRAFT' | 'ACTIVE' | 'FUNDED' | 'EXPIRED' | 'CANCELLED';

export class CampaignStatus {
  public static readonly DRAFT = new CampaignStatus('DRAFT');
  public static readonly ACTIVE = new CampaignStatus('ACTIVE');
  public static readonly FUNDED = new CampaignStatus('FUNDED');
  public static readonly EXPIRED = new CampaignStatus('EXPIRED');
  public static readonly CANCELLED = new CampaignStatus('CANCELLED');

  private constructor(private readonly value: CampaignStatusType) {}

  public getValue(): CampaignStatusType {
    return this.value;
  }

  public static fromString(value: string): CampaignStatus {
    const upper = value.toUpperCase();
    switch (upper) {
      case 'DRAFT':
        return CampaignStatus.DRAFT;
      case 'ACTIVE':
        return CampaignStatus.ACTIVE;
      case 'FUNDED':
        return CampaignStatus.FUNDED;
      case 'EXPIRED':
        return CampaignStatus.EXPIRED;
      case 'CANCELLED':
        return CampaignStatus.CANCELLED;
      default:
        throw new Error(`Invalid campaign status: ${value}`);
    }
  }

  public equals(other: CampaignStatus): boolean {
    return this.value === other.value;
  }

  public isDraft(): boolean {
    return this.value === 'DRAFT';
  }

  public isActive(): boolean {
    return this.value === 'ACTIVE';
  }

  public isFunded(): boolean {
    return this.value === 'FUNDED';
  }

  public isExpired(): boolean {
    return this.value === 'EXPIRED';
  }

  public isCancelled(): boolean {
    return this.value === 'CANCELLED';
  }
}
