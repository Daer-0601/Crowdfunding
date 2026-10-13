import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../../shared/persistence/prisma.service';

@Injectable()
export class DeleteOrganizationUseCase {
  constructor(private readonly prisma: PrismaService) {}

  public async execute(userId: string, orgId: string): Promise<void> {
    const org = await this.prisma.organizations.findUnique({
      where: { id: orgId },
      include: {
        campaigns: {
          select: { id: true },
        },
      },
    });

    if (!org) {
      throw new NotFoundException('La organización no existe');
    }

    const membership = await this.prisma.organization_members.findUnique({
      where: {
        organization_id_user_id: {
          organization_id: orgId,
          user_id: userId,
        },
      },
    });

    if (!membership || membership.role_in_org !== 'owner') {
      throw new ForbiddenException('Solo el fundador o propietario puede disolver la organización');
    }

    if (org.campaigns.length > 0) {
      throw new BadRequestException(
        'No se puede disolver una organización con campañas vinculadas. Debes transferir o finalizar las campañas primero.',
      );
    }

    // Delete organization (cascades to organization_members)
    await this.prisma.organizations.delete({
      where: { id: orgId },
    });
  }
}
