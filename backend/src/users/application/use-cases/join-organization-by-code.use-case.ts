import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../shared/persistence/prisma.service';
import type { JoinOrganizationDto, OrganizationResponseDto } from '../dto/organization.dto';

/**
 * Invite codes are derived as `BROTAR-` + first 6 hex chars of the organization id
 * (see create/get organization use cases). There is no stored invite token, expiry,
 * or revocation model yet — matching must be exact against that derived code,
 * the full organization id, or the exact tax id.
 */
export function normalizeInviteInput(code: string): {
  rawUpper: string;
  compact: string;
  token: string;
} {
  const rawUpper = code.trim().toUpperCase();
  const compact = rawUpper.replace(/[\s_-]+/g, '');
  const token = compact.replace(/^(BROTAR|TEAM)/, '');
  return { rawUpper, compact, token };
}

export function organizationMatchesInviteCode(
  org: { id: string; tax_id: string },
  input: { compact: string; token: string },
): boolean {
  const inviteToken = org.id.substring(0, 6).toUpperCase();
  const orgIdCompact = org.id.replace(/[\s-]+/g, '').toUpperCase();
  const taxCompact = org.tax_id.replace(/[\s-]+/g, '').toUpperCase();

  return (
    input.token === inviteToken ||
    input.compact === orgIdCompact ||
    input.compact === taxCompact ||
    input.token === taxCompact
  );
}

@Injectable()
export class JoinOrganizationByCodeUseCase {
  constructor(private readonly prisma: PrismaService) {}

  public async execute(userId: string, dto: JoinOrganizationDto): Promise<OrganizationResponseDto> {
    const normalized = normalizeInviteInput(dto.code);

    // Exact match only — no prefix / startsWith acceptance.
    const allOrgs = await this.prisma.organizations.findMany({
      include: {
        organization_members: {
          include: {
            users: {
              select: {
                id: true,
                full_name: true,
                email: true,
                avatar_url: true,
              },
            },
          },
        },
        campaigns: {
          select: {
            id: true,
          },
        },
      },
    });

    const targetOrg = allOrgs.find((org) => organizationMatchesInviteCode(org, normalized));

    if (!targetOrg) {
      throw new NotFoundException('Código de invitación no válido o la organización no existe');
    }

    // 2. Check if already a member
    const existingMembership = targetOrg.organization_members.find((m) => m.user_id === userId);
    let myRole = existingMembership?.role_in_org;

    if (!existingMembership) {
      await this.prisma.organization_members.create({
        data: {
          organization_id: targetOrg.id,
          user_id: userId,
          role_in_org: 'member',
        },
      });
      myRole = 'member';
    }

    const updatedMembers = await this.prisma.organization_members.findMany({
      where: { organization_id: targetOrg.id },
      include: {
        users: {
          select: {
            id: true,
            full_name: true,
            email: true,
            avatar_url: true,
          },
        },
      },
      orderBy: { created_at: 'asc' },
    });

    const inviteCode = `BROTAR-${targetOrg.id.substring(0, 6).toUpperCase()}`;

    const members = updatedMembers.map((m) => ({
      userId: m.users.id,
      fullName: m.users.full_name,
      email: m.users.email,
      avatarUrl: m.users.avatar_url,
      roleInOrg: m.role_in_org,
      joinedAt: m.created_at.toISOString(),
    }));

    const isAlreadyMember = Boolean(existingMembership);

    return {
      id: targetOrg.id,
      legalName: targetOrg.legal_name,
      taxId: targetOrg.tax_id,
      address: targetOrg.address,
      inviteCode,
      inviteLink: `/organizaciones/unirse?codigo=${inviteCode}`,
      createdAt: targetOrg.created_at.toISOString(),
      myRole,
      membersCount: members.length,
      members,
      campaignsCount: targetOrg.campaigns.length,
      alreadyMember: isAlreadyMember,
    };
  }
}
