import { BadRequestException } from '@nestjs/common';
import { FileSignatureValidator } from './file-signature-validator.util';

function dataUrl(mime: string, bytes: number[]): string {
  return `data:${mime};base64,${Buffer.from(bytes).toString('base64')}`;
}

const JPEG_HEADER = [0xff, 0xd8, 0xff, 0xe0, ...Array(12).fill(0)];
const PNG_HEADER = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, ...Array(8).fill(0)];
const WEBP_HEADER = [
  0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50, ...Array(4).fill(0),
];

describe('FileSignatureValidator', () => {
  it('accepts a valid JPEG data URL', () => {
    const result = FileSignatureValidator.validateImageDataUrl(
      dataUrl('image/jpeg', JPEG_HEADER),
    );
    expect(result).toEqual(
      expect.objectContaining({ isValid: true, mimeType: 'image/jpeg' }),
    );
  });

  it('accepts PNG and WebP data URLs', () => {
    expect(
      FileSignatureValidator.validateImageDataUrl(dataUrl('image/png', PNG_HEADER)).mimeType,
    ).toBe('image/png');
    expect(
      FileSignatureValidator.validateImageDataUrl(dataUrl('image/webp', WEBP_HEADER)).mimeType,
    ).toBe('image/webp');
  });

  it('rejects https URLs that previously bypassed magic-byte checks', () => {
    expect(() =>
      FileSignatureValidator.validateImageDataUrl('https://evil.example/doc.jpg', 'Anverso'),
    ).toThrow(BadRequestException);
    expect(() =>
      FileSignatureValidator.validateImageDataUrl('http://localhost/doc.png', 'Anverso'),
    ).toThrow(BadRequestException);
  });

  it('rejects content declared as image but with HTML/SVG payload', () => {
    const html = Buffer.from('<!DOCTYPE html><html><script>alert(1)</script></html>');
    expect(() =>
      FileSignatureValidator.validateImageDataUrl(
        `data:image/jpeg;base64,${html.toString('base64')}`,
      ),
    ).toThrow(/Inyección|Firma binaria|inválid/i);
  });

  it('rejects MIME mismatch between declared type and magic bytes', () => {
    expect(() =>
      FileSignatureValidator.validateImageDataUrl(dataUrl('image/png', JPEG_HEADER)),
    ).toThrow(/no coincide/);
  });

  it('rejects PE executables disguised as images', () => {
    const pe = [0x4d, 0x5a, ...Array(14).fill(0)];
    expect(() =>
      FileSignatureValidator.validateImageDataUrl(dataUrl('image/jpeg', pe)),
    ).toThrow(/ejecutable|Firma binaria/i);
  });

  it('rejects empty or non-string input', () => {
    expect(() => FileSignatureValidator.validateImageDataUrl('')).toThrow(BadRequestException);
    expect(() =>
      FileSignatureValidator.validateImageDataUrl(null as unknown as string),
    ).toThrow(BadRequestException);
  });
});
