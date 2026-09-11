import { CampaignStatus } from '../value-objects/campaign-status.vo';
import { CampaignCategory, CampaignCategoryType } from '../value-objects/campaign-category.vo';
import { CampaignType, CampaignTypeValue } from '../value-objects/campaign-type.vo';
import { FundingModel, FundingModelType } from '../value-objects/funding-model.vo';
import { CampaignValidationRules } from '../rules/campaign-validation.rules';

export interface CampaignProps {
  id: string;
  ownerUserId: string;
  organizationId: string | null;
  category: CampaignCategoryType;
  title: string;
  slug: string;
  location: string | null;
  shortSummary: string | null;
  coverImageUrl: string | null;
  campaignType: CampaignTypeValue;
  fundingModel: FundingModelType;
  goalAmount: number;
  currentAmount: number;
  currency: string;
  startDate: Date | null;
  endDate: Date | null;
  status: CampaignStatus;
  problem: string | null;
  solution: string | null;
  beneficiaries: string | null;
  expectedImpact: string | null;
  impactIndicators: string | null;
  createdAt: Date;
  updatedAt: Date;
  publishedAt: Date | null;
}

export interface CreateCampaignCommand {
  id?: string;
  ownerUserId: string;
  organizationId?: string | null;
  category: string;
  title: string;
  slug?: string;
  location?: string | null;
  shortSummary?: string | null;
  coverImageUrl?: string | null;
  campaignType: string;
  fundingModel: string;
  goalAmount: number;
  currency?: string;
  startDate?: Date | null;
  endDate?: Date | null;
  problem?: string | null;
  solution?: string | null;
  beneficiaries?: string | null;
  expectedImpact?: string | null;
  impactIndicators?: string | null;
}

export class Campaign {
  private constructor(private readonly props: CampaignProps) {}

  public static create(command: CreateCampaignCommand): Campaign {
    CampaignValidationRules.validateTitle(command.title);
    CampaignValidationRules.validateShortSummary(command.shortSummary);
    CampaignValidationRules.validateCategory(command.category);
    CampaignValidationRules.validateCampaignType(command.campaignType);
    CampaignValidationRules.validateFundingModel(command.fundingModel);
    CampaignValidationRules.validateGoalAmount(command.goalAmount);
    CampaignValidationRules.validateEndDate(command.endDate ?? null);

    const category = CampaignCategory.fromString(command.category).getValue();
    const campaignType = CampaignType.fromString(command.campaignType).getValue();
    const fundingModel = FundingModel.fromString(command.fundingModel).getValue();
    const now = new Date();
    const id = command.id || crypto.randomUUID();
    const slug = command.slug?.trim() || CampaignValidationRules.generateSlug(command.title);

    return new Campaign({
      id,
      ownerUserId: command.ownerUserId,
      organizationId: command.organizationId ?? null,
      category,
      title: command.title.trim(),
      slug,
      location: command.location ?? null,
      shortSummary: command.shortSummary?.trim() || null,
      coverImageUrl: command.coverImageUrl ?? null,
      campaignType,
      fundingModel,
      goalAmount: command.goalAmount,
      currentAmount: 0,
      currency: command.currency?.trim() || 'BOB',
      startDate: command.startDate ?? null,
      endDate: command.endDate ?? null,
      status: CampaignStatus.DRAFT,
      problem: command.problem ?? null,
      solution: command.solution ?? null,
      beneficiaries: command.beneficiaries ?? null,
      expectedImpact: command.expectedImpact ?? null,
      impactIndicators: command.impactIndicators ?? null,
      createdAt: now,
      updatedAt: now,
      publishedAt: null,
    });
  }

  public static reconstitute(props: CampaignProps): Campaign {
    return new Campaign(props);
  }

  public getId(): string {
    return this.props.id;
  }

  public getOwnerUserId(): string {
    return this.props.ownerUserId;
  }

  public getOrganizationId(): string | null {
    return this.props.organizationId;
  }

  public getCategory(): CampaignCategoryType {
    return this.props.category;
  }

  public getTitle(): string {
    return this.props.title;
  }

  public getSlug(): string {
    return this.props.slug;
  }

  public getLocation(): string | null {
    return this.props.location;
  }

  public getShortSummary(): string | null {
    return this.props.shortSummary;
  }

  public getCoverImageUrl(): string | null {
    return this.props.coverImageUrl;
  }

  public getCampaignType(): CampaignTypeValue {
    return this.props.campaignType;
  }

  public getFundingModel(): FundingModelType {
    return this.props.fundingModel;
  }

  public getGoalAmount(): number {
    return this.props.goalAmount;
  }

  public getCurrentAmount(): number {
    return this.props.currentAmount;
  }

  public getCurrency(): string {
    return this.props.currency;
  }

  public getStartDate(): Date | null {
    return this.props.startDate;
  }

  public getEndDate(): Date | null {
    return this.props.endDate;
  }

  public getStatus(): CampaignStatus {
    return this.props.status;
  }

  public getProblem(): string | null {
    return this.props.problem;
  }

  public getSolution(): string | null {
    return this.props.solution;
  }

  public getBeneficiaries(): string | null {
    return this.props.beneficiaries;
  }

  public getExpectedImpact(): string | null {
    return this.props.expectedImpact;
  }

  public getImpactIndicators(): string | null {
    return this.props.impactIndicators;
  }

  public getCreatedAt(): Date {
    return this.props.createdAt;
  }

  public getUpdatedAt(): Date {
    return this.props.updatedAt;
  }

  public getPublishedAt(): Date | null {
    return this.props.publishedAt;
  }

  public addFunds(amount: number): void {
    if (amount <= 0) {
      throw new Error('El monto a aportar debe ser mayor a 0.');
    }
    if (!this.props.status.canReceiveFunds()) {
      throw new Error(
        `No se pueden recibir fondos en una campaña en estado "${this.props.status.getValue()}".`,
      );
    }
    if (this.hasExpired()) {
      throw new Error('La campaña ya ha alcanzado su fecha límite.');
    }

    this.props.currentAmount += amount;
    this.props.updatedAt = new Date();

    if (this.props.currentAmount >= this.props.goalAmount) {
      this.props.status = CampaignStatus.COMPLETED;
    }
  }

  public publish(): void {
    if (this.hasExpired()) {
      throw new Error('No se puede publicar una campaña vencida.');
    }
    this.props.status = CampaignStatus.PUBLISHED;
    this.props.publishedAt = new Date();
    this.props.updatedAt = new Date();
  }

  public cancel(): void {
    this.props.status = CampaignStatus.CANCELLED;
    this.props.updatedAt = new Date();
  }

  public hasExpired(currentDate: Date = new Date()): boolean {
    if (!this.props.endDate) {
      return false;
    }
    return this.props.endDate.getTime() < currentDate.getTime();
  }

  public isFunded(): boolean {
    return this.props.currentAmount >= this.props.goalAmount;
  }

  public getProgressPercentage(): number {
    if (this.props.goalAmount <= 0) return 0;
    return Math.min(100, Math.round((this.props.currentAmount / this.props.goalAmount) * 100));
  }
}
