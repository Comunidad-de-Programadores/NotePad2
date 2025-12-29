import React, { useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../ui/dialog';
import { Button } from '../ui/Button';
import { FileText, HardDrive, Download } from 'lucide-react';
import { diffLines, type Change } from 'diff';

interface FileDiffModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentContent: string;
  diskContent: string;
  fileName: string;
  onUseDisk: () => void;
  onUseCurrent: () => void;
  onManualMerge?: (mergedContent: string) => void;
}

export const FileDiffModal: React.FC<FileDiffModalProps> = ({
  isOpen,
  onClose,
  currentContent,
  diskContent,
  fileName,
  onUseDisk,
  onUseCurrent,
  onManualMerge,
}) => {
  const [mergeMode, setMergeMode] = React.useState(false);
  const [mergedContent, setMergedContent] = React.useState('');

  const differences = useMemo(() => {
    return diffLines(currentContent, diskContent);
  }, [currentContent, diskContent]);

  const renderDiffLine = (change: Change, index: number) => {
    if (change.added) {
      return (
        <div
          key={index}
          className="bg-green-100 dark:bg-green-900/30 border-l-4 border-green-600 px-4 py-1"
        >
          <span className="text-green-800 dark:text-green-200 font-mono text-sm whitespace-pre-wrap">
            + {change.value}
          </span>
        </div>
      );
    }

    if (change.removed) {
      return (
        <div
          key={index}
          className="bg-red-100 dark:bg-red-900/30 border-l-4 border-red-600 px-4 py-1"
        >
          <span className="text-red-800 dark:text-red-200 font-mono text-sm whitespace-pre-wrap">
            - {change.value}
          </span>
        </div>
      );
    }

    return (
      <div key={index} className="px-4 py-1 border-l-4 border-transparent">
        <span className="text-gray-700 dark:text-gray-300 font-mono text-sm whitespace-pre-wrap">
          {change.value}
        </span>
      </div>
    );
  };

  const handleManualMerge = () => {
    setMergeMode(true);
    setMergedContent(currentContent);
  };

  const handleSaveMerge = () => {
    if (onManualMerge) {
      onManualMerge(mergedContent);
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Diferencias en "{fileName}"
          </DialogTitle>
        </DialogHeader>

        {!mergeMode ? (
          <>
            {/* Split View */}
            <div className="grid grid-cols-2 gap-4 flex-1 overflow-hidden">
              {/* Current Version (Memory) */}
              <div className="flex flex-col border rounded-lg overflow-hidden">
                <div className="bg-blue-100 dark:bg-blue-900 px-4 py-2 border-b">
                  <h3 className="font-semibold text-sm flex items-center gap-2">
                    <FileText className="w-4 h-4" />
                    Versión Actual (en memoria)
                  </h3>
                </div>
                <div className="flex-1 overflow-y-auto p-4 bg-gray-50 dark:bg-gray-900">
                  <pre className="text-sm font-mono whitespace-pre-wrap text-gray-800 dark:text-gray-200">
                    {currentContent}
                  </pre>
                </div>
              </div>

              {/* Disk Version */}
              <div className="flex flex-col border rounded-lg overflow-hidden">
                <div className="bg-green-100 dark:bg-green-900 px-4 py-2 border-b">
                  <h3 className="font-semibold text-sm flex items-center gap-2">
                    <HardDrive className="w-4 h-4" />
                    Versión en Disco (externa)
                  </h3>
                </div>
                <div className="flex-1 overflow-y-auto p-4 bg-gray-50 dark:bg-gray-900">
                  <pre className="text-sm font-mono whitespace-pre-wrap text-gray-800 dark:text-gray-200">
                    {diskContent}
                  </pre>
                </div>
              </div>
            </div>

            {/* Unified Diff View */}
            <div className="mt-4 border rounded-lg overflow-hidden max-h-64">
              <div className="bg-gray-100 dark:bg-gray-800 px-4 py-2 border-b">
                <h3 className="font-semibold text-sm">Vista Unificada de Cambios</h3>
              </div>
              <div className="overflow-y-auto max-h-48 bg-white dark:bg-gray-900">
                {differences.map((change, index) => renderDiffLine(change, index))}
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-between pt-4 border-t">
              <div className="flex gap-2">
                <Button onClick={onUseDisk} variant="default">
                  <HardDrive className="w-4 h-4 mr-2" />
                  Usar versión del disco
                </Button>
                <Button onClick={onUseCurrent} variant="outline">
                  <FileText className="w-4 h-4 mr-2" />
                  Mantener mi versión
                </Button>
              </div>

              <div className="flex gap-2">
                {onManualMerge && (
                  <Button onClick={handleManualMerge} variant="outline">
                    Combinar manualmente
                  </Button>
                )}
                <Button onClick={onClose} variant="ghost">
                  Cancelar
                </Button>
              </div>
            </div>
          </>
        ) : (
          <>
            {/* Manual Merge Editor */}
            <div className="flex-1 flex flex-col overflow-hidden">
              <div className="bg-purple-100 dark:bg-purple-900 px-4 py-2 border-b rounded-t-lg">
                <h3 className="font-semibold text-sm">Editar contenido combinado</h3>
              </div>
              <textarea
                value={mergedContent}
                onChange={(e) => setMergedContent(e.target.value)}
                className="flex-1 p-4 font-mono text-sm border rounded-b-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-900 text-gray-800 dark:text-gray-200"
                placeholder="Combina manualmente el contenido aquí..."
              />
            </div>

            {/* Merge Actions */}
            <div className="flex items-center justify-between pt-4 border-t">
              <Button onClick={() => setMergeMode(false)} variant="outline">
                Volver a la comparación
              </Button>

              <div className="flex gap-2">
                <Button onClick={handleSaveMerge} variant="default">
                  <Download className="w-4 h-4 mr-2" />
                  Guardar combinación
                </Button>
                <Button onClick={onClose} variant="ghost">
                  Cancelar
                </Button>
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};
