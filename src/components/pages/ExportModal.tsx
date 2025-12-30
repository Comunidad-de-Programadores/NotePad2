/**
 * Export Modal Component
 * Modal for exporting pages to various formats
 * Module 12: HU-043, HU-052 (Loading States)
 */

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, FileText, Code, FileCode, File, Download } from 'lucide-react';
import { useNotesStore } from '@/store/useNotesStore';
import { useToast } from '@/contexts/ToastProvider';
import { Progress } from '@/components/ui/progress';
import { Spinner } from '@/components/ui/spinner';
import type { Note } from '@/types/note';
import type { ExportFormat, ExportOptions, ExportProgress } from '@/types/export';
import {
  exportAsMarkdown,
  exportAsHTML,
  exportAsPDF,
  exportAsDocx,
  exportAsJSON,
  downloadBlob,
  getFileExtension,
} from '@/lib/exportUtils';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  page: Note;
}

export function ExportModal({ isOpen, onClose, page }: ExportModalProps) {
  const { notes } = useNotesStore();
  const toast = useToast();

  const [selectedFormat, setSelectedFormat] = useState<ExportFormat>('markdown');
  const [includeSubPages, setIncludeSubPages] = useState(false);
  const [includeToc, setIncludeToc] = useState(true);
  const [imageHandling, setImageHandling] = useState<'embed' | 'link' | 'base64'>('link');
  const [openAfterExport, setOpenAfterExport] = useState(false);

  const [isExporting, setIsExporting] = useState(false);
  const [progress, setProgress] = useState<ExportProgress | null>(null);

  // ✅ Refs for timeout cleanup
  const urlTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const closeTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // ✅ Cleanup timeouts on unmount
  useEffect(() => {
    return () => {
      if (urlTimeoutRef.current) clearTimeout(urlTimeoutRef.current);
      if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
    };
  }, []);

  // Get sub-pages
  const subPages = notes.filter(n => n.parentId === page.id);

  const formats: Array<{
    id: ExportFormat;
    name: string;
    description: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'markdown',
      name: 'Markdown',
      description: 'Formato de texto plano con sintaxis Markdown (.md)',
      icon: <FileText className="w-5 h-5" />,
    },
    {
      id: 'html',
      name: 'HTML',
      description: 'Archivo HTML auto-contenido (.html)',
      icon: <Code className="w-5 h-5" />,
    },
    {
      id: 'pdf',
      name: 'PDF',
      description: 'Documento PDF con formato profesional (.pdf)',
      icon: <File className="w-5 h-5" />,
    },
    {
      id: 'docx',
      name: 'Microsoft Word',
      description: 'Documento de Word con estilos (.docx)',
      icon: <FileCode className="w-5 h-5" />,
    },
    {
      id: 'json',
      name: 'JSON',
      description: 'Estructura completa para re-importación (.json)',
      icon: <FileCode className="w-5 h-5" />,
    },
  ];

  const handleExport = async () => {
    setIsExporting(true);
    setProgress({ status: 'preparing', progress: 0 });

    const options: ExportOptions = {
      format: selectedFormat,
      includeSubPages,
      includeToc,
      imageHandling,
      template: 'default',
      openAfterExport,
    };

    try {
      const subPagesToExport = includeSubPages ? subPages : undefined;
      let blob: Blob;

      switch (selectedFormat) {
        case 'markdown':
          blob = await exportAsMarkdown(page, options, subPagesToExport, setProgress);
          break;
        case 'html':
          blob = await exportAsHTML(page, options, subPagesToExport, setProgress);
          break;
        case 'pdf':
          blob = await exportAsPDF(page, options, subPagesToExport, setProgress);
          break;
        case 'docx':
          blob = await exportAsDocx(page, options, subPagesToExport, setProgress);
          break;
        case 'json':
          blob = await exportAsJSON(page, options, subPagesToExport, setProgress);
          break;
        default:
          throw new Error(`Unsupported format: ${selectedFormat}`);
      }

      // Download the file
      const extension = getFileExtension(selectedFormat);
      const filename = `${page.title}.${extension}`;
      downloadBlob(blob, filename);

      setProgress({ status: 'complete', progress: 100, message: 'Exportación completada!' });

      // Show success toast
      toast.success('Exportación completada', `${page.title} exportado exitosamente como ${selectedFormat.toUpperCase()}`);

      // Open file if requested
      if (openAfterExport && selectedFormat !== 'json') {
        const url = URL.createObjectURL(blob);
        window.open(url, '_blank');

        // ✅ Use ref for cleanup
        urlTimeoutRef.current = setTimeout(() => {
          URL.revokeObjectURL(url);
          urlTimeoutRef.current = null;
        }, 1000);
      }

      // Close modal after a short delay
      // ✅ Use ref for cleanup
      closeTimeoutRef.current = setTimeout(() => {
        onClose();
        setIsExporting(false);
        setProgress(null);
        closeTimeoutRef.current = null;
      }, 1500);
    } catch (error) {
      console.error('Export error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Error desconocido';

      setProgress({
        status: 'error',
        progress: 0,
        error: errorMessage,
      });

      // Show error toast
      toast.error(
        'Error al exportar',
        errorMessage,
        {
          action: {
            label: 'Reintentar',
            onClick: () => {
              setProgress(null);
              handleExport();
            },
          },
        }
      );

      setIsExporting(false);
    }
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
          className="bg-background-primary rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-border">
            <div>
              <h2 className="text-xl font-semibold text-text-primary">Exportar Documento</h2>
              <p className="text-sm text-text-secondary mt-1">
                Exportar "{page.title}" a diferentes formatos
              </p>
            </div>
            <button
              onClick={onClose}
              disabled={isExporting}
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
                Formato de Exportación
              </label>
              <div className="grid grid-cols-1 gap-2">
                {formats.map((format) => (
                  <button
                    key={format.id}
                    onClick={() => setSelectedFormat(format.id)}
                    disabled={isExporting}
                    className={`flex items-start gap-3 p-4 rounded-lg border-2 transition-all text-left ${
                      selectedFormat === format.id
                        ? 'border-accent bg-accent/10'
                        : 'border-border hover:border-border-hover'
                    } disabled:opacity-50 disabled:cursor-not-allowed`}
                  >
                    <div className={selectedFormat === format.id ? 'text-accent' : 'text-text-secondary'}>
                      {format.icon}
                    </div>
                    <div className="flex-1">
                      <div className="font-medium text-text-primary">{format.name}</div>
                      <div className="text-sm text-text-secondary mt-0.5">{format.description}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Options */}
            <div className="space-y-4">
              <label className="block text-sm font-medium text-text-primary">
                Opciones de Exportación
              </label>

              {/* Include Sub-pages */}
              {subPages.length > 0 && (
                <label className="flex items-center gap-3 p-3 rounded-lg border border-border hover:bg-background-secondary cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeSubPages}
                    onChange={(e) => setIncludeSubPages(e.target.checked)}
                    disabled={isExporting}
                    className="w-4 h-4 rounded border-border text-accent focus:ring-accent"
                  />
                  <div className="flex-1">
                    <div className="text-sm font-medium text-text-primary">
                      Incluir sub-páginas
                    </div>
                    <div className="text-xs text-text-secondary">
                      {subPages.length} sub-página{subPages.length !== 1 ? 's' : ''} encontrada{subPages.length !== 1 ? 's' : ''}
                    </div>
                  </div>
                </label>
              )}

              {/* Include TOC */}
              {(selectedFormat === 'markdown' || selectedFormat === 'html' || selectedFormat === 'pdf') && (
                <label className="flex items-center gap-3 p-3 rounded-lg border border-border hover:bg-background-secondary cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeToc}
                    onChange={(e) => setIncludeToc(e.target.checked)}
                    disabled={isExporting}
                    className="w-4 h-4 rounded border-border text-accent focus:ring-accent"
                  />
                  <div className="flex-1">
                    <div className="text-sm font-medium text-text-primary">
                      Incluir tabla de contenidos
                    </div>
                    <div className="text-xs text-text-secondary">
                      Genera TOC automáticamente desde los encabezados
                    </div>
                  </div>
                </label>
              )}

              {/* Image Handling for Markdown */}
              {selectedFormat === 'markdown' && (
                <div className="p-3 rounded-lg border border-border space-y-2">
                  <div className="text-sm font-medium text-text-primary">Manejo de imágenes</div>
                  <div className="space-y-1">
                    <label className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="imageHandling"
                        value="link"
                        checked={imageHandling === 'link'}
                        onChange={(e) => setImageHandling(e.target.value as any)}
                        disabled={isExporting}
                        className="w-4 h-4 text-accent focus:ring-accent"
                      />
                      <span className="text-sm text-text-primary">Enlaces (mantener URLs)</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="imageHandling"
                        value="embed"
                        checked={imageHandling === 'embed'}
                        onChange={(e) => setImageHandling(e.target.value as any)}
                        disabled={isExporting}
                        className="w-4 h-4 text-accent focus:ring-accent"
                      />
                      <span className="text-sm text-text-primary">Embebidas en Markdown</span>
                    </label>
                  </div>
                </div>
              )}

              {/* Open after export */}
              <label className="flex items-center gap-3 p-3 rounded-lg border border-border hover:bg-background-secondary cursor-pointer">
                <input
                  type="checkbox"
                  checked={openAfterExport}
                  onChange={(e) => setOpenAfterExport(e.target.checked)}
                  disabled={isExporting}
                  className="w-4 h-4 rounded border-border text-accent focus:ring-accent"
                />
                <div className="flex-1">
                  <div className="text-sm font-medium text-text-primary">
                    Abrir después de exportar
                  </div>
                  <div className="text-xs text-text-secondary">
                    Abre el archivo en una nueva pestaña
                  </div>
                </div>
              </label>
            </div>

            {/* Progress - HU-052: Loading States */}
            {progress && (
              <div className="p-4 rounded-lg bg-surface border border-border space-y-3">
                <div className="flex items-center gap-3">
                  {progress.status === 'error' ? null : <Spinner size="sm" />}
                  <div className="flex-1">
                    <div className="text-sm font-medium text-text-primary">
                      {progress.message || 'Exportando...'}
                    </div>
                    {progress.error && (
                      <div className="text-xs text-red-500 mt-1">{progress.error}</div>
                    )}
                  </div>
                </div>
                <Progress
                  value={progress.progress}
                  max={100}
                  showLabel
                  variant={
                    progress.status === 'complete'
                      ? 'success'
                      : progress.status === 'error'
                      ? 'error'
                      : 'default'
                  }
                />
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 p-6 border-t border-border">
            <button
              onClick={onClose}
              disabled={isExporting}
              className="px-4 py-2 text-sm font-medium text-text-secondary hover:bg-background-secondary rounded-lg transition-colors disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              onClick={handleExport}
              disabled={isExporting}
              className="px-4 py-2 text-sm font-medium text-white bg-accent hover:bg-accent/90 rounded-lg transition-colors disabled:opacity-50 flex items-center gap-2"
            >
              {isExporting ? (
                <>
                  <Spinner size="sm" className="!border-white !border-t-white/30" />
                  Exportando...
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  Exportar
                </>
              )}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
