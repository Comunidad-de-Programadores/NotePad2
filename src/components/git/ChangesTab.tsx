/**
 * HU-067/091: Git Control Panel - Changes Tab
 * Shows modified, untracked, and deleted files with staging actions and discard functionality
 */

import { useState, useEffect, useMemo } from 'react';
import { useGit } from '@/hooks/useGit';
import { useToast } from '@/contexts/ToastProvider';
import { useWorkspace } from '@/contexts/WorkspaceProvider';
import { useNotesStore } from '@/store/useNotesStore';
import {
  FileEdit,
  FilePlus,
  FileX,
  Check,
  X as XIcon,
  GitCommit,
  Loader2,
  AlertTriangle,
  Trash2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { CommitDialog } from './CommitDialog';
import { StashList } from './StashList';

interface ChangedFile {
  path: string;
  status: 'modified' | 'added' | 'deleted' | 'renamed' | 'untracked';
  staged: boolean;
}

export function ChangesTab() {
  const { status, isLoading, commit, refresh } = useGit();
  const { addToast } = useToast();
  const { workspacePath } = useWorkspace();
  const selectedProjectId = useNotesStore((state) => state.selectedProjectId);

  const [showCommitDialog, setShowCommitDialog] = useState(false);
  const [isCommitting, setIsCommitting] = useState(false);
  const [changedFiles, setChangedFiles] = useState<ChangedFile[]>([]);
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [discardingFile, setDiscardingFile] = useState<string | null>(null);

  const projectPath = useMemo(() => {
    if (!workspacePath || !selectedProjectId) return null;
    return `${workspacePath}/Proyectos/${selectedProjectId}`;
  }, [workspacePath, selectedProjectId]);

  // Load changed files
  useEffect(() => {
    if (projectPath && status?.isRepo) {
      loadChangedFiles();
    }
  }, [projectPath, status]);

  const loadChangedFiles = async () => {
    if (!projectPath) return;
    setLoadingFiles(true);
    try {
      const result = await window.electronAPI?.git.getChangedFiles(projectPath);
      if (result?.success && result.data) {
        setChangedFiles(result.data);
      }
    } catch (error) {
      console.error('Error loading changed files:', error);
    } finally {
      setLoadingFiles(false);
    }
  };

  const totalChanges = changedFiles.length;
  const hasChanges = totalChanges > 0;

  const handleCommit = async (message: string) => {
    setIsCommitting(true);
    try {
      if (!projectPath) {
        throw new Error('No project path');
      }
      const result = await commit(message);

      if (result && result.success) {
        addToast({
          title: 'Commit exitoso',
          description: 'Los cambios han sido guardados correctamente',
          type: 'success',
        });
        setShowCommitDialog(false);
        await refresh();
        await loadChangedFiles();
      } else {
        addToast({
          title: 'Error al hacer commit',
          description: result?.error || 'No se pudo completar el commit',
          type: 'error',
        });
      }
    } catch (error) {
      addToast({
        title: 'Error',
        description: 'Ocurrió un error inesperado',
        type: 'error',
      });
    } finally {
      setIsCommitting(false);
    }
  };

  const handleDiscardFile = async (filePath: string) => {
    if (!projectPath) return;

    // Confirmation dialog
    const confirmed = confirm(
      `¿Estás seguro de que quieres descartar los cambios en "${filePath}"?\n\nEsta acción no se puede deshacer.`
    );

    if (!confirmed) return;

    setDiscardingFile(filePath);
    try {
      const result = await window.electronAPI?.git.discardChanges(projectPath, [filePath]);

      if (result && result.success) {
        addToast({
          title: 'Cambios descartados',
          description: `Los cambios en ${filePath} han sido descartados`,
          type: 'success',
        });
        await refresh();
        await loadChangedFiles();
      } else {
        addToast({
          title: 'Error',
          description: result?.error || 'No se pudieron descartar los cambios',
          type: 'error',
        });
      }
    } catch (error) {
      addToast({
        title: 'Error',
        description: 'Ocurrió un error al descartar los cambios',
        type: 'error',
      });
    } finally {
      setDiscardingFile(null);
    }
  };

  const handleDiscardAll = async () => {
    if (!projectPath || !hasChanges) return;

    // Confirmation dialog
    const confirmed = confirm(
      `¿Estás seguro de que quieres descartar TODOS los cambios (${totalChanges} archivos)?\n\nEsta acción no se puede deshacer.`
    );

    if (!confirmed) return;

    setDiscardingFile('__all__');
    try {
      const result = await window.electronAPI?.git.discardChanges(projectPath);

      if (result && result.success) {
        addToast({
          title: 'Todos los cambios descartados',
          description: 'Todos los cambios han sido descartados',
          type: 'success',
        });
        await refresh();
        await loadChangedFiles();
      } else {
        addToast({
          title: 'Error',
          description: result?.error || 'No se pudieron descartar los cambios',
          type: 'error',
        });
      }
    } catch (error) {
      addToast({
        title: 'Error',
        description: 'Ocurrió un error al descartar los cambios',
        type: 'error',
      });
    } finally {
      setDiscardingFile(null);
    }
  };

  const getStatusIcon = (status: ChangedFile['status']) => {
    switch (status) {
      case 'modified':
        return <FileEdit className="w-4 h-4 text-orange-600 dark:text-orange-400" />;
      case 'added':
      case 'untracked':
        return <FilePlus className="w-4 h-4 text-green-600 dark:text-green-400" />;
      case 'deleted':
        return <FileX className="w-4 h-4 text-red-600 dark:text-red-400" />;
      case 'renamed':
        return <FileEdit className="w-4 h-4 text-blue-600 dark:text-blue-400" />;
      default:
        return <FileEdit className="w-4 h-4 text-muted-foreground" />;
    }
  };

  const getStatusLabel = (status: ChangedFile['status']) => {
    switch (status) {
      case 'modified':
        return 'Modificado';
      case 'added':
        return 'Agregado';
      case 'untracked':
        return 'Nuevo';
      case 'deleted':
        return 'Eliminado';
      case 'renamed':
        return 'Renombrado';
      default:
        return status;
    }
  };

  if (isLoading || loadingFiles) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!hasChanges) {
    return (
      <div className="flex flex-col items-center justify-center py-12 px-6">
        <Check className="w-12 h-12 text-green-600 dark:text-green-400 mb-4" />
        <p className="text-sm font-medium text-muted-foreground mb-1">
          No hay cambios
        </p>
        <p className="text-xs text-muted-foreground text-center">
          Todos los cambios están guardados
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-4 py-3 border-b border-border">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium">
            {totalChanges} {totalChanges === 1 ? 'archivo modificado' : 'archivos modificados'}
          </p>
        </div>
      </div>

      {/* Changes list */}
      <div className="flex-1 overflow-y-auto">
        <div className="p-2 space-y-1">
          {changedFiles.map((file) => (
            <div
              key={file.path}
              className={cn(
                'group flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-accent/20 transition-colors',
                file.staged && 'bg-accent/10'
              )}
            >
              {/* Status icon */}
              <div className="flex-shrink-0">
                {getStatusIcon(file.status)}
              </div>

              {/* File info */}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{file.path}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-xs text-muted-foreground">
                    {getStatusLabel(file.status)}
                  </span>
                  {file.staged && (
                    <span className="px-1.5 py-0.5 text-[10px] rounded bg-accent/20 text-accent font-medium">
                      Staged
                    </span>
                  )}
                </div>
              </div>

              {/* Discard button */}
              <button
                onClick={() => handleDiscardFile(file.path)}
                disabled={discardingFile === file.path || discardingFile === '__all__'}
                className={cn(
                  'flex-shrink-0 p-1.5 rounded opacity-0 group-hover:opacity-100 transition-opacity',
                  'hover:bg-red-500/10 text-red-600 dark:text-red-400',
                  'disabled:opacity-50 disabled:cursor-not-allowed'
                )}
                title="Descartar cambios"
              >
                {discardingFile === file.path ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Trash2 className="w-4 h-4" />
                )}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Conflicts */}
      {status?.conflicts && status.conflicts > 0 ? (
        <div className="px-4 py-3 border-t border-border bg-red-500/5">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-600 dark:text-red-400" />
            <p className="text-sm text-red-600 dark:text-red-400 font-medium">
              {status.conflicts} {status.conflicts === 1 ? 'conflicto' : 'conflictos'} por resolver
            </p>
          </div>
        </div>
      ) : null}

      {/* HU-095: Stash List */}
      {projectPath && (
        <div className="border-t border-border pt-3">
          <StashList projectPath={projectPath} onRefresh={() => { refresh(); loadChangedFiles(); }} />
        </div>
      )}

      {/* Action buttons */}
      <div className="p-4 border-t border-border space-y-2">
        <button
          onClick={() => setShowCommitDialog(true)}
          disabled={!hasChanges || isCommitting || discardingFile !== null}
          className={cn(
            'w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg font-medium transition-colors',
            'bg-accent text-accent-foreground hover:bg-accent/80',
            'disabled:opacity-50 disabled:cursor-not-allowed'
          )}
        >
          {isCommitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Guardando...
            </>
          ) : (
            <>
              <GitCommit className="w-4 h-4" />
              Commit All Changes
            </>
          )}
        </button>

        <button
          onClick={handleDiscardAll}
          disabled={!hasChanges || isCommitting || discardingFile !== null}
          className={cn(
            'w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors',
            'border border-red-500/20 hover:bg-red-500/10 text-red-600 dark:text-red-400',
            'disabled:opacity-50 disabled:cursor-not-allowed'
          )}
        >
          {discardingFile === '__all__' ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Descartando...
            </>
          ) : (
            <>
              <XIcon className="w-4 h-4" />
              Discard All Changes
            </>
          )}
        </button>
      </div>

      {/* Commit Dialog */}
      {showCommitDialog && (
        <CommitDialog
          onClose={() => setShowCommitDialog(false)}
          onCommit={handleCommit}
          isCommitting={isCommitting}
        />
      )}
    </div>
  );
}
