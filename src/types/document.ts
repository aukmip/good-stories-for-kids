export type DocDirection = 'rtl' | 'ltr';

export type ExportFormat = 'docx' | 'pdf' | 'txt' | 'md' | 'html';

export interface WordDocument {
  id: string;
  title: string;
  html: string;
  direction: DocDirection;
  sourceFileName?: string;
  updatedAt: number;
  createdAt: number;
}

export interface DocStats {
  words: number;
  chars: number;
  charsNoSpaces: number;
  paragraphs: number;
  readingMinutes: number;
}

export interface ImportResult {
  title: string;
  html: string;
  sourceFileName: string;
  warnings: string[];
}
