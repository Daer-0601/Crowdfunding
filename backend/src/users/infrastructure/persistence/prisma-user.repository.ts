import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../shared/persistence/prisma.service';
import { User } from '../../domain/entities/user.entity';
import {
  PaginatedUsersResult,
  UserFilterCriteria,
  UserRepositoryPort,
} from '../../application/ports/user.repository.port';
import {
  PrismaUserMapper,
  type PrismaUserModel,
  type PrismaUserRole,
  type PrismaKycStatus,
} from '../adapters/prisma-user.mapper';

@Injectable()
export class PrismaUserRepository implements UserRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  public async save(user: User): Promise<User> {
    const data = PrismaUserMapper.toPersistence(user);

    const record = await this.prisma.users.create({
      data,
    });

    await this.syncMustChangeFlag(user);
    return this.toDomainWithFlag(record);
  }

  public async findById(id: string): Promise<User | null> {
    const record = await this.prisma.users.findUnique({
      where: { id },
    });

    if (!record) {
      return null;
    }

    return this.toDomainWithFlag(record);
  }

  public async findByEmail(email: string): Promise<User | null> {
    const record = await this.prisma.users.findUnique({
      where: { email: email.toLowerCase().trim() },
    });

    if (!record) {
      return null;
    }

    return this.toDomainWithFlag(record);
  }

  public async findAll(criteria?: UserFilterCriteria): Promise<PaginatedUsersResult> {
    const page = Math.max(1, criteria?.page || 1);
    const limit = Math.min(100, Math.max(1, criteria?.limit || 10));
    const skip = (page - 1) * limit;

    const where: Record<string, any> = {};

    if (criteria?.status && criteria.status !== 'all') {
      where.status = criteria.status.toLowerCase().trim();
    } else if (!criteria?.status) {
      where.status = 'active';
    }

    if (criteria?.role) {
      where.role = criteria.role.toLowerCase().trim() as PrismaUserRole;
    }
    if (criteria?.kycStatus) {
      where.kyc_status = criteria.kycStatus.toLowerCase().trim() as PrismaKycStatus;
    }
    if (criteria?.search) {
      const term = criteria.search.trim();
      where.OR = [
        { email: { contains: term, mode: 'insensitive' } },
        { full_name: { contains: term, mode: 'insensitive' } },
        { document_id: { contains: term, mode: 'insensitive' } },
        { organization_name: { contains: term, mode: 'insensitive' } },
      ];
    }

    const [total, records] = await Promise.all([
      this.prisma.users.count({ where }),
      this.prisma.users.findMany({
        where,
        skip,
        take: limit,
        orderBy: { created_at: 'desc' },
      }),
    ]);

    const userIds = records.map((r) => r.id);
    const [flags, versions] = await Promise.all([
      this.prisma.user_must_change_password.findMany({
        where: { user_id: { in: userIds } },
        select: { user_id: true },
      }),
      this.prisma.user_token_version.findMany({
        where: { user_id: { in: userIds } },
        select: { user_id: true, version: true },
      }),
    ]);
    const flagSet = new Set(flags.map((f) => f.user_id));
    const versionMap = new Map(versions.map((v) => [v.user_id, v.version]));

    return {
      users: records.map((record: PrismaUserModel) =>
        PrismaUserMapper.toDomain({
          ...record,
          must_change_password: flagSet.has(record.id),
          token_version: versionMap.get(record.id) ?? 0,
        }),
      ),
      total,
    };
  }

  public async update(user: User): Promise<User> {
    const data = PrismaUserMapper.toPersistence(user);
    const { id: _id, ...updateData } = data;

    const record = await this.prisma.users.update({
      where: { id: user.getId() },
      data: updateData,
    });

    await this.syncMustChangeFlag(user);
    return this.toDomainWithFlag(record);
  }

  public async delete(id: string): Promise<void> {
    await this.prisma.user_must_change_password.deleteMany({ where: { user_id: id } });
    await this.prisma.user_token_version.deleteMany({ where: { user_id: id } });
    await this.prisma.users.delete({
      where: { id },
    });
  }

  public async bumpTokenVersion(userId: string): Promise<number> {
    const existing = await this.prisma.user_token_version.findUnique({
      where: { user_id: userId },
    });
    if (!existing) {
      const created = await this.prisma.user_token_version.create({
        data: { user_id: userId, version: 1 },
      });
      return created.version;
    }
    const updated = await this.prisma.user_token_version.update({
      where: { user_id: userId },
      data: { version: existing.version + 1 },
    });
    return updated.version;
  }

  private async toDomainWithFlag(record: PrismaUserModel): Promise<User> {
    const [flag, tokenVersion] = await Promise.all([
      this.prisma.user_must_change_password.findUnique({
        where: { user_id: record.id },
      }),
      this.prisma.user_token_version.findUnique({
        where: { user_id: record.id },
      }),
    ]);
    return PrismaUserMapper.toDomain({
      ...record,
      must_change_password: Boolean(flag),
      token_version: tokenVersion?.version ?? 0,
    });
  }

  private async syncMustChangeFlag(user: User): Promise<void> {
    // Solo upsert. Nunca borrar aquí: un update de KYC/perfil con entidad
    // sin el flag en memoria borraba el obligatorio por accidente.
    if (!user.getMustChangePassword()) {
      return;
    }

    await this.prisma.user_must_change_password.upsert({
      where: { user_id: user.getId() },
      create: { user_id: user.getId() },
      update: {},
    });
  }
}
