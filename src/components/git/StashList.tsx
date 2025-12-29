/**
 * HU-095: Git Stash List UI
 * Shows list of stashes with apply, pop, and drop actions
 */

import { useState, useEffect } from 'react';
import { Archive, Clock, Loader2, Play, Trash2, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useToast } from '@/contexts/ToastProvider';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';

interface StashEntry {
  index: number;
  message: string;
  branch: string;
  timestamp: Date;
}

interface StashListProps {
  projectPath: string;
  onRefresh?: () => void;
}

export function StashList({ projectPath, onRefresh }: StashListProps) {
  const { addToast } = useToast();
  const [stashes, setStashes] = useState<StashEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [actionInProgress, setActionInProgress] = useState<number | null>(null);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [stashMessage, setStashMessage] = useState('');

  useEffect(() => {
    loadStashes();
  }, [projectPath]);

  const loadStashes = async () => {
    setLoading(true);
    try {
      const result = await window.electronAPI?.git.getStashes(projectPath);
      if (result?.success && result.data) {
        setStashes(result.data);
      }
    } catch (error) {
      console.error('Error loading stashes:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleApply = async (index: number, pop: boolean = false) => {
    setActionInProgress(index);
    try {
      const result = await window.electronAPI?.git.applyStashByIndex(projectPath, index, pop);

      if (result?.success) {
        addToast({
          title: pop ? 'Stash aplicado y eliminado' : 'Stash aplicado',
          description: `El stash ha sido ${pop ? 'aplicado y eliminado' : 'aplicado'} correctamente`,
          type: 'success',
        });
        await loadStashes();
        onRefresh?.();
      } else {
        addToast({
          title: 'Error',
          description: result?.error || 'No se pudo aplicar el stash',
          type: 'error',
        });
      }
    } catch (error) {
      addToast({
        title: 'Error',
        description: 'Ocurrió un error al aplicar el stash',
        type: 'error',
      });
    } finally {
      setActionInProgress(null);
    }
  };

  const handleDrop = async (index: number) => {
    const confirmed = confirm('¿Estás seguro de que quieres eliminar este stash?');
    if (!confirmed) return;

    setActionInProgress(index);
    try {
      const result = await window.electronAPI?.git.dropStash(projectPath, index);

      if (result?.success) {
        addToast({
          title: 'Stash eliminado',
          description: 'El stash ha sido eliminado',
          type: 'success',
        });
        await loadStashes();
      } else {
        addToast({
          title: 'Error',
          description: result?.error || 'No se pudo eliminar el stash',
          type: 'error',
        });
      }
    } catch (error) {
      addToast({
        title: 'Error',
        description: 'Ocurrió un error al eliminar el stash',
        type: 'error',
      });
    } finally {
      setActionInProgress(null);
    }
  };

  const handleCreate = async () => {
    if (!stashMessage.trim()) {
      addToast({
        title: 'Error',
        description: 'Por favor ingresa un mensaje para el stash',
        type: 'error',
      });
      return;
    }

    try {
      const result = await window.electronAPI?.git.createStash(projectPath, stashMessage);

      if (result?.success) {
        addToast({
          title: 'Stash creado',
          description: 'Los cambios han sido guardados en stash',
          type: 'success',
        });
        setStashMessage('');
        setShowCreateDialog(false);
        await loadStashes();
        onRefresh?.();
      } else {
        addToast({
          title: 'Error',
          description: result?.error || 'No se pudo crear el stash',
          type: 'error',
        });
      }
    } catch (error) {
      addToast({
        title: 'Error',
        description: 'Ocurrió un error al crear el stash',
        type: 'error',
      });
    }
  };

  if (loading && stashes.length === 0) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between px-4">
        <div className="flex items-center gap-2">
          <Archive className="w-4 h-4 text-muted-foreground" />
          <h3 className="text-sm font-semibold">Stashes</h3>
          <span className="px-1.5 py-0.5 text-xs rounded bg-accent/20 text-accent">
            {stashes.length}
          </span>
        </div>
        <button
          onClick={() => setShowCreateDialog(true)}
          className="p-1.5 hover:bg-accent/50 rounded transition-colors"
          title="Crear nuevo stash"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      {/* Stash list */}
      {stashes.length > 0 ? (
        <div className="space-y-2 px-4">
          {stashes.map((stash) => (
            <div
              key={stash.index}
              className="p-3 bg-accent/5 rounded-lg border border-border"
            >
              <div className="flex items-start gap-3">
                <Archive className="w-4 h-4 text-accent mt-0.5 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{stash.message}</p>
                  <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                    <span className="truncate">{stash.branch}</span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {formatDistanceToNow(new Date(stash.timestamp), {
                        addSuffix: true,
                        locale: es,
                      })}
                    </span>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2 mt-3">
                <button
                  onClick={() => handleApply(stash.index, false)}
                  disabled={actionInProgress !== null}
                  className={cn(
                    'flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition-colors',
                    'bg-accent/20 hover:bg-accent/30 text-accent',
                    'disabled:opacity-50 disabled:cursor-not-allowed'
                  )}
                  title="Aplicar sin eliminar"
                >
                  {actionInProgress === stash.index ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Play className="w-3 h-3" />
                  )}
                  Apply
                </button>
                <button
                  onClick={() => handleApply(stash.index, true)}
                  disabled={actionInProgress !== null}
                  className={cn(
                    'flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition-colors',
                    'bg-green-500/20 hover:bg-green-500/30 text-green-600 dark:text-green-400',
                    'disabled:opacity-50 disabled:cursor-not-allowed'
                  )}
                  title="Aplicar y eliminar"
                >
                  {actionInProgress === stash.index ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Play className="w-3 h-3" />
                  )}
                  Pop
                </button>
                <button
                  onClick={() => handleDrop(stash.index)}
                  disabled={actionInProgress !== null}
                  className={cn(
                    'px-3 py-1.5 rounded text-xs font-medium transition-colors',
                    'bg-red-500/20 hover:bg-red-500/30 text-red-600 dark:text-red-400',
                    'disabled:opacity-50 disabled:cursor-not-allowed'
                  )}
                  title="Eliminar"
                >
                  {actionInProgress === stash.index ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Trash2 className="w-3 h-3" />
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-center py-6 text-sm text-muted-foreground px-4">
          No hay stashes guardados
        </p>
      )}

      {/* Create stash dialog */}
      {showCreateDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-overlay backdrop-blur-sm">
          <div className="w-full max-w-md mx-4 bg-background border border-border rounded-lg shadow-lg p-6">
            <h3 className="text-lg font-semibold mb-4">Crear Stash</h3>
            <input
              type="text"
              value={stashMessage}
              onChange={(e) => setStashMessage(e.target.value)}
              placeholder="Mensaje del stash..."
              className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent mb-4"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCreate();
                if (e.key === 'Escape') setShowCreateDialog(false);
              }}
            />
            <div className="flex items-center justify-end gap-2">
              <button
                onClick={() => setShowCreateDialog(false)}
                className="px-4 py-2 rounded-lg hover:bg-accent/50 transition-colors text-sm font-medium"
              >
                Cancelar
              </button>
              <button
                onClick={handleCreate}
                className="px-4 py-2 rounded-lg bg-accent text-accent-foreground hover:bg-accent/80 transition-colors text-sm font-medium"
              >
                Crear
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
