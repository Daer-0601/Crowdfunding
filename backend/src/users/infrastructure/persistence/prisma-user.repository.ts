import { Injectable } from '@nestjs/common';
import { users as PrismaUserModel, user_role as PrismaUserRole, kyc_status as PrismaKycStatus } from '@prisma/client';
import { PrismaService } from '../../../shared/persistence/prisma.service';
import { User } from '../../domain/entities/user.entity';
import {
  UserFilterCriteria,
  UserRepositoryPort,
} from '../../application/ports/user.repository.port';
import { PrismaUserMapper } from '../adapters/prisma-user.mapper';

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

  public async findAll(criteria?: UserFilterCriteria): Promise<User[]> {
    const where: {
      role?: PrismaUserRole;
      kyc_status?: PrismaKycStatus;
      OR?: Array<{ email?: { contains: string; mode: 'insensitive' }; full_name?: { contains: string; mode: 'insensitive' } }>;
    } = {};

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
      ];
    }

    const records = await this.prisma.users.findMany({
      where,
      orderBy: { created_at: 'desc' },
    });

    return records.map((record: PrismaUserModel) => PrismaUserMapper.toDomain(record));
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
