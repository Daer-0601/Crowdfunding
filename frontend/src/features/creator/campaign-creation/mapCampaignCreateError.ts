import axios from 'axios';

export function mapCampaignCreateError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status;

    if (status === 401) {
      return 'Tu sesión no es válida o expiró.';
    }
    if (status === 403) {
      return 'Tu cuenta no tiene permiso para crear campañas.';
    }
    if (status === 400) {
      return 'Revisa la información ingresada.';
    }
  }

  return 'No se pudo guardar la campaña. Intenta nuevamente.';
}
