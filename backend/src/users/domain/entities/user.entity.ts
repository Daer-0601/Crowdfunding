import { UserRole } from '../value-objects/user-role.vo';
import { KycStatus } from '../value-objects/kyc-status.vo';
import { UserValidationRules } from '../rules/user-validation.rules';

export interface UserProps {
  id: string;
  email: string;
  passwordHash: string;
  fullName: string;
  phone?: string | null;
  role: UserRole;
  kycStatus: KycStatus;
  status: string;
  avatarUrl?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateUserCommand {
  id?: string;
  email: string;
  passwordHash: string;
  fullName: string;
  phone?: string | null;
  role?: UserRole;
  kycStatus?: KycStatus;
  avatarUrl?: string | null;
}

export class User {
  private constructor(private readonly props: UserProps) {}

  public static create(command: CreateUserCommand): User {
    UserValidationRules.validateEmail(command.email);
    UserValidationRules.validateFullName(command.fullName);

    const now = new Date();
    const id = command.id || crypto.randomUUID();

    return new User({
      id,
      email: command.email.toLowerCase().trim(),
      passwordHash: command.passwordHash,
      fullName: command.fullName.trim(),
      phone: command.phone || null,
      role: command.role || UserRole.SPONSOR,
      kycStatus: command.kycStatus || KycStatus.PENDING,
      status: 'active',
      avatarUrl: command.avatarUrl || null,
      createdAt: now,
      updatedAt: now,
    });
  }

  public static reconstitute(props: UserProps): User {
    return new User(props);
  }

  public getId(): string {
    return this.props.id;
  }

  public getEmail(): string {
    return this.props.email;
  }

  public getPasswordHash(): string {
    return this.props.passwordHash;
  }

  public getFullName(): string {
    return this.props.fullName;
  }

  public getPhone(): string | null {
    return this.props.phone ?? null;
  }

  public getRole(): UserRole {
    return this.props.role;
  }

  public getKycStatus(): KycStatus {
    return this.props.kycStatus;
  }

  public getStatus(): string {
    return this.props.status;
  }

  public getAvatarUrl(): string | null {
    return this.props.avatarUrl ?? null;
  }

  public getCreatedAt(): Date {
    return this.props.createdAt;
  }

  public getUpdatedAt(): Date {
    return this.props.updatedAt;
  }

  public updateKycStatus(newStatus: KycStatus): void {
    this.props.kycStatus = newStatus;
    this.props.updatedAt = new Date();
  }

  public changeRole(newRole: UserRole): void {
    this.props.role = newRole;
    this.props.updatedAt = new Date();
  }

  public updateProfile(data: { fullName?: string; phone?: string; avatarUrl?: string }): void {
    if (data.fullName !== undefined) {
      UserValidationRules.validateFullName(data.fullName);
      this.props.fullName = data.fullName.trim();
    }
    if (data.phone !== undefined) {
      this.props.phone = data.phone;
    }
    if (data.avatarUrl !== undefined) {
      this.props.avatarUrl = data.avatarUrl;
    }
    this.props.updatedAt = new Date();
  }

  public isAdmin(): boolean {
    return this.props.role.isAdmin();
  }

  public isCreator(): boolean {
    return this.props.role.isCreator();
  }

  public isSponsor(): boolean {
    return this.props.role.isSponsor();
  }

  public isVerified(): boolean {
    return this.props.kycStatus.isVerified();
  }
}
