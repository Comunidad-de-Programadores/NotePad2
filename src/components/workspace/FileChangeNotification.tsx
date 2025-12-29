import React, { useEffect } from 'react';
import { AlertTriangle, RefreshCw, X, FileSearch } from 'lucide-react';
import { Button } from '../ui/Button';
import { motion, AnimatePresence } from 'framer-motion';

interface FileChangeEvent {
  type: 'modified' | 'deleted' | 'renamed' | 'created';
  filePath: string;
  timestamp: Date;
  noteId?: string;
  projectId?: string;
}

interface FileChangeNotificationProps {
  event: FileChangeEvent | null;
  onReload: () => void;
  onIgnore: () => void;
  onViewDiff: () => void;
  onRecreate?: () => void;
  onUpdateName?: (newName: string) => void;
}

export const FileChangeNotification: React.FC<FileChangeNotificationProps> = ({
  event,
  onReload,
  onIgnore,
  onViewDiff,
  onRecreate,
  onUpdateName,
}) => {
  useEffect(() => {
    if (event && event.type !== 'deleted') {
      // Auto-dismiss after 30 seconds
      const timer = setTimeout(() => {
        onIgnore();
      }, 30000);

      return () => {
        if (timer) clearTimeout(timer);
      };
    }
  }, [event, onIgnore]);

  if (!event) return null;

  const getFileName = () => {
    const parts = event.filePath.split(/[/\\]/);
    return parts[parts.length - 1];
  };

  const getMessage = () => {
    const fileName = getFileName();
    switch (event.type) {
      case 'modified':
        return `"${fileName}" fue modificado externamente`;
      case 'deleted':
        return `"${fileName}" fue eliminado del disco`;
      case 'renamed':
        return `"${fileName}" fue renombrado externamente`;
      case 'created':
        return `"${fileName}" fue creado externamente`;
      default:
        return 'Un archivo fue modificado externamente';
    }
  };

  const getIcon = () => {
    switch (event.type) {
      case 'deleted':
        return <AlertTriangle className="w-5 h-5 text-red-600" />;
      default:
        return <AlertTriangle className="w-5 h-5 text-yellow-600" />;
    }
  };

  const getBgColor = () => {
    switch (event.type) {
      case 'deleted':
        return 'bg-red-50 dark:bg-red-950 border-red-200 dark:border-red-800';
      default:
        return 'bg-yellow-50 dark:bg-yellow-950 border-yellow-200 dark:border-yellow-800';
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        transition={{ duration: 0.3 }}
        className="fixed top-0 left-0 right-0 z-50 px-4 pt-4"
      >
        <div
          className={`max-w-4xl mx-auto border-2 rounded-lg shadow-lg p-4 ${getBgColor()}`}
        >
          <div className="flex items-start gap-4">
            {/* Icon */}
            <div className="flex-shrink-0 mt-0.5">{getIcon()}</div>

            {/* Content */}
            <div className="flex-1">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-semibold text-gray-900 dark:text-white mb-1">
                    {getMessage()}
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {event.type === 'deleted'
                      ? 'El archivo fue eliminado. Puedes recrearlo o cerrar esta página.'
                      : event.type === 'modified'
                      ? 'Puedes recargar los cambios, ignorarlos o ver las diferencias.'
                      : event.type === 'renamed'
                      ? 'Puedes actualizar el nombre en la aplicación o mantener el actual.'
                      : 'Un nuevo archivo ha sido detectado en tu workspace.'}
                  </p>
                </div>

                {/* Close button */}
                <button
                  onClick={onIgnore}
                  className="flex-shrink-0 p-1 hover:bg-black/5 dark:hover:bg-white/5 rounded transition-colors"
                  aria-label="Cerrar notificación"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Actions */}
              <div className="flex flex-wrap gap-2 mt-3">
                {event.type === 'modified' && (
                  <>
                    <Button onClick={onReload} size="sm" variant="default">
                      <RefreshCw className="w-4 h-4 mr-2" />
                      Recargar
                    </Button>
                    <Button onClick={onViewDiff} size="sm" variant="outline">
                      <FileSearch className="w-4 h-4 mr-2" />
                      Ver diferencias
                    </Button>
                    <Button onClick={onIgnore} size="sm" variant="outline">
                      Ignorar
                    </Button>
                  </>
                )}

                {event.type === 'deleted' && onRecreate && (
                  <>
                    <Button onClick={onRecreate} size="sm" variant="default">
                      Recrear archivo
                    </Button>
                    <Button onClick={onIgnore} size="sm" variant="outline">
                      Cerrar página
                    </Button>
                  </>
                )}

                {event.type === 'renamed' && onUpdateName && (
                  <>
                    <Button
                      onClick={() => {
                        const newName = prompt('Ingresa el nuevo nombre:');
                        if (newName) {
                          onUpdateName(newName);
                        }
                      }}
                      size="sm"
                      variant="default"
                    >
                      Actualizar nombre
                    </Button>
                    <Button onClick={onIgnore} size="sm" variant="outline">
                      Mantener nombre original
                    </Button>
                  </>
                )}

                {event.type === 'created' && (
                  <Button onClick={onIgnore} size="sm" variant="outline">
                    Cerrar
                  </Button>
                )}
              </div>

              {/* Warning for modified files */}
              {event.type === 'modified' && (
                <p className="text-xs text-gray-600 dark:text-gray-400 mt-2">
                  ⚠️ Si ignoras este cambio y guardas, se perderán los cambios externos.
                </p>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};
