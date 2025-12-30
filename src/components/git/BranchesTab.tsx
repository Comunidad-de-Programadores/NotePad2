/**
 * HU-067/069/094: Git Control Panel - Branches Tab
 * Complete branch management with creation, switching, deletion, and merging
 */

import { useState, useEffect } from 'react';
import { useGit } from '@/hooks/useGit';
import { useToast } from '@/contexts/ToastProvider';
import {
  GitBranch,
  Check,
  Loader2,
  AlertCircle,
  GitFork,
  Plus,
  Trash2,
  GitMerge,
  ArrowRightLeft,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { CreateBranchModal } from './CreateBranchModal';
import { MergeBranchModal } from './MergeBranchModal';
import { DeleteBranchConfirmModal } from './DeleteBranchConfirmModal';
import { BranchComparisonModal } from './BranchComparisonModal';

export function BranchesTab() {
  const { addToast } = useToast();
  const {
    status,
    config,
    isLoading,
    isRepo,
    branches,
    listBranches,
    switchBranch,
    deleteBranch,
    checkUncommittedChanges,
    refresh,
  } = useGit();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showMergeModal, setShowMergeModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showComparisonModal, setShowComparisonModal] = useState(false);
  const [selectedBranch, setSelectedBranch] = useState<string | null>(null);
  const [branchToDelete, setBranchToDelete] = useState<string | null>(null);
  const [isOperating, setIsOperating] = useState(false);

  const currentBranch = status?.branch || config?.currentBranch || 'main';
  const hasRemote = !!config?.remoteUrl;

  // Load branches when component mounts or repo status changes
  useEffect(() => {
    if (isRepo && !isLoading) {
      listBranches(true); // include remote branches
    }
  }, [isRepo, isLoading, listBranches]);

  // Handler for switching branches
  const handleSwitchBranch = async (branchName: string) => {
    if (isOperating) return;

    try {
      const hasChanges = await checkUncommittedChanges();

      if (hasChanges) {
        const shouldStash = confirm(
          'Tienes cambios sin commit. ¿Deseas guardarlos en stash antes de cambiar de rama?'
        );
        if (!shouldStash) return;
      }

      setIsOperating(true);

      const result = await switchBranch({ branchName, stash: hasChanges });

      if (result.success) {
        addToast({
          title: 'Rama cambiada',
          description: `Ahora estás en la rama "${branchName}"`,
          type: 'success',
        });
        await refresh();
      } else {
        addToast({
          title: 'Error al cambiar de rama',
          description: result.error || 'Error desconocido',
          type: 'error',
        });
      }
    } catch (error) {
      addToast({
        title: 'Error al cambiar de rama',
        description: error instanceof Error ? error.message : 'Error desconocido',
        type: 'error',
      });
    } finally {
      setIsOperating(false);
    }
  };

  // Handler for deleting branches
  const handleDeleteBranch = (branchName: string) => {
    // TODO: Check if has unmerged commits (backend check)
    // For now, we'll assume hasUnmergedCommits = false
    setBranchToDelete(branchName);
    setShowDeleteModal(true);
  };

  const confirmDeleteBranch = async (force: boolean) => {
    if (!branchToDelete || isOperating) return;

    setIsOperating(true);
    try {
      const result = await deleteBranch({ branchName: branchToDelete, force });

      if (result.success) {
        addToast({
          title: 'Rama eliminada',
          description: `La rama "${branchToDelete}" fue eliminada exitosamente`,
          type: 'success',
        });
        setShowDeleteModal(false);
        setBranchToDelete(null);
        await refresh();
      } else {
        addToast({
          title: 'Error al eliminar rama',
          description: result.error || 'Error desconocido',
          type: 'error',
        });
      }
    } catch (error) {
      addToast({
        title: 'Error al eliminar rama',
        description: error instanceof Error ? error.message : 'Error desconocido',
        type: 'error',
      });
    } finally {
      setIsOperating(false);
    }
  };

  // Handler for merging branches
  const handleMergeBranch = (branchName: string) => {
    setSelectedBranch(branchName);
    setShowMergeModal(true);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto flex flex-col">
      <div className="flex-1 p-4 space-y-4">
        {/* Current branch */}
        <div>
          <h3 className="text-sm font-medium mb-3 flex items-center gap-2">
            <GitBranch className="w-4 h-4" />
            Rama actual
          </h3>
          <div className="p-3 rounded-lg border-2 border-accent bg-accent/10">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Check className="w-4 h-4 text-accent" />
                <span className="font-medium">{currentBranch}</span>
              </div>
              <span className="text-xs px-2 py-1 bg-accent/20 rounded font-medium">ACTUAL</span>
            </div>
            <div className="flex items-center gap-4 text-xs text-muted-foreground mb-3">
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
                <span className="text-green-600 dark:text-green-400">✓ Sincronizado</span>
              )}
            </div>

            {/* Quick actions for current branch */}
            <div className="flex gap-2">
              <button
                onClick={() => setShowMergeModal(true)}
                disabled={isOperating || branches.length <= 1}
                className={cn(
                  'flex-1 px-3 py-1.5 text-xs rounded-md border border-accent/30',
                  'hover:bg-accent/20 transition-colors',
                  'flex items-center justify-center gap-1.5',
                  'disabled:opacity-50 disabled:cursor-not-allowed'
                )}
              >
                <GitMerge className="w-3.5 h-3.5" />
                <span>Fusionar aquí</span>
              </button>
              <button
                onClick={() => setShowComparisonModal(true)}
                disabled={isOperating || branches.length <= 1}
                className={cn(
                  'flex-1 px-3 py-1.5 text-xs rounded-md border border-accent/30',
                  'hover:bg-accent/20 transition-colors',
                  'flex items-center justify-center gap-1.5',
                  'disabled:opacity-50 disabled:cursor-not-allowed'
                )}
              >
                <GitFork className="w-3.5 h-3.5" />
                <span>Comparar</span>
              </button>
            </div>
          </div>
        </div>

        {/* All branches list */}
        {branches.length > 0 && (
          <div>
            <h3 className="text-sm font-medium mb-3 flex items-center gap-2">
              <GitFork className="w-4 h-4" />
              Todas las ramas ({branches.length})
            </h3>
            <div className="space-y-2">
              {branches
                .filter((b) => !b.current)
                .map((branch) => (
                  <div
                    key={branch.name}
                    className="p-3 rounded-lg border border-border hover:bg-accent/5 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{branch.name}</p>
                        {branch.lastCommit && (
                          <p className="text-xs text-muted-foreground mt-1 line-clamp-1">
                            {branch.lastCommit.message}
                          </p>
                        )}
                      </div>
                      <div className="flex gap-1 flex-shrink-0">
                        <button
                          onClick={() => handleSwitchBranch(branch.name)}
                          disabled={isOperating}
                          title="Cambiar a esta rama"
                          className={cn(
                            'p-1.5 text-xs rounded hover:bg-blue-500/10',
                            'text-blue-600 dark:text-blue-400',
                            'disabled:opacity-50 disabled:cursor-not-allowed'
                          )}
                        >
                          <ArrowRightLeft className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleMergeBranch(branch.name)}
                          disabled={isOperating}
                          title="Fusionar esta rama"
                          className={cn(
                            'p-1.5 text-xs rounded hover:bg-purple-500/10',
                            'text-purple-600 dark:text-purple-400',
                            'disabled:opacity-50 disabled:cursor-not-allowed'
                          )}
                        >
                          <GitMerge className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteBranch(branch.name)}
                          disabled={isOperating}
                          title="Eliminar esta rama"
                          className={cn(
                            'p-1.5 text-xs rounded hover:bg-red-500/10',
                            'text-red-600 dark:text-red-400',
                            'disabled:opacity-50 disabled:cursor-not-allowed'
                          )}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}

              {branches.filter((b) => !b.current).length === 0 && (
                <div className="p-6 text-center text-sm text-muted-foreground">
                  <GitBranch className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p>Solo existe la rama actual</p>
                  <p className="text-xs mt-1">Crea una nueva rama para comenzar</p>
                </div>
              )}
            </div>
          </div>
        )}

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
                    Puedes agregar uno en la pestaña Remote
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
      </div>

      {/* Footer with main action buttons */}
      <div className="p-4 border-t border-border space-y-2 bg-background">
        <button
          onClick={() => setShowCreateModal(true)}
          disabled={!isRepo || isOperating}
          className={cn(
            'w-full px-4 py-2 rounded-md transition-colors',
            'bg-accent text-white hover:bg-accent/90',
            'flex items-center justify-center gap-2',
            'disabled:opacity-50 disabled:cursor-not-allowed'
          )}
        >
          <Plus className="w-4 h-4" />
          <span>Nueva Rama</span>
        </button>
        <button
          onClick={() => setShowComparisonModal(true)}
          disabled={!isRepo || isOperating || branches.length <= 1}
          className={cn(
            'w-full px-4 py-2 rounded-md transition-colors',
            'border border-border hover:bg-accent/10',
            'flex items-center justify-center gap-2',
            'disabled:opacity-50 disabled:cursor-not-allowed'
          )}
        >
          <GitFork className="w-4 h-4" />
          <span>Comparar Ramas</span>
        </button>
      </div>

      {/* Modals */}
      <CreateBranchModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSuccess={() => {
          setShowCreateModal(false);
          refresh();
        }}
        currentBranch={currentBranch}
        branches={branches}
      />

      <MergeBranchModal
        isOpen={showMergeModal}
        onClose={() => {
          setShowMergeModal(false);
          setSelectedBranch(null);
        }}
        onSuccess={() => {
          setShowMergeModal(false);
          setSelectedBranch(null);
          refresh();
        }}
        currentBranch={currentBranch}
        branches={branches}
        selectedBranch={selectedBranch}
      />

      <DeleteBranchConfirmModal
        isOpen={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setBranchToDelete(null);
        }}
        onConfirm={confirmDeleteBranch}
        branchName={branchToDelete || ''}
        hasUnmergedCommits={false} // TODO: Implement backend check
        isDeleting={isOperating}
      />

      <BranchComparisonModal
        isOpen={showComparisonModal}
        onClose={() => setShowComparisonModal(false)}
        projectPath={config?.projectPath || ''}
        branches={branches.map((b) => b.name)}
        currentBranch={currentBranch}
        onMerge={(from) => {
          setSelectedBranch(from);
          setShowComparisonModal(false);
          setShowMergeModal(true);
        }}
      />
    </div>
  );
}
