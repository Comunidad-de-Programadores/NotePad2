/**
 * HU-069: Merge Branch Modal
 * Modal for merging branches with preview and strategy selection
 */

import { useState, useEffect } from 'react';
import { X, GitMerge, AlertCircle, Loader2, ArrowUpCircle, FileText } from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import { useGit } from '@/hooks/useGit';
import { useToast } from '@/contexts/ToastProvider';
import type { GitBranch as GitBranchType } from '@/types/git';

interface MergeBranchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  currentBranch: string;
  branches: GitBranchType[];
  selectedBranch?: string | null;
}

interface ComparisonData {
  ahead: number;
  behind: number;
  filesChanged?: number;
}

export function MergeBranchModal({
  isOpen,
  onClose,
  onSuccess,
  currentBranch,
  branches,
  selectedBranch,
}: MergeBranchModalProps) {
  const { addToast } = useToast();
  const { mergeBranch, compareBranches } = useGit();

  const [sourceBranch, setSourceBranch] = useState(selectedBranch || '');
  const [strategy, setStrategy] = useState<'merge' | 'squash' | 'rebase'>('merge');
  const [message, setMessage] = useState('');
  const [comparisonData, setComparisonData] = useState<ComparisonData | null>(null);
  const [isLoadingComparison, setIsLoadingComparison] = useState(false);
  const [isMerging, setIsMerging] = useState(false);

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen) {
      setSourceBranch(selectedBranch || '');
      setStrategy('merge');
      setMessage('');
      setComparisonData(null);
      setIsLoadingComparison(false);
      setIsMerging(false);
    }
  }, [isOpen, selectedBranch]);

  // Load comparison when source branch changes
  useEffect(() => {
    if (!isOpen || !sourceBranch || sourceBranch === currentBranch) {
      setComparisonData(null);
      return;
    }

    const loadComparison = async () => {
      setIsLoadingComparison(true);
      try {
        const result = await compareBranches(currentBranch, sourceBranch);
        if (result?.data) {
          setComparisonData({
            ahead: result.data.ahead || 0,
            behind: result.data.behind || 0,
            filesChanged: result.data.filesChanged?.length || 0,
          });
        }
      } catch (error) {
        console.error('Error loading comparison:', error);
      } finally {
        setIsLoadingComparison(false);
      }
    };

    loadComparison();
  }, [sourceBranch, currentBranch, compareBranches, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sourceBranch || sourceBranch === currentBranch || isMerging) return;

    setIsMerging(true);
    try {
      const result = await mergeBranch({
        from: sourceBranch,
        to: currentBranch,
        strategy,
        message: message.trim() || undefined,
      });

      if (result.success) {
        addToast({
          title: 'Ramas fusionadas',
          description: `La rama "${sourceBranch}" se fusionó en "${currentBranch}" exitosamente`,
          type: 'success',
        });
        onSuccess();
        onClose();
      } else {
        // Check if it's a merge conflict
        if (result.error?.includes('conflict') || result.error?.includes('conflicto')) {
          addToast({
            title: 'Conflictos detectados',
            description: 'Se detectaron conflictos. Resuélvelos para completar el merge.',
            type: 'warning',
          });
          onClose(); // Close modal, ConflictResolutionModal will open automatically
        } else {
          addToast({
            title: 'Error al fusionar ramas',
            description: result.error || 'Error desconocido',
            type: 'error',
          });
        }
      }
    } catch (error) {
      addToast({
        title: 'Error al fusionar ramas',
        description: error instanceof Error ? error.message : 'Error desconocido',
        type: 'error',
      });
    } finally {
      setIsMerging(false);
    }
  };

  // Handle Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isMerging) {
        onClose();
      }
    };

    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }

    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isMerging, onClose]);

  if (!isOpen) return null;

  const availableBranches = branches.filter((b) => b.name !== currentBranch);

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          transition={{ duration: 0.15 }}
          onClick={(e) => e.stopPropagation()}
          className="bg-background border border-border rounded-lg shadow-xl w-full max-w-2xl"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-border">
            <div className="flex items-center gap-2">
              <GitMerge className="w-5 h-5 text-accent" />
              <h2 className="text-lg font-semibold">Fusionar Ramas</h2>
            </div>
            <button
              onClick={onClose}
              disabled={isMerging}
              className="p-1 hover:bg-accent/10 rounded transition-colors disabled:opacity-50"
              aria-label="Cerrar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="p-4 space-y-4">
            {/* Merge direction visualization */}
            <div className="flex items-center justify-center gap-3 p-4 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-950/20 dark:to-purple-950/20 rounded-lg">
              <div className="text-center flex-1">
                <p className="text-sm font-medium truncate">
                  {sourceBranch || 'Seleccionar...'}
                </p>
                <p className="text-xs text-muted-foreground">DESDE (FROM)</p>
              </div>
              <GitMerge className="w-6 h-6 text-accent flex-shrink-0" />
              <div className="text-center flex-1">
                <p className="text-sm font-medium truncate">{currentBranch}</p>
                <p className="text-xs text-muted-foreground">HACIA (INTO - actual)</p>
              </div>
            </div>

            {/* Source branch selector */}
            <div>
              <label htmlFor="source-branch" className="block text-sm font-medium mb-2">
                Fusionar desde la rama
              </label>
              <select
                id="source-branch"
                value={sourceBranch}
                onChange={(e) => setSourceBranch(e.target.value)}
                className="w-full px-3 py-2 border border-border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-accent"
                disabled={isMerging}
              >
                <option value="">Seleccionar rama...</option>
                {availableBranches.map((branch) => (
                  <option key={branch.name} value={branch.name}>
                    {branch.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Comparison preview */}
            {sourceBranch && sourceBranch !== currentBranch && (
              <div className="p-3 bg-accent/5 rounded-lg border border-border">
                {isLoadingComparison ? (
                  <div className="flex items-center justify-center py-2">
                    <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
                    <span className="ml-2 text-sm text-muted-foreground">
                      Cargando comparación...
                    </span>
                  </div>
                ) : comparisonData ? (
                  <div className="flex items-center gap-4 text-sm">
                    <div className="flex items-center gap-1 text-green-600 dark:text-green-400">
                      <ArrowUpCircle className="w-4 h-4" />
                      <span className="font-medium">{comparisonData.ahead}</span>
                      <span className="text-xs">commits adelante</span>
                    </div>
                    {comparisonData.filesChanged !== undefined && (
                      <div className="flex items-center gap-1 text-blue-600 dark:text-blue-400">
                        <FileText className="w-4 h-4" />
                        <span className="font-medium">{comparisonData.filesChanged}</span>
                        <span className="text-xs">archivos modificados</span>
                      </div>
                    )}
                  </div>
                ) : null}
              </div>
            )}

            {/* Strategy selector */}
            <div>
              <label htmlFor="strategy" className="block text-sm font-medium mb-2">
                Estrategia de fusión
              </label>
              <select
                id="strategy"
                value={strategy}
                onChange={(e) => setStrategy(e.target.value as any)}
                className="w-full px-3 py-2 border border-border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-accent"
                disabled={isMerging}
              >
                <option value="merge">Merge (preserva historial completo)</option>
                <option value="squash">Squash (combina commits en uno)</option>
                <option value="rebase">Rebase (historial lineal)</option>
              </select>
              <p className="text-xs text-muted-foreground mt-1">
                {strategy === 'merge' &&
                  'Crea un commit de merge y preserva el historial completo de ambas ramas'}
                {strategy === 'squash' &&
                  'Combina todos los commits de la rama origen en un solo commit'}
                {strategy === 'rebase' &&
                  'Aplica los commits de la rama origen encima de la rama actual para un historial lineal'}
              </p>
            </div>

            {/* Custom message (optional) */}
            <div>
              <label htmlFor="merge-message" className="block text-sm font-medium mb-2">
                Mensaje de merge (opcional)
              </label>
              <textarea
                id="merge-message"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Se generará automáticamente si se deja vacío"
                rows={2}
                className="w-full px-3 py-2 border border-border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-accent resize-none"
                disabled={isMerging}
              />
            </div>

            {/* Warning */}
            <div className="p-3 bg-orange-500/10 border border-orange-500/20 rounded-lg">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-orange-600 dark:text-orange-400 mt-0.5 flex-shrink-0" />
                <div className="text-xs text-orange-600 dark:text-orange-400">
                  <p className="font-medium">Advertencia</p>
                  <p className="mt-1">
                    Esta operación puede causar conflictos de merge que deberán ser resueltos
                    manualmente. Si ocurren conflictos, se abrirá el asistente de resolución.
                  </p>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                disabled={isMerging}
                className="flex-1 px-4 py-2 border border-border rounded-md hover:bg-accent/10 transition-colors disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={!sourceBranch || sourceBranch === currentBranch || isMerging}
                className={cn(
                  'flex-1 px-4 py-2 rounded-md transition-colors',
                  'bg-accent text-white hover:bg-accent/90',
                  'disabled:opacity-50 disabled:cursor-not-allowed',
                  'flex items-center justify-center gap-2'
                )}
              >
                {isMerging ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Fusionando...</span>
                  </>
                ) : (
                  <>
                    <GitMerge className="w-4 h-4" />
                    <span>Fusionar Ramas</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
