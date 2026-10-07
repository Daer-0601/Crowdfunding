import axios from 'axios';

function backendMessage(data: unknown): string | null {
  const message = (data as { message?: unknown } | undefined)?.message;
  return typeof message === 'string' && message.trim() ? message : null;
}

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
      return backendMessage(error.response?.data) ?? 'Esta campaña ya no se puede editar.';
    }
    if (status === 400) {
      return 'Revisa la información ingresada.';
    }
    if (status === 503) {
      return (
        backendMessage(error.response?.data) ??
        'El servicio no está disponible en este momento. Intenta más tarde.'
      );
    }
  }

  return 'No se pudo guardar la campaña. Intenta nuevamente.';
}
