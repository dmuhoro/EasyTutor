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
