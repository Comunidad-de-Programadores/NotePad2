// Export/Import type definitions for BlocNotas2

export type ExportFormat = 'markdown' | 'html' | 'pdf' | 'docx' | 'json';
export type ImportFormat = 'markdown' | 'html' | 'docx' | 'txt' | 'json';

export interface ExportOptions {
  format: ExportFormat;
  includeSubPages?: boolean;
  includeToc?: boolean;
  template?: 'default' | 'professional' | 'minimal';
  openAfterExport?: boolean;
  // Image handling
  imageHandling?: 'embed' | 'link' | 'base64';
}

export interface ImportOptions {
  format: ImportFormat;
  targetAction: 'new-page' | 'append-to-current';
  projectId?: string;
  preserveFormatting?: boolean;
  cleanHtml?: boolean;
}

export interface ExportProgress {
  status: 'preparing' | 'converting' | 'generating' | 'complete' | 'error';
  progress: number; // 0-100
  message?: string;
  error?: string;
}

export interface ImportResult {
  success: boolean;
  pageId?: string;
  errors?: string[];
  warnings?: string[];
  blocksImported?: number;
}

export interface PageExportData {
  id: string;
  title: string;
  content: string;
  icon?: string;
  createdAt: Date;
  updatedAt: Date;
  tags?: string[];
  customProperties?: any[];
  variables?: any[];
  subPages?: PageExportData[];
  tocSettings?: any;
}
