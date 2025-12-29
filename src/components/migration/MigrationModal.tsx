import React, { useState } from 'react';
import { MigrationProgress } from './MigrationProgress';
import { MigrationReport } from './MigrationReport';
import { migrateToFileSystem, type MigrationProgress as MigrationProgressType, type MigrationResult } from '@/utils/migration';

interface MigrationModalProps {
  onComplete: (result: MigrationResult) => void;
  onCancel?: () => void;
}

export const MigrationModal: React.FC<MigrationModalProps> = ({ onComplete, onCancel }) => {
  const [isStarted, setIsStarted] = useState(false);
  const [progress, setProgress] = useState<MigrationProgressType | null>(null);
  const [result, setResult] = useState<MigrationResult | null>(null);

  const handleStart = async () => {
    setIsStarted(true);

    const migrationResult = await migrateToFileSystem((progressUpdate) => {
      setProgress(progressUpdate);
    });

    setResult(migrationResult);
  };

  const handleComplete = () => {
    if (result) {
      onComplete(result);
    }
  };

  if (result) {
    return <MigrationReport result={result} onClose={handleComplete} />;
  }

  if (isStarted && progress) {
    return <MigrationProgress progress={progress} />;
  }

  return (
    <div className="fixed inset-0 bg-overlay flex items-center justify-center z-50 p-4">
      <div className="bg-card border border-border rounded-lg shadow-lg max-w-lg w-full p-6 space-y-6">
        {/* Header */}
        <div className="space-y-2">
          <h2 className="text-2xl font-bold text-foreground">
            Migración de Datos
          </h2>
          <p className="text-sm text-muted-foreground">
            Se ha detectado que tienes datos almacenados localmente. Para aprovechar
            el nuevo sistema de archivos, necesitamos migrar tus datos.
          </p>
        </div>

        {/* Info */}
        <div className="space-y-3">
          <div className="flex items-start gap-3 p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
            <div className="text-blue-500 mt-0.5">ℹ️</div>
            <div className="flex-1 space-y-1">
              <p className="text-sm font-medium text-blue-500">
                ¿Qué sucederá?
              </p>
              <ul className="text-xs text-blue-500/80 space-y-1 list-disc list-inside">
                <li>Se creará un backup de tus datos actuales</li>
                <li>Todos tus proyectos y notas se guardarán como archivos</li>
                <li>Podrás editar tus notas con otros editores</li>
                <li>El proceso puede tardar unos minutos</li>
              </ul>
            </div>
          </div>

          <div className="flex items-start gap-3 p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
            <div className="text-yellow-500 mt-0.5">⚠️</div>
            <div className="flex-1 space-y-1">
              <p className="text-sm font-medium text-yellow-500">
                Importante
              </p>
              <p className="text-xs text-yellow-500/80">
                No cierres la aplicación durante el proceso de migración.
                Se creará un backup automático antes de iniciar.
              </p>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3 justify-end">
          {onCancel && (
            <button
              onClick={onCancel}
              className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              Cancelar
            </button>
          )}
          <button
            onClick={handleStart}
            className="px-4 py-2 text-sm font-medium bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
          >
            Iniciar Migración
          </button>
        </div>
      </div>
    </div>
  );
};
