/**
 * HU-067/094: Git Control Panel - Branches Tab
 * Shows current branch and branch information with comparison capability
 */

import { useGit } from '@/hooks/useGit';
import { GitBranch, Check, Loader2, AlertCircle, GitFork } from 'lucide-react';
// Note: BranchComparisonModal available for future integration

export function BranchesTab() {
  const { status, config, isLoading } = useGit();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const currentBranch = status?.branch || config?.currentBranch || 'main';
  const hasRemote = !!config?.remoteUrl;

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="p-4 space-y-4">
        {/* Current branch */}
        <div>
          <h3 className="text-sm font-medium mb-3 flex items-center gap-2">
            <GitBranch className="w-4 h-4" />
            Rama actual
          </h3>
          <div className="p-3 rounded-lg border-2 border-accent bg-accent/10">
            <div className="flex items-center gap-2">
              <Check className="w-4 h-4 text-accent" />
              <span className="font-medium">{currentBranch}</span>
            </div>
            <div className="mt-2 flex items-center gap-4 text-xs text-muted-foreground">
              {status?.ahead ? (
                <span className="flex items-center gap-1">
                  <span className="text-green-600 dark:text-green-400">↑ {status.ahead}</span>
                  <span>adelante</span>
                </span>
              ) : null}
              {status?.behind ? (
                <span className="flex items-center gap-1">
                  <span className="text-orange-600 dark:text-orange-400">↓ {status.behind}</span>
                  <span>atrás</span>
                </span>
              ) : null}
              {!status?.ahead && !status?.behind && (
                <span className="text-green-600 dark:text-green-400">
                  ✓ Sincronizado
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Remote info */}
        <div>
          <h3 className="text-sm font-medium mb-3 flex items-center gap-2">
            <GitFork className="w-4 h-4" />
            Repositorio remoto
          </h3>
          {hasRemote ? (
            <div className="p-3 rounded-lg border border-border bg-accent/5">
              <div className="flex items-start gap-2">
                <Check className="w-4 h-4 text-green-600 dark:text-green-400 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium mb-1">origin</p>
                  <p className="text-xs text-muted-foreground break-all">
                    {config?.remoteUrl}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-3 rounded-lg border border-dashed border-border bg-accent/5">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-muted-foreground mt-0.5" />
                <div className="flex-1">
                  <p className="text-xs text-muted-foreground">
                    No hay repositorio remoto configurado
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Puedes agregar uno para sincronizar cambios
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* User config */}
        {config && (config.userName || config.userEmail) && (
          <div>
            <h3 className="text-sm font-medium mb-3">Configuración</h3>
            <div className="p-3 rounded-lg border border-border bg-accent/5 space-y-2">
              {config.userName && (
                <div>
                  <p className="text-xs text-muted-foreground">Nombre</p>
                  <p className="text-sm">{config.userName}</p>
                </div>
              )}
              {config.userEmail && (
                <div>
                  <p className="text-xs text-muted-foreground">Email</p>
                  <p className="text-sm">{config.userEmail}</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Info box */}
        <div className="mt-6 p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
          <p className="text-xs text-blue-600 dark:text-blue-400">
            💡 Las funciones de gestión de ramas (crear, cambiar, fusionar) estarán disponibles próximamente
          </p>
        </div>
      </div>
    </div>
  );
}
