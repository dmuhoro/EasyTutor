import { describe, expect, it, vi } from 'vitest';

// Simulate a native build: binary extraction has no bundled platform reader,
// so it must fail closed rather than silently import nothing.
vi.mock('react-native', () => ({ Platform: { OS: 'android' } }));

import {
  DocumentExtractionError,
  extractDocumentText,
} from '../../lib/documentExtraction';
import { extractPdfText } from '../../lib/documentExtractionPdf.native';

const pdfBytes = new TextEncoder().encode('%PDF-1.4\n%%EOF');

describe('document extraction on native — fail closed', () => {
  it('refuses PDF extraction with a typed native_unavailable error', async () => {
    await expect(
      extractDocumentText({ name: 'notes.pdf', bytes: pdfBytes }),
    ).rejects.toMatchObject({
      name: 'DocumentExtractionError',
      code: 'native_unavailable',
    });
    await expect(
      extractDocumentText({ name: 'notes.docx', bytes: new Uint8Array([1, 2, 3]) }),
    ).rejects.toBeInstanceOf(DocumentExtractionError);
    await expect(extractPdfText(pdfBytes)).rejects.toMatchObject({
      name: 'DocumentExtractionError',
      code: 'native_unavailable',
    });
  });

  it('still accepts plain text on native', async () => {
    const text = await extractDocumentText({
      name: 'notes.txt',
      bytes: new TextEncoder().encode('Native text import'),
    });
    expect(text).toBe('Native text import');
  });
});
