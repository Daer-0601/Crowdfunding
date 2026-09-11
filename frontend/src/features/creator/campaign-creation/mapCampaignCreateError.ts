import axios from 'axios';

export function mapCampaignCreateError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status;

    if (status === 401) {
      return 'Tu sesión no es válida o expiró.';
    }
    if (status === 403) {
      return 'Tu cuenta no tiene permiso para realizar esta acción.';
    }
    if (status === 404) {
      return 'La campaña no se encontró.';
    }
    if (status === 409) {
      return 'Esta campaña ya no se puede editar.';
    }
    if (status === 400) {
      return 'Revisa la información ingresada.';
    }
  }

  return 'No se pudo guardar la campaña. Intenta nuevamente.';
}
