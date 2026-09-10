import { CampaignStatus } from '../value-objects/campaign-status.vo';
import { CampaignValidationRules } from '../rules/campaign-validation.rules';

export interface CampaignProps {
  id: string;
  title: string;
  description: string;
  category: string;
  targetAmount: number;
  currentAmount: number;
  creatorId: string;
  status: CampaignStatus;
  deadline: Date;
  coverImage?: string | null;
  location?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateCampaignCommand {
  id?: string;
  title: string;
  description: string;
  category: string;
  targetAmount: number;
  creatorId: string;
  deadline: Date;
  coverImage?: string | null;
  location?: string | null;
}

export class Campaign {
  private constructor(private readonly props: CampaignProps) {}

  public static create(command: CreateCampaignCommand): Campaign {
    CampaignValidationRules.validateTitle(command.title);
    CampaignValidationRules.validateDescription(command.description);
    CampaignValidationRules.validateCategory(command.category);
    CampaignValidationRules.validateTargetAmount(command.targetAmount);
    CampaignValidationRules.validateDeadline(command.deadline);

    const now = new Date();
    const id = command.id || crypto.randomUUID();

    return new Campaign({
      id,
      title: command.title.trim(),
      description: command.description.trim(),
      category: command.category.toLowerCase().trim(),
      targetAmount: command.targetAmount,
      currentAmount: 0,
      creatorId: command.creatorId,
      status: CampaignStatus.PENDING_REVIEW,
      deadline: command.deadline,
      coverImage: command.coverImage || null,
      location: command.location || null,
      createdAt: now,
      updatedAt: now,
    });
  }

  public static reconstitute(props: CampaignProps): Campaign {
    return new Campaign(props);
  }

  public getId(): string {
    return this.props.id;
  }

  public getTitle(): string {
    return this.props.title;
  }

  public getDescription(): string {
    return this.props.description;
  }

  public getCategory(): string {
    return this.props.category;
  }

  public getTargetAmount(): number {
    return this.props.targetAmount;
  }

  public getCurrentAmount(): number {
    return this.props.currentAmount;
  }

  public getCreatorId(): string {
    return this.props.creatorId;
  }

  public getStatus(): CampaignStatus {
    return this.props.status;
  }

  public getDeadline(): Date {
    return this.props.deadline;
  }

  public getCoverImage(): string | null {
    return this.props.coverImage ?? null;
  }

  public getLocation(): string | null {
    return this.props.location ?? null;
  }

  public getCreatedAt(): Date {
    return this.props.createdAt;
  }

  public getUpdatedAt(): Date {
    return this.props.updatedAt;
  }

  public addFunds(amount: number): void {
    if (amount <= 0) {
      throw new Error('El monto a aportar debe ser mayor a 0.');
    }
    if (!this.props.status.isPublished()) {
      throw new Error(`No se pueden recibir fondos en una campaña en estado "${this.props.status.getValue()}".`);
    }
    if (this.hasExpired()) {
      throw new Error('La campaña ya ha alcanzado su fecha límite.');
    }

    this.props.currentAmount += amount;
    this.props.updatedAt = new Date();

    if (this.props.currentAmount >= this.props.targetAmount) {
      this.props.status = CampaignStatus.COMPLETED;
    }
  }

  public publish(): void {
    if (this.hasExpired()) {
      throw new Error('No se puede publicar una campaña vencida.');
    }
    this.props.status = CampaignStatus.PUBLISHED;
    this.props.updatedAt = new Date();
  }

  public cancel(): void {
    this.props.status = CampaignStatus.CANCELLED;
    this.props.updatedAt = new Date();
  }

  public hasExpired(currentDate: Date = new Date()): boolean {
    return this.props.deadline.getTime() < currentDate.getTime();
  }

  public isFunded(): boolean {
    return this.props.currentAmount >= this.props.targetAmount;
  }

  public getProgressPercentage(): number {
    if (this.props.targetAmount <= 0) return 0;
    return Math.min(100, Math.round((this.props.currentAmount / this.props.targetAmount) * 100));
  }
}
