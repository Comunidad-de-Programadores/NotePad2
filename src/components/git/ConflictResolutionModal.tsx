/**
 * HU-070: Conflict Resolution Modal
 * Visual interface for resolving merge conflicts
 */

import { useState, useEffect } from 'react';
import { X, AlertTriangle, ChevronUp, ChevronDown, Check, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { MergeStatus } from '@/types/git';
import { useGit } from '@/hooks/useGit';
import toast from 'react-hot-toast';

interface ConflictResolutionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onComplete?: () => void;
}

export function ConflictResolutionModal({
  isOpen,
  onClose,
  onComplete,
}: ConflictResolutionModalProps) {
  const git = useGit();
  const [mergeStatus, setMergeStatus] = useState<MergeStatus | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedFileIndex, setSelectedFileIndex] = useState(0);
  const [currentConflictIndex, setCurrentConflictIndex] = useState(0);
  const [commitMessage, setCommitMessage] = useState('');

  useEffect(() => {
    if (isOpen) {
      loadMergeStatus();
    }
  }, [isOpen]);

  const loadMergeStatus = async () => {
    setIsLoading(true);
    try {
      const status = await git.getMergeStatus();
      if (status) {
        setMergeStatus(status);
        // Auto-generate commit message
        const conflictPaths = status.conflictFiles.map((f: { path: string }) => `- ${f.path}`).join('\n');
        setCommitMessage(
          `Merge branch '${status.mergingBranch}'\n\nConflicts resolved:\n${conflictPaths}`
        );
      }
    } catch (error) {
      console.error('Error loading merge status:', error);
      toast.error('Error al cargar conflictos');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResolveConflict = async (resolution: 'current' | 'incoming' | 'both') => {
    if (!mergeStatus) return;

    const file = mergeStatus.conflictFiles[selectedFileIndex];
    if (!file) return;

    setIsLoading(true);
    try {
      await git.resolveConflict(file.path, currentConflictIndex, resolution);

      // Mark file as resolved after resolving all conflicts
      await git.markConflictResolved(file.path);

      // Reload merge status
      await loadMergeStatus();

      toast.success('Conflicto resuelto');

      // Move to next conflict or file
      if (currentConflictIndex < file.conflictMarkers.length - 1) {
        setCurrentConflictIndex(currentConflictIndex + 1);
      } else if (selectedFileIndex < mergeStatus.conflictFiles.length - 1) {
        setSelectedFileIndex(selectedFileIndex + 1);
        setCurrentConflictIndex(0);
      }
    } catch (error) {
      console.error('Error resolving conflict:', error);
      toast.error('Error al resolver conflicto');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCompleteMerge = async () => {
    if (!mergeStatus) return;

    const unresolvedFiles = mergeStatus.conflictFiles.filter((f: { resolved: boolean }) => !f.resolved);
    if (unresolvedFiles.length > 0) {
      toast.error('Aún hay conflictos sin resolver');
      return;
    }

    setIsLoading(true);
    try {
      await git.completeMerge(commitMessage);
      toast.success('Merge completado exitosamente');
      onComplete?.();
      onClose();
    } catch (error) {
      console.error('Error completing merge:', error);
      toast.error('Error al completar merge');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAbortMerge = async () => {
    if (!confirm('¿Estás seguro de que deseas abortar el merge?')) {
      return;
    }

    setIsLoading(true);
    try {
      await git.abortMerge();
      toast.success('Merge abortado');
      onClose();
    } catch (error) {
      console.error('Error aborting merge:', error);
      toast.error('Error al abortar merge');
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen || !mergeStatus) return null;

  const currentFile = mergeStatus.conflictFiles[selectedFileIndex];
  const currentConflict = currentFile?.conflictMarkers[currentConflictIndex];
  const resolvedConflicts = mergeStatus.conflictFiles.filter((f: { resolved: boolean }) => f.resolved).length;

  return (
    <div className="fixed inset-0 bg-overlay flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-6xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b dark:border-gray-700">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-orange-500" />
            <div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                Resolución de Conflictos
              </h2>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Merging {mergeStatus.mergingBranch} into {mergeStatus.currentBranch}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Progress */}
        <div className="p-4 bg-gray-50 dark:bg-gray-900/50 border-b dark:border-gray-700">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">
              {resolvedConflicts} de {mergeStatus.conflictFiles.length} archivos resueltos
            </span>
            <span className="text-sm text-gray-600 dark:text-gray-400">
              Conflicto {currentConflictIndex + 1} de {currentFile?.conflictMarkers.length || 0}
            </span>
          </div>
          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
            <div
              className="bg-green-500 h-2 rounded-full transition-all"
              style={{
                width: `${(resolvedConflicts / mergeStatus.conflictFiles.length) * 100}%`,
              }}
            />
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-auto p-4">
          {isLoading ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-gray-500">Cargando...</div>
            </div>
          ) : currentFile && currentConflict ? (
            <div className="space-y-4">
              {/* File selector */}
              <div className="flex items-center gap-2 overflow-x-auto pb-2">
                {mergeStatus.conflictFiles.map((file, index) => (
                  <button
                    key={file.path}
                    onClick={() => {
                      setSelectedFileIndex(index);
                      setCurrentConflictIndex(0);
                    }}
                    className={cn(
                      'px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors',
                      index === selectedFileIndex
                        ? 'bg-blue-500 text-white'
                        : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                    )}
                  >
                    {file.resolved && <Check className="w-4 h-4 inline mr-1" />}
                    {file.path}
                  </button>
                ))}
              </div>

              {/* Conflict viewer - 3 columns */}
              <div className="grid grid-cols-3 gap-4">
                {/* Current (HEAD) */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-sm text-gray-700 dark:text-gray-300">
                      CURRENT ({currentConflict.currentBranch})
                    </h3>
                    <button
                      onClick={() => handleResolveConflict('current')}
                      className="px-3 py-1 text-xs bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
                      disabled={isLoading}
                    >
                      Use left
                    </button>
                  </div>
                  <pre className="p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg text-sm overflow-x-auto">
                    {currentConflict.currentContent}
                  </pre>
                </div>

                {/* Incoming */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-sm text-gray-700 dark:text-gray-300">
                      INCOMING ({currentConflict.incomingBranch})
                    </h3>
                    <button
                      onClick={() => handleResolveConflict('incoming')}
                      className="px-3 py-1 text-xs bg-green-500 text-white rounded hover:bg-green-600 transition-colors"
                      disabled={isLoading}
                    >
                      Use right
                    </button>
                  </div>
                  <pre className="p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg text-sm overflow-x-auto">
                    {currentConflict.incomingContent}
                  </pre>
                </div>

                {/* Result */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-sm text-gray-700 dark:text-gray-300">
                      RESULT
                    </h3>
                    <button
                      onClick={() => handleResolveConflict('both')}
                      className="px-3 py-1 text-xs bg-purple-500 text-white rounded hover:bg-purple-600 transition-colors"
                      disabled={isLoading}
                    >
                      Use both
                    </button>
                  </div>
                  <div className="p-4 bg-gray-50 dark:bg-gray-900/50 border border-gray-200 dark:border-gray-700 rounded-lg text-sm">
                    <p className="text-gray-500 dark:text-gray-400 italic">
                      Selecciona una opción para resolver el conflicto
                    </p>
                  </div>
                </div>
              </div>

              {/* Navigation */}
              <div className="flex items-center justify-between pt-4 border-t dark:border-gray-700">
                <button
                  onClick={() =>
                    setCurrentConflictIndex(Math.max(0, currentConflictIndex - 1))
                  }
                  disabled={currentConflictIndex === 0}
                  className="flex items-center gap-2 px-4 py-2 bg-gray-100 dark:bg-gray-700 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                >
                  <ChevronUp className="w-4 h-4" />
                  Previous
                </button>
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  Conflict {currentConflictIndex + 1} of{' '}
                  {currentFile.conflictMarkers.length}
                </span>
                <button
                  onClick={() =>
                    setCurrentConflictIndex(
                      Math.min(
                        currentFile.conflictMarkers.length - 1,
                        currentConflictIndex + 1
                      )
                    )
                  }
                  disabled={
                    currentConflictIndex >= currentFile.conflictMarkers.length - 1
                  }
                  className="flex items-center gap-2 px-4 py-2 bg-gray-100 dark:bg-gray-700 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                >
                  Next
                  <ChevronDown className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full gap-4">
              <Check className="w-16 h-16 text-green-500" />
              <p className="text-lg font-medium">Todos los conflictos resueltos</p>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Puedes completar el merge ahora
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t dark:border-gray-700 space-y-3">
          {resolvedConflicts === mergeStatus.conflictFiles.length && (
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Commit message:
              </label>
              <textarea
                value={commitMessage}
                onChange={(e) => setCommitMessage(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none"
                rows={3}
              />
            </div>
          )}
          <div className="flex items-center justify-between gap-3">
            <button
              onClick={handleAbortMerge}
              disabled={isLoading}
              className="flex items-center gap-2 px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors disabled:opacity-50"
            >
              <XCircle className="w-4 h-4" />
              Abort
            </button>
            <button
              onClick={handleCompleteMerge}
              disabled={isLoading || resolvedConflicts < mergeStatus.conflictFiles.length}
              className="flex items-center gap-2 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Check className="w-4 h-4" />
              Complete Merge
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
