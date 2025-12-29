import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../ui/dialog';
import { Button } from '../ui/Button';
import { AlertTriangle, RefreshCw, FileText, Eye } from 'lucide-react';

interface FileChangedDialogProps {
  isOpen: boolean;
  fileName: string;
  onReload: () => void;
  onKeepCurrent: () => void;
  onViewDiff?: () => void;
}

export const FileChangedDialog: React.FC<FileChangedDialogProps> = ({
  isOpen,
  fileName,
  onReload,
  onKeepCurrent,
  onViewDiff,
}) => {
  return (
    <Dialog open={isOpen}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-yellow-100 dark:bg-yellow-900 rounded-lg">
              <AlertTriangle className="w-6 h-6 text-yellow-600 dark:text-yellow-400" />
            </div>
            <DialogTitle className="text-xl">Archivo modificado externamente</DialogTitle>
          </div>
          <DialogDescription className="text-base pt-2">
            El archivo <span className="font-semibold text-gray-900 dark:text-gray-100">{fileName}</span> fue
            modificado por otra aplicación.
          </DialogDescription>
        </DialogHeader>

        <div className="py-4">
          <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
            <p className="text-sm text-gray-700 dark:text-gray-300">
              ¿Qué deseas hacer?
            </p>
            <ul className="text-sm text-gray-600 dark:text-gray-400 space-y-1 mt-2 ml-4">
              <li>• Recargar: Descarta tus cambios locales y carga el archivo actualizado</li>
              <li>• Mantener: Conserva tu versión actual y sobrescribe los cambios externos</li>
            </ul>
          </div>
        </div>

        <DialogFooter className="flex gap-2 sm:gap-2">
          <Button
            onClick={onKeepCurrent}
            variant="outline"
            className="flex-1"
          >
            <FileText className="w-4 h-4 mr-2" />
            Mantener versión actual
          </Button>

          {onViewDiff && (
            <Button
              onClick={onViewDiff}
              variant="outline"
              className="flex-1"
            >
              <Eye className="w-4 h-4 mr-2" />
              Ver diferencias
            </Button>
          )}

          <Button
            onClick={onReload}
            className="flex-1"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Recargar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
