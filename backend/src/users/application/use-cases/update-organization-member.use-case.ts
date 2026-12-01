import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../../shared/persistence/prisma.service';
import {
  ASSIGNABLE_ORGANIZATION_ROLES,
  type UpdateMemberRoleDto,
  type OrganizationResponseDto,
  type AssignableOrganizationRole,
} from '../dto/organization.dto';
import { GetOrganizationByIdUseCase } from './get-organization-by-id.use-case';

const ASSIGNABLE_ROLE_SET = new Set<string>(ASSIGNABLE_ORGANIZATION_ROLES);

@Injectable()
export class UpdateOrganizationMemberUseCase {
  constructor(
    private readonly prisma: PrismaService,
    private readonly getOrganizationByIdUseCase: GetOrganizationByIdUseCase,
  ) {}

  public async updateRole(
    currentUserId: string,
    orgId: string,
    targetUserId: string,
    dto: UpdateMemberRoleDto,
  ): Promise<OrganizationResponseDto> {
    // Defense in depth: never promote to owner via this endpoint (DTO also rejects it).
    // Ownership transfer is intentionally out of scope and will be a separate feature.
    if (!ASSIGNABLE_ROLE_SET.has(dto.role)) {
      throw new BadRequestException(
        'No se puede asignar ese rol. Use admin, creator, member o collaborator. La transferencia de propietario no está disponible en este endpoint.',
      );
    }

    const nextRole: AssignableOrganizationRole = dto.role;

    // 1. Verify caller has owner or admin role
    const callerMembership = await this.prisma.organization_members.findUnique({
      where: {
        organization_id_user_id: {
          organization_id: orgId,
          user_id: currentUserId,
        },
      },
    });

    if (!callerMembership || (callerMembership.role_in_org !== 'owner' && callerMembership.role_in_org !== 'admin')) {
      throw new ForbiddenException('Solo los administradores o fundadores pueden cambiar roles en la organización');
    }

    const targetMembership = await this.prisma.organization_members.findUnique({
      where: {
        organization_id_user_id: {
          organization_id: orgId,
          user_id: targetUserId,
        },
      },
    });

    if (!targetMembership) {
      throw new NotFoundException('El miembro no pertenece a esta organización');
    }

    if (targetMembership.role_in_org === 'owner') {
      throw new BadRequestException('No se puede modificar el rol del fundador');
    }

    if (callerMembership.role_in_org !== 'owner' && (dto.role === 'admin' || targetMembership.role_in_org === 'admin')) {
      throw new ForbiddenException('Solo el propietario puede administrar roles de administrador.');
    }
    // 2. Update role
    await this.prisma.organization_members.updateMany({
      where: {
        organization_id: orgId,
        user_id: targetUserId,
      },
      data: {
        role_in_org: nextRole,
      },
    });

    return this.getOrganizationByIdUseCase.execute(orgId, currentUserId);
  }

  public async removeMember(
    currentUserId: string,
    orgId: string,
    targetUserId: string,
  ): Promise<OrganizationResponseDto> {
    const callerMembership = await this.prisma.organization_members.findUnique({
      where: {
        organization_id_user_id: {
          organization_id: orgId,
          user_id: currentUserId,
        },
      },
    });

    if (!callerMembership) {
      throw new ForbiddenException('No formas parte de esta organización');
    }

    const targetMembership = await this.prisma.organization_members.findUnique({
      where: {
        organization_id_user_id: {
          organization_id: orgId,
          user_id: targetUserId,
        },
      },
    });

    if (!targetMembership) {
      throw new NotFoundException('El miembro no pertenece a esta organización o ya fue removido');
    }

    const isSelf = currentUserId === targetUserId;
    const isOwnerOrAdmin = callerMembership.role_in_org === 'owner' || callerMembership.role_in_org === 'admin';

    if (!isSelf && !isOwnerOrAdmin) {
      throw new ForbiddenException('No tienes permisos para remover a este miembro');
    }

    // If caller is admin, they cannot remove the owner
    if (!isSelf && callerMembership.role_in_org === 'admin' && targetMembership.role_in_org === 'owner') {
      throw new ForbiddenException('Los administradores no pueden remover al fundador del equipo');
    }

    if (!isSelf && callerMembership.role_in_org === 'admin' && targetMembership.role_in_org === 'admin') {
      throw new ForbiddenException('Solo el propietario puede remover a otro administrador.');
    }

    // If owner leaves, make sure they aren't the sole owner
    if (isSelf && callerMembership.role_in_org === 'owner') {
      const allOwners = await this.prisma.organization_members.count({
        where: {
          organization_id: orgId,
          role_in_org: 'owner',
        },
      });

      if (allOwners <= 1) {
        throw new BadRequestException(
          'Como único fundador no puedes salir de la organización. La transferencia de propietario aún no está disponible.',
        );
      }
    }

    await this.prisma.organization_members.deleteMany({
      where: {
        organization_id: orgId,
        user_id: targetUserId,
      },
    });

    // After a self-leave the caller is no longer a member; do not reload private
    // member/invite details. The frontend only needs confirmation to close the UI.
    if (isSelf) {
      const org = await this.prisma.organizations.findUnique({
        where: { id: orgId },
        select: {
          id: true,
          legal_name: true,
          tax_id: true,
          address: true,
          created_at: true,
        },
      });
      if (!org) {
        throw new NotFoundException('Organización no encontrada');
      }
      return {
        id: org.id,
        legalName: org.legal_name,
        taxId: org.tax_id,
        address: org.address,
        inviteCode: '',
        inviteLink: '',
        createdAt: org.created_at.toISOString(),
        membersCount: 0,
        members: [],
        alreadyMember: false,
      };
    }

    return this.getOrganizationByIdUseCase.execute(orgId, currentUserId);
  }
}
