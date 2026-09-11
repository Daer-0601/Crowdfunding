export class UserValidationRules {
  public static readonly EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  public static readonly MIN_PASSWORD_LENGTH = 8;
  public static readonly MIN_NAME_LENGTH = 2;
  public static readonly MAX_NAME_LENGTH = 100;

  public static validateEmail(email: string): void {
    if (!email || !this.EMAIL_REGEX.test(email.trim())) {
      throw new Error(`El correo electrónico "${email}" no tiene un formato válido.`);
    }
  }

  public static validateFullName(fullName: string): void {
    if (!fullName || fullName.trim().length < this.MIN_NAME_LENGTH) {
      throw new Error(`El nombre completo debe tener al menos ${this.MIN_NAME_LENGTH} caracteres.`);
    }
    if (fullName.trim().length > this.MAX_NAME_LENGTH) {
      throw new Error(`El nombre completo no puede exceder ${this.MAX_NAME_LENGTH} caracteres.`);
    }
  }

  public static validateRawPassword(password: string): void {
    if (!password || password.length < this.MIN_PASSWORD_LENGTH) {
      throw new Error(`La contraseña debe tener al menos ${this.MIN_PASSWORD_LENGTH} caracteres.`);
    }
  }
}
