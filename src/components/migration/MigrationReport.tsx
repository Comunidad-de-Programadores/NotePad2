import React from 'react';
import type { MigrationResult } from '@/utils/migration';

interface MigrationReportProps {
  result: MigrationResult;
  onClose: () => void;
}

export const MigrationReport: React.FC<MigrationReportProps> = ({ result, onClose }) => {
  const hasErrors = result.errors.length > 0;
  const successRate = result.stats.notesTotal > 0
    ? Math.round((result.stats.notesMigrated / result.stats.notesTotal) * 100)
    : 100;

  return (
    <div className="fixed inset-0 bg-overlay flex items-center justify-center z-50 p-4">
      <div className="bg-card border border-border rounded-lg shadow-lg max-w-2xl w-full p-6 space-y-6 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="text-4xl">
            {result.success ? '✅' : '❌'}
          </div>
          <h2 className="text-2xl font-bold text-foreground">
            {result.success ? 'Migración Completada' : 'Migración Fallida'}
          </h2>
          <p className="text-sm text-muted-foreground">
            {result.success
              ? 'Tus datos han sido migrados exitosamente'
              : 'Ocurrió un error durante la migración'}
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-4">
          <div className="p-4 bg-secondary rounded-lg space-y-1">
            <p className="text-xs text-muted-foreground">Proyectos</p>
            <p className="text-2xl font-bold text-foreground">
              {result.stats.projectsMigrated} / {result.stats.projectsTotal}
            </p>
          </div>
          <div className="p-4 bg-secondary rounded-lg space-y-1">
            <p className="text-xs text-muted-foreground">Notas</p>
            <p className="text-2xl font-bold text-foreground">
              {result.stats.notesMigrated} / {result.stats.notesTotal}
            </p>
          </div>
        </div>

        {/* Success Rate */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Tasa de éxito</span>
            <span className="font-medium text-foreground">{successRate}%</span>
          </div>
          <div className="w-full h-2 bg-secondary rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                successRate === 100 ? 'bg-green-500' : 'bg-yellow-500'
              }`}
              style={{ width: `${successRate}%` }}
            ></div>
          </div>
        </div>

        {/* Backup Info */}
        {result.backupPath && (
          <div className="flex items-start gap-3 p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
            <div className="text-blue-500 mt-0.5">💾</div>
            <div className="flex-1 space-y-1">
              <p className="text-sm font-medium text-blue-500">
                Backup creado
              </p>
              <p className="text-xs text-blue-500/80 font-mono break-all">
                {result.backupPath}
              </p>
            </div>
          </div>
        )}

        {/* Errors */}
        {hasErrors && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-red-500">
                Errores encontrados ({result.errors.length})
              </p>
            </div>
            <div className="max-h-60 overflow-y-auto space-y-2 border border-border rounded-lg p-3">
              {result.errors.map((error, index) => (
                <div
                  key={index}
                  className="p-3 bg-red-500/10 border border-red-500/20 rounded space-y-1"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-medium text-red-500">
                      {error.name}
                    </p>
                    <span className="text-xs text-red-500/60 uppercase">
                      {error.type}
                    </span>
                  </div>
                  <p className="text-xs text-red-500/80">{error.error}</p>
                  <p className="text-xs text-red-500/60 font-mono">{error.id}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Next Steps */}
        {result.success && (
          <div className="flex items-start gap-3 p-3 bg-green-500/10 border border-green-500/20 rounded-lg">
            <div className="text-green-500 mt-0.5">✨</div>
            <div className="flex-1 space-y-1">
              <p className="text-sm font-medium text-green-500">
                ¡Todo listo!
              </p>
              <p className="text-xs text-green-500/80">
                Tus datos ahora están almacenados como archivos en tu workspace.
                Puedes empezar a trabajar con tus proyectos y notas.
              </p>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2 text-sm font-medium bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
          >
            Continuar
          </button>
        </div>
      </div>
    </div>
  );
};
