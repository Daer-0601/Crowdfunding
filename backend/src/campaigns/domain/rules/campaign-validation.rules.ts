export class CampaignValidationRules {
  public static readonly MIN_TITLE_LENGTH = 5;
  public static readonly MAX_TITLE_LENGTH = 150;
  public static readonly MIN_DESCRIPTION_LENGTH = 20;
  public static readonly MIN_TARGET_AMOUNT = 10;
  public static readonly MAX_TARGET_AMOUNT = 5000000;
  public static readonly ALLOWED_CATEGORIES = [
    'reforestacion',
    'energia-renovable',
    'conservacion',
    'reciclaje',
    'agricultura-sostenible',
  ] as const;

  public static validateTitle(title: string): void {
    if (!title || title.trim().length < this.MIN_TITLE_LENGTH) {
      throw new Error(`El título debe tener al menos ${this.MIN_TITLE_LENGTH} caracteres.`);
    }
    if (title.trim().length > this.MAX_TITLE_LENGTH) {
      throw new Error(`El título no puede exceder ${this.MAX_TITLE_LENGTH} caracteres.`);
    }
  }

  public static validateDescription(description: string): void {
    if (!description || description.trim().length < this.MIN_DESCRIPTION_LENGTH) {
      throw new Error(`La descripción debe tener al menos ${this.MIN_DESCRIPTION_LENGTH} caracteres.`);
    }
  }

  public static validateTargetAmount(amount: number): void {
    if (typeof amount !== 'number' || isNaN(amount) || amount < this.MIN_TARGET_AMOUNT) {
      throw new Error(`La meta de recaudación debe ser de al menos €${this.MIN_TARGET_AMOUNT}.`);
    }
    if (amount > this.MAX_TARGET_AMOUNT) {
      throw new Error(`La meta de recaudación no puede exceder €${this.MAX_TARGET_AMOUNT}.`);
    }
  }

  public static validateCategory(category: string): void {
    const normalized = category.toLowerCase().trim();
    if (!this.ALLOWED_CATEGORIES.includes(normalized as any)) {
      throw new Error(
        `Categoría ecológica inválida: "${category}". Permitidas: ${this.ALLOWED_CATEGORIES.join(', ')}.`
      );
    }
  }

  public static validateDeadline(deadline: Date, now: Date = new Date()): void {
    if (!(deadline instanceof Date) || isNaN(deadline.getTime())) {
      throw new Error('La fecha límite debe ser una fecha válida.');
    }
    if (deadline.getTime() <= now.getTime()) {
      throw new Error('La fecha de cierre de campaña debe ser una fecha futura.');
    }
  }
}
