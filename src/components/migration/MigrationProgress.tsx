import React from 'react';
import type { MigrationProgress as MigrationProgressType } from '@/utils/migration';

interface MigrationProgressProps {
  progress: MigrationProgressType;
}

const phaseLabels: Record<MigrationProgressType['phase'], string> = {
  preparing: 'Preparando migración',
  backup: 'Creando backup',
  projects: 'Migrando proyectos',
  notes: 'Migrando notas',
  templates: 'Migrando plantillas',
  cleanup: 'Finalizando',
  completed: 'Completado',
  error: 'Error',
};

const phaseIcons: Record<MigrationProgressType['phase'], string> = {
  preparing: '⚙️',
  backup: '💾',
  projects: '📁',
  notes: '📝',
  templates: '📄',
  cleanup: '✨',
  completed: '✅',
  error: '❌',
};

export const MigrationProgress: React.FC<MigrationProgressProps> = ({ progress }) => {
  const percentage = Math.round((progress.current / progress.total) * 100);
  const hasErrors = progress.errors.length > 0;

  return (
    <div className="fixed inset-0 bg-overlay flex items-center justify-center z-50 p-4">
      <div className="bg-card border border-border rounded-lg shadow-lg max-w-lg w-full p-6 space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="text-4xl">{phaseIcons[progress.phase]}</div>
          <h2 className="text-xl font-bold text-foreground">
            {phaseLabels[progress.phase]}
          </h2>
          <p className="text-sm text-muted-foreground">
            {progress.message}
          </p>
        </div>

        {/* Progress Bar */}
        <div className="space-y-2">
          <div className="w-full h-3 bg-secondary rounded-full overflow-hidden">
            <div
              className="h-full bg-primary transition-all duration-300 ease-out"
              style={{ width: `${percentage}%` }}
            ></div>
          </div>
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>{percentage}%</span>
            <span>{progress.current} / {progress.total}</span>
          </div>
        </div>

        {/* Errors */}
        {hasErrors && (
          <div className="max-h-40 overflow-y-auto space-y-2">
            <p className="text-sm font-medium text-red-500">
              Errores encontrados ({progress.errors.length})
            </p>
            <div className="space-y-1">
              {progress.errors.slice(0, 5).map((error, index) => (
                <div
                  key={index}
                  className="p-2 bg-red-500/10 border border-red-500/20 rounded text-xs"
                >
                  <p className="font-medium text-red-500">{error.name}</p>
                  <p className="text-red-500/80">{error.error}</p>
                </div>
              ))}
              {progress.errors.length > 5 && (
                <p className="text-xs text-muted-foreground text-center">
                  ... y {progress.errors.length - 5} más
                </p>
              )}
            </div>
          </div>
        )}

        {/* Warning */}
        <div className="flex items-start gap-3 p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
          <div className="text-yellow-500 mt-0.5">⚠️</div>
          <p className="text-xs text-yellow-500/80">
            No cierres la aplicación durante el proceso de migración
          </p>
        </div>
      </div>
    </div>
  );
};
