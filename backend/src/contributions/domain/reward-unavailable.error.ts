import { ConflictException } from '@nestjs/common';

/**
 * Cupo de recompensa agotado durante la confirmacion.
 * Sigue siendo 409 (ConflictException) para no cambiar el contrato HTTP.
 */
export class RewardUnavailableError extends ConflictException {
  constructor() {
    super(
      'La recompensa se agoto o dejo de estar disponible antes de confirmar el pago. El aporte no se confirmo ni se sumo a la recaudacion.',
    );
  }
}
