import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../shared/persistence/prisma.service';
import type { JoinOrganizationDto, OrganizationResponseDto } from '../dto/organization.dto';
import { readOrganizationInvite } from '../utils/organization-invite.util';
import { GetOrganizationByIdUseCase } from './get-organization-by-id.use-case';

@Injectable()
export class JoinOrganizationByCodeUseCase {
  constructor(private readonly prisma: PrismaService, private readonly getOrganization: GetOrganizationByIdUseCase) {}
  async execute(userId: string, dto: JoinOrganizationDto): Promise<OrganizationResponseDto> {
    const orgId = readOrganizationInvite(dto.code);
    const org = await this.prisma.organizations.findUnique({ where: { id: orgId } });
    if (!org) throw new NotFoundException('La invitación no está disponible.');
    let dissolved = false;
    try { dissolved = JSON.parse(org.address || '{}').isDissolved === true; } catch { /* Plain address. */ }
    if (dissolved) throw new NotFoundException('La invitación no está disponible.');
    const key = { organization_id_user_id: { organization_id: orgId, user_id: userId } };
    const existing = await this.prisma.organization_members.findUnique({ where: key });
    // Exact target, idempotent membership creation; never replace an existing role.
    await this.prisma.organization_members.upsert({ where: key,
      create: { organization_id: orgId, user_id: userId, role_in_org: 'member' }, update: {},
    });
    return { ...await this.getOrganization.execute(orgId, userId), alreadyMember: Boolean(existing) };
  }
}
