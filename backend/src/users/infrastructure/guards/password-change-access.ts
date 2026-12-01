import { ForbiddenException } from '@nestjs/common';

export const MUST_CHANGE_PASSWORD_MESSAGE =
  'Debes cambiar tu contraseña temporal antes de continuar.';

/**
 * Politica compartida: una cuenta con clave temporal no usa la API,
 * salvo el camino marcado como exento (perfil / cambio de clave).
 */
export function assertPasswordChangeAllowsAccess(
  user: { mustChangePassword?: boolean } | null | undefined,
  allowWhenMustChange: boolean,
): void {
  if (!user?.mustChangePassword || allowWhenMustChange) {
    return;
  }
  throw new ForbiddenException(MUST_CHANGE_PASSWORD_MESSAGE);
}
