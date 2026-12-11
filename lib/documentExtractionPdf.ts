import { Platform } from 'react-native';
import { DocumentExtractionError } from './documentExtractionErrors';

type TextContentItem = { str?: string };

const PDF_WORKER_PATH = '/pdf.worker.min.mjs';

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
