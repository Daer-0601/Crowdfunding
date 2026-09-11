const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;
const MIN_NAME_LENGTH = 2;
const MAX_NAME_LENGTH = 100;

export function validateEmail(email: string): string | null {
  const value = email.trim();
  if (!value) {
    return 'El correo electrónico es obligatorio';
  }
  if (!EMAIL_REGEX.test(value)) {
    return 'El correo electrónico no es válido';
  }
  return null;
}

export function validatePassword(password: string, options?: { requireMinLength?: boolean }): string | null {
  if (!password) {
    return 'La contraseña es obligatoria';
  }
  if (options?.requireMinLength !== false && password.length < MIN_PASSWORD_LENGTH) {
    return `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres`;
  }
  return null;
}

export function validateLoginPassword(password: string): string | null {
  if (!password) {
    return 'La contraseña es obligatoria';
  }
  return null;
}

export function validateFullName(fullName: string): string | null {
  const value = fullName.trim();
  if (!value) {
    return 'El nombre completo es obligatorio';
  }
  if (value.length < MIN_NAME_LENGTH) {
    return `El nombre completo debe tener al menos ${MIN_NAME_LENGTH} caracteres`;
  }
  if (value.length > MAX_NAME_LENGTH) {
    return `El nombre completo no puede exceder ${MAX_NAME_LENGTH} caracteres`;
  }
  return null;
}

export function validateRegisterRole(role: string): string | null {
  if (role !== 'creator' && role !== 'sponsor') {
    return 'El rol debe ser creator o sponsor';
  }
  return null;
}
