const SENSITIVE_WORDS = [
  'pene',
  'vagina',
  'verga',
  'puta',
  'puto',
  'mierda',
  'carajo',
  'coño',
  'polla',
  'chota',
  'culo',
  'culiao',
  'pendejo',
  'pendeja',
  'tetas',
  'teta',
  'chingar',
  'concha',
  'maricon',
  'zorra',
  'bastardo',
  'dick',
  'cock',
  'pussy',
  'bitch',
  'asshole',
];

export function containsSensitiveWords(text: string): boolean {
  if (!text) return false;
  // Normalize string: lowercase, remove accents, replace special chars
  const normalized = text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ');

  const words = normalized.split(/\s+/).filter(Boolean);

  return words.some((word) => SENSITIVE_WORDS.includes(word));
}
