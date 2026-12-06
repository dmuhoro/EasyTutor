import { Platform } from 'react-native';
import { unzipSync } from 'fflate';

/**
 * Local document text extraction (Sprint 106 · Layer 4).
 *
 * Extraction happens on the device/browser: file bytes never leave the device
 * for this step, and the extracted text is only stored through the existing
 * `USER_PRIVATE` import path. The boundary is fail-closed:
 *
 *   - Plain text family (.txt/.md/.csv) decodes as UTF-8 anywhere.
 *   - .docx is unzipped and its document XML text runs are concatenated
 *     (pure JS via fflate, no native module) on web.
 *   - .pdf is parsed with pdf.js on web. It requires the worker asset that
 *     `scripts/sync-pdf-worker.mjs` copies to `public/` before a web build.
 *   - Anything else, or a binary format on native, throws a typed error. It
 *     never returns an empty string that would import an empty document.
 */

export type DocumentExtractionErrorCode =
  | 'unsupported_type'
  | 'native_unavailable'
  | 'empty_text'
  | 'read_failed';

export class DocumentExtractionError extends Error {
  readonly code: DocumentExtractionErrorCode;

  constructor(code: DocumentExtractionErrorCode, message: string) {
    super(message);
    this.name = 'DocumentExtractionError';
    this.code = code;
  }
}

/** Accept attribute for the web file picker. Native cannot read these files
 *  without a platform picker module (deferred; fail closed with paste). */
export const DOCUMENT_PICKER_ACCEPT =
  '.txt,.md,.csv,.pdf,.docx,text/plain,text/markdown,text/csv,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document';

const TEXT_EXTENSIONS = new Set(['txt', 'md', 'csv']);
const PDF_WORKER_PATH = '/pdf.worker.min.mjs';

export const fileExtension = (name: string): string => {
  const dot = name.lastIndexOf('.');
  return dot >= 0 ? name.slice(dot + 1).toLocaleLowerCase() : '';
};

export const isSupportedDocumentName = (name: string): boolean => {
  const ext = fileExtension(name);
  return TEXT_EXTENSIONS.has(ext) || ext === 'pdf' || ext === 'docx';
};

export const decodeUtf8 = (bytes: Uint8Array): string => {
  const text = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
  // Strip a UTF-8 BOM so the first heading is not corrupted.
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
};

const decodeXmlEntities = (value: string): string =>
  value
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec: string) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');

/**
 * Extract the visible text runs from a DOCX `word/document.xml` payload.
 * Paragraph/line/tab markers are converted to their text equivalents before
 * the runs are concatenated; formatting is intentionally discarded.
 */
export const extractDocxText = (bytes: Uint8Array): string => {
  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(bytes);
  } catch {
    throw new DocumentExtractionError('read_failed', 'The DOCX file could not be opened.');
  }

  const documentXml = files['word/document.xml'];
  if (!documentXml) {
    throw new DocumentExtractionError('read_failed', 'The DOCX file has no document body.');
  }

  const xml = decodeUtf8(documentXml)
    .replace(/<w:tab\b[^>]*\/>/g, '\t')
    .replace(/<w:(?:br|cr)\b[^>]*\/>/g, '\n')
    .replace(/<\/w:p>/g, '\n');

  const runs: string[] = [];
  const pattern = /<w:t\b[^>]*>([\s\S]*?)<\/w:t>/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(xml)) !== null) {
    runs.push(decodeXmlEntities(match[1]));
  }

  return runs.join('').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
};

type TextContentItem = { str?: string };

/**
 * Extract text from a PDF with pdf.js. The library is loaded lazily so it never
 * enters the initial bundle. In the browser the worker is served from
 * `public/pdf.worker.min.mjs`; in Node (tests) pdf.js runs with its built-in
 * fake worker.
 */
export const extractPdfText = async (bytes: Uint8Array): Promise<string> => {
  let pdfjs: typeof import('pdfjs-dist/legacy/build/pdf.mjs');
  try {
    pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  } catch {
    throw new DocumentExtractionError(
      'read_failed',
      'PDF extraction is unavailable in this build.',
    );
  }

  if (Platform.OS === 'web' && typeof Worker !== 'undefined') {
    pdfjs.GlobalWorkerOptions.workerSrc = PDF_WORKER_PATH;
  }

  const loadingTask = pdfjs.getDocument({
    data: bytes,
    useWorkerFetch: false,
  });

  try {
    const doc = await loadingTask.promise;
    const pages: string[] = [];
    for (let pageNumber = 1; pageNumber <= doc.numPages; pageNumber += 1) {
      const page = await doc.getPage(pageNumber);
      const content = await page.getTextContent();
      const text = content.items
        .map((item) => (typeof (item as TextContentItem).str === 'string' ? (item as TextContentItem).str : ''))
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (text) pages.push(text);
      page.cleanup();
    }
    await loadingTask.destroy();
    return pages.join('\n\n');
  } catch (error) {
    if (__DEV__) {
      console.error('[DOCUMENT EXTRACTION] pdf.js failed', error);
    }
    throw new DocumentExtractionError('read_failed', 'The PDF file could not be read.');
  }
};

export interface ExtractDocumentInput {
  /** File name (used only for the extension). */
  name: string;
  /** Raw file bytes. */
  bytes?: Uint8Array;
  /** Already-decoded text (paste flow); bypasses binary extraction. */
  text?: string;
}

/**
 * Resolve a document to plain text. Throws `DocumentExtractionError` when the
 * type is unsupported, the format needs a platform capability that is absent,
 * or no text could be recovered. Never silently returns an empty document.
 */
export const extractDocumentText = async ({
  name,
  bytes,
  text,
}: ExtractDocumentInput): Promise<string> => {
  let extracted: string;

  if (typeof text === 'string') {
    extracted = text;
  } else {
    if (!bytes || bytes.length === 0) {
      throw new DocumentExtractionError('read_failed', 'The file is empty.');
    }

    const ext = fileExtension(name);
    const isText = TEXT_EXTENSIONS.has(ext);

    if (!isText && Platform.OS !== 'web') {
      throw new DocumentExtractionError(
        'native_unavailable',
        'File extraction is available on web. Paste the text on this device.',
      );
    }

    if (isText) {
      extracted = decodeUtf8(bytes);
    } else if (ext === 'docx') {
      extracted = extractDocxText(bytes);
    } else if (ext === 'pdf') {
      extracted = await extractPdfText(bytes);
    } else {
      throw new DocumentExtractionError(
        'unsupported_type',
        'Choose a .txt, .md, .csv, .pdf or .docx file.',
      );
    }
  }

  const normalized = extracted.replace(/\r\n/g, '\n').split('\u0000').join('').trim();
  if (!normalized) {
    throw new DocumentExtractionError('empty_text', 'No readable text was found in that file.');
  }
  return normalized;
};
