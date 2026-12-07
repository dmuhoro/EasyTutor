import { describe, expect, it } from 'vitest';
import { strToU8, zipSync } from 'fflate';
import {
  DocumentExtractionError,
  decodeUtf8,
  extractDocxText,
  extractDocumentText,
  extractPdfText,
  fileExtension,
  isSupportedDocumentName,
} from '../../lib/documentExtraction';

const makeDocx = (body: string): Uint8Array => {
  const xml = `<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}</w:body></w:document>`;
  return zipSync({ 'word/document.xml': strToU8(xml) });
};

// A minimal, text-only PDF. pdf.js reconstructs the missing xref table.
const MINIMAL_PDF = `%PDF-1.4
1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj
2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj
3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj
4 0 obj<</Length 40>>stream
BT /F1 18 Tf 20 100 Td (Hello Auto) Tj ET
endstream
endobj
5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj
trailer<</Root 1 0 R>>
%%EOF`;

const pdfBytes = (): Uint8Array => new TextEncoder().encode(MINIMAL_PDF);

const expectCode = async (promise: Promise<unknown>, code: string): Promise<void> => {
  await expect(promise).rejects.toBeInstanceOf(DocumentExtractionError);
  await promise.catch((error: DocumentExtractionError) => {
    expect(error.code).toBe(code);
  });
};

describe('document extraction — local, fail-closed', () => {
  it('recognises the supported extensions only', () => {
    expect(fileExtension('Engine NOTES.PDF')).toBe('pdf');
    expect(isSupportedDocumentName('a.txt')).toBe(true);
    expect(isSupportedDocumentName('a.md')).toBe(true);
    expect(isSupportedDocumentName('a.csv')).toBe(true);
    expect(isSupportedDocumentName('a.pdf')).toBe(true);
    expect(isSupportedDocumentName('a.docx')).toBe(true);
    expect(isSupportedDocumentName('a.exe')).toBe(false);
    expect(isSupportedDocumentName('noextension')).toBe(false);
  });

  it('decodes UTF-8 and strips a BOM', () => {
    const bytes = new Uint8Array([0xef, 0xbb, 0xbf, ...new TextEncoder().encode('Engine')]);
    expect(decodeUtf8(bytes)).toBe('Engine');
  });

  it('extracts plain text and normalises line endings', async () => {
    const text = await extractDocumentText({
      name: 'notes.txt',
      bytes: new TextEncoder().encode('Line one\r\nLine two'),
    });
    expect(text).toBe('Line one\nLine two');
  });

  it('extracts DOCX paragraph and run text, including entities', () => {
    const docx = makeDocx(
      '<w:p><w:r><w:t>Engine cooling</w:t></w:r><w:r><w:t xml:space="preserve"> system</w:t></w:r></w:p>' +
        '<w:p><w:r><w:t>Thermostat &amp; radiator</w:t></w:r></w:p>',
    );
    const text = extractDocxText(docx);
    expect(text).toContain('Engine cooling system');
    expect(text).toContain('Thermostat & radiator');
  });

  it('rejects a DOCX zip with no document body', async () => {
    const bytes = zipSync({ 'word/other.xml': strToU8('<x/>') });
    await expectCode(extractDocumentText({ name: 'bad.docx', bytes }), 'read_failed');
    expect(() => extractDocxText(bytes)).toThrow(DocumentExtractionError);
  });

  // pdf.js warms its worker/parser on first use. Under the 4-worker flow
  // suite (and the QA runner) cold-start plus parsing can exceed the 5s
  // default, so allow a bounded 20s. The assertion is unchanged; this only
  // stops a slow first parse from being reported as a failure.
  it('extracts PDF text with pdf.js', async () => {
    const text = await extractPdfText(pdfBytes());
    expect(text).toContain('Hello Auto');
  }, 20000);

  it('rejects an unsupported type instead of importing an empty document', async () => {
    await expectCode(
      extractDocumentText({ name: 'notes.exe', bytes: new Uint8Array([1, 2, 3]) }),
      'unsupported_type',
    );
  });

  it('rejects empty input and empty extracted text', async () => {
    await expectCode(extractDocumentText({ name: 'empty.txt', bytes: new Uint8Array() }), 'read_failed');
    await expectCode(
      extractDocumentText({ name: 'blank.txt', bytes: new TextEncoder().encode('   \n ') }),
      'empty_text',
    );
  });
});
