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

    return PrismaUserMapper.toDomain(record);
  }

  public async findById(id: string): Promise<User | null> {
    const record = await this.prisma.users.findUnique({
      where: { id },
    });

    if (!record) {
      return null;
    }

    return PrismaUserMapper.toDomain(record);
  }

  public async findByEmail(email: string): Promise<User | null> {
    const record = await this.prisma.users.findUnique({
      where: { email: email.toLowerCase().trim() },
    });

    if (!record) {
      return null;
    }

    return PrismaUserMapper.toDomain(record);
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

    return {
      users: records.map((record: PrismaUserModel) => PrismaUserMapper.toDomain(record)),
      total,
    };
  }

  public async update(user: User): Promise<User> {
    const data = PrismaUserMapper.toPersistence(user);

    const record = await this.prisma.users.update({
      where: { id: user.getId() },
      data,
    });

    return PrismaUserMapper.toDomain(record);
  }

  public async delete(id: string): Promise<void> {
    await this.prisma.users.delete({
      where: { id },
    });
  }
}
