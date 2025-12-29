/**
 * Import Modal Component
 * Modal for importing content from various formats
 * Module 12: HU-044
 */

import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, FileText, Code, FileCode, File, Upload, Loader2, CheckCircle2, AlertCircle, Eye } from 'lucide-react';
import { useDropzone } from 'react-dropzone';
import { useNotesStore } from '@/store/useNotesStore';
import type { ImportFormat, ImportOptions } from '@/types/export';
import {
  importFromMarkdown,
  importFromHTML,
  importFromDocx,
  importFromText,
  importFromJSON,
  createNoteFromImport,
  validateImportFile,
  readFileAsText,
  detectFileFormat,
} from '@/lib/importUtils';

interface ImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
  parentId?: string | null;
}

export function ImportModal({ isOpen, onClose, projectId, parentId }: ImportModalProps) {
  const { addNote } = useNotesStore();

  const [selectedFormat, setSelectedFormat] = useState<ImportFormat>('markdown');
  const [preserveFormatting, setPreserveFormatting] = useState(true);
  const [cleanHtml, setCleanHtml] = useState(true);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [importResult, setImportResult] = useState<{
    success: boolean;
    message?: string;
    errors?: string[];
    warnings?: string[];
  } | null>(null);
  const [previewData, setPreviewData] = useState<{
    title: string;
    content: string;
  } | null>(null);

  const formats: Array<{
    id: ImportFormat;
    name: string;
    description: string;
    icon: React.ReactNode;
    extensions: string[];
  }> = [
    {
      id: 'markdown',
      name: 'Markdown',
      description: 'Archivos Markdown (.md)',
      icon: <FileText className="w-5 h-5" />,
      extensions: ['.md', '.markdown'],
    },
    {
      id: 'html',
      name: 'HTML',
      description: 'Archivos HTML (.html)',
      icon: <Code className="w-5 h-5" />,
      extensions: ['.html', '.htm'],
    },
    {
      id: 'docx',
      name: 'Microsoft Word',
      description: 'Documentos de Word (.docx)',
      icon: <FileCode className="w-5 h-5" />,
      extensions: ['.docx'],
    },
    {
      id: 'txt',
      name: 'Texto Plano',
      description: 'Archivos de texto (.txt)',
      icon: <File className="w-5 h-5" />,
      extensions: ['.txt'],
    },
    {
      id: 'json',
      name: 'JSON',
      description: 'Exportación JSON de BlocNotas (.json)',
      icon: <FileCode className="w-5 h-5" />,
      extensions: ['.json'],
    },
  ];

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      const file = acceptedFiles[0];
      const detectedFormat = detectFileFormat(file.name);

      if (detectedFormat) {
        setSelectedFormat(detectedFormat as ImportFormat);
      }

      setSelectedFile(file);
      setImportResult(null);
      setPreviewData(null);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'text/markdown': ['.md', '.markdown'],
      'text/html': ['.html', '.htm'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'text/plain': ['.txt'],
      'application/json': ['.json'],
    },
    maxFiles: 1,
    multiple: false,
  });

  const handlePreview = async () => {
    if (!selectedFile) return;

    setIsImporting(true);
    setImportResult(null);

    try {
      const validation = validateImportFile(selectedFile, selectedFormat);
      if (!validation.valid) {
        setImportResult({
          success: false,
          errors: [validation.error || 'Error de validación'],
        });
        setIsImporting(false);
        return;
      }

      const options: ImportOptions = {
        format: selectedFormat,
        targetAction: 'new-page',
        projectId,
        preserveFormatting,
        cleanHtml,
      };

      let result: { content: string; title: string; metadata?: any; data?: any };

      if (selectedFormat === 'docx') {
        result = await importFromDocx(selectedFile, options);
      } else {
        const fileContent = await readFileAsText(selectedFile);

        switch (selectedFormat) {
          case 'markdown':
            result = await importFromMarkdown(fileContent, options);
            break;
          case 'html':
            result = await importFromHTML(fileContent, options);
            break;
          case 'txt':
            result = await importFromText(fileContent, options);
            break;
          case 'json':
            result = await importFromJSON(fileContent, options);
            break;
          default:
            throw new Error(`Unsupported format: ${selectedFormat}`);
        }
      }

      setPreviewData({
        title: result.title,
        content: result.content,
      });

      setImportResult({
        success: true,
        message: 'Vista previa generada. Revisa el contenido antes de importar.',
        warnings: result.metadata?.warnings,
      });
    } catch (error) {
      console.error('Preview error:', error);
      setImportResult({
        success: false,
        errors: [error instanceof Error ? error.message : 'Error desconocido al generar vista previa'],
      });
    } finally {
      setIsImporting(false);
    }
  };

  const handleImport = async () => {
    if (!selectedFile || !previewData) return;

    setIsImporting(true);

    try {
      const validation = validateImportFile(selectedFile, selectedFormat);
      if (!validation.valid) {
        setImportResult({
          success: false,
          errors: [validation.error || 'Error de validación'],
        });
        setIsImporting(false);
        return;
      }

      const options: ImportOptions = {
        format: selectedFormat,
        targetAction: 'new-page',
        projectId,
        preserveFormatting,
        cleanHtml,
      };

      let result: { content: string; title: string; metadata?: any; data?: any };

      if (selectedFormat === 'docx') {
        result = await importFromDocx(selectedFile, options);
      } else {
        const fileContent = await readFileAsText(selectedFile);

        switch (selectedFormat) {
          case 'markdown':
            result = await importFromMarkdown(fileContent, options);
            break;
          case 'html':
            result = await importFromHTML(fileContent, options);
            break;
          case 'txt':
            result = await importFromText(fileContent, options);
            break;
          case 'json':
            result = await importFromJSON(fileContent, options);
            break;
          default:
            throw new Error(`Unsupported format: ${selectedFormat}`);
        }
      }

      // Create the note
      const noteData = createNoteFromImport(result, projectId, parentId);
      addNote(noteData as any);

      setImportResult({
        success: true,
        message: `Página "${result.title}" importada exitosamente!`,
      });

      // Close modal after a short delay
      setTimeout(() => {
        onClose();
        resetState();
      }, 1500);
    } catch (error) {
      console.error('Import error:', error);
      setImportResult({
        success: false,
        errors: [error instanceof Error ? error.message : 'Error desconocido durante la importación'],
      });
    } finally {
      setIsImporting(false);
    }
  };

  const resetState = () => {
    setSelectedFile(null);
    setPreviewData(null);
    setImportResult(null);
    setIsImporting(false);
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-overlay">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          transition={{ duration: 0.2 }}
          className="bg-background-primary rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-border">
            <div>
              <h2 className="text-xl font-semibold text-text-primary">Importar Contenido</h2>
              <p className="text-sm text-text-secondary mt-1">
                Importar documentos desde varios formatos
              </p>
            </div>
            <button
              onClick={() => {
                onClose();
                resetState();
              }}
              disabled={isImporting}
              className="p-2 hover:bg-background-secondary rounded-lg transition-colors disabled:opacity-50"
            >
              <X className="w-5 h-5 text-text-secondary" />
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* Format Selection */}
            <div>
              <label className="block text-sm font-medium text-text-primary mb-3">
                Formato de Archivo
              </label>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {formats.map((format) => (
                  <button
                    key={format.id}
                    onClick={() => setSelectedFormat(format.id)}
                    disabled={isImporting}
                    className={`flex flex-col items-center gap-2 p-4 rounded-lg border-2 transition-all ${
                      selectedFormat === format.id
                        ? 'border-accent bg-accent/10'
                        : 'border-border hover:border-border-hover'
                    } disabled:opacity-50 disabled:cursor-not-allowed`}
                  >
                    <div className={selectedFormat === format.id ? 'text-accent' : 'text-text-secondary'}>
                      {format.icon}
                    </div>
                    <div className="text-center">
                      <div className="text-sm font-medium text-text-primary">{format.name}</div>
                      <div className="text-xs text-text-secondary mt-0.5">
                        {format.extensions.join(', ')}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* File Upload */}
            <div>
              <label className="block text-sm font-medium text-text-primary mb-3">
                Seleccionar Archivo
              </label>
              <div
                {...getRootProps()}
                className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
                  isDragActive
                    ? 'border-accent bg-accent/10'
                    : selectedFile
                    ? 'border-green-500 bg-green-500/10'
                    : 'border-border hover:border-border-hover'
                } ${isImporting ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <input {...getInputProps()} disabled={isImporting} />
                <Upload className="w-12 h-12 mx-auto mb-4 text-text-secondary" />
                {selectedFile ? (
                  <div>
                    <p className="text-lg font-medium text-text-primary">{selectedFile.name}</p>
                    <p className="text-sm text-text-secondary mt-1">
                      {(selectedFile.size / 1024).toFixed(2)} KB
                    </p>
                    <p className="text-xs text-accent mt-2">
                      Haz clic o arrastra otro archivo para reemplazar
                    </p>
                  </div>
                ) : (
                  <div>
                    <p className="text-lg font-medium text-text-primary">
                      {isDragActive
                        ? 'Suelta el archivo aquí'
                        : 'Arrastra un archivo o haz clic para seleccionar'}
                    </p>
                    <p className="text-sm text-text-secondary mt-2">
                      Formatos soportados: {formats.find(f => f.id === selectedFormat)?.extensions.join(', ')}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Options */}
            {selectedFile && (
              <div className="space-y-4">
                <label className="block text-sm font-medium text-text-primary">
                  Opciones de Importación
                </label>

                {/* Preserve Formatting */}
                {(selectedFormat === 'markdown' || selectedFormat === 'html') && (
                  <label className="flex items-center gap-3 p-3 rounded-lg border border-border hover:bg-background-secondary cursor-pointer">
                    <input
                      type="checkbox"
                      checked={preserveFormatting}
                      onChange={(e) => setPreserveFormatting(e.target.checked)}
                      disabled={isImporting}
                      className="w-4 h-4 rounded border-border text-accent focus:ring-accent"
                    />
                    <div className="flex-1">
                      <div className="text-sm font-medium text-text-primary">
                        Preservar formato original
                      </div>
                      <div className="text-xs text-text-secondary">
                        Mantener estilos y formatos del documento original
                      </div>
                    </div>
                  </label>
                )}

                {/* Clean HTML */}
                {selectedFormat === 'html' && (
                  <label className="flex items-center gap-3 p-3 rounded-lg border border-border hover:bg-background-secondary cursor-pointer">
                    <input
                      type="checkbox"
                      checked={cleanHtml}
                      onChange={(e) => setCleanHtml(e.target.checked)}
                      disabled={isImporting}
                      className="w-4 h-4 rounded border-border text-accent focus:ring-accent"
                    />
                    <div className="flex-1">
                      <div className="text-sm font-medium text-text-primary">
                        Limpiar HTML
                      </div>
                      <div className="text-xs text-text-secondary">
                        Remover estilos externos y scripts
                      </div>
                    </div>
                  </label>
                )}
              </div>
            )}

            {/* Preview */}
            {previewData && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="block text-sm font-medium text-text-primary">
                    Vista Previa
                  </label>
                  <span className="text-xs text-text-secondary">
                    Revisa el contenido antes de importar
                  </span>
                </div>
                <div className="border border-border rounded-lg p-4 bg-background-secondary max-h-64 overflow-y-auto">
                  <h3 className="text-lg font-semibold text-text-primary mb-3">
                    {previewData.title}
                  </h3>
                  <div
                    className="prose prose-sm max-w-none text-text-primary"
                    dangerouslySetInnerHTML={{ __html: previewData.content }}
                  />
                </div>
              </div>
            )}

            {/* Result */}
            {importResult && (
              <div
                className={`p-4 rounded-lg ${
                  importResult.success ? 'bg-green-500/10 border border-green-500' : 'bg-red-500/10 border border-red-500'
                }`}
              >
                <div className="flex items-start gap-3">
                  {importResult.success ? (
                    <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1">
                    {importResult.message && (
                      <div className={`text-sm font-medium ${importResult.success ? 'text-green-700' : 'text-red-700'}`}>
                        {importResult.message}
                      </div>
                    )}
                    {importResult.errors && importResult.errors.length > 0 && (
                      <ul className="mt-2 space-y-1">
                        {importResult.errors.map((error, index) => (
                          <li key={index} className="text-sm text-red-600">
                            • {error}
                          </li>
                        ))}
                      </ul>
                    )}
                    {importResult.warnings && importResult.warnings.length > 0 && (
                      <ul className="mt-2 space-y-1">
                        {importResult.warnings.map((warning, index) => (
                          <li key={index} className="text-sm text-yellow-600">
                            ⚠ {warning}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 p-6 border-t border-border">
            <button
              onClick={() => {
                onClose();
                resetState();
              }}
              disabled={isImporting}
              className="px-4 py-2 text-sm font-medium text-text-secondary hover:bg-background-secondary rounded-lg transition-colors disabled:opacity-50"
            >
              Cancelar
            </button>
            {!previewData && selectedFile && (
              <button
                onClick={handlePreview}
                disabled={isImporting}
                className="px-4 py-2 text-sm font-medium text-text-primary bg-background-secondary hover:bg-border rounded-lg transition-colors disabled:opacity-50 flex items-center gap-2"
              >
                {isImporting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Generando...
                  </>
                ) : (
                  <>
                    <Eye className="w-4 h-4" />
                    Vista Previa
                  </>
                )}
              </button>
            )}
            {previewData && (
              <button
                onClick={handleImport}
                disabled={isImporting}
                className="px-4 py-2 text-sm font-medium text-white bg-accent hover:bg-accent/90 rounded-lg transition-colors disabled:opacity-50 flex items-center gap-2"
              >
                {isImporting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Importando...
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4" />
                    Importar
                  </>
                )}
              </button>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
