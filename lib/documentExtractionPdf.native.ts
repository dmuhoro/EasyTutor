import { DocumentExtractionError } from './documentExtractionErrors';

export const extractPdfText = async (_bytes: Uint8Array): Promise<string> => {
  throw new DocumentExtractionError(
    'native_unavailable',
    'PDF extraction is available on web. Paste the text on this device.',
  );
};
