/**
 * HU-094: Branch Comparison Modal
 * Compare two branches and show diff information
 */

import { useState, useEffect } from 'react';
import { X, GitBranch, ArrowUpCircle, ArrowDownCircle, FileText, GitMerge } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useToast } from '@/contexts/ToastProvider';

interface BranchComparisonModalProps {
  projectPath: string;
  branches: string[];
  currentBranch: string;
  isOpen: boolean;
  onClose: () => void;
  onMerge?: (from: string, to: string) => void;
}

interface ComparisonData {
  ahead: number;
  behind: number;
  diff: string;
  filesChanged: Array<{
    path: string;
    insertions: number;
    deletions: number;
  }>;
}

export function BranchComparisonModal({
  projectPath,
  branches,
  currentBranch,
  isOpen,
  onClose,
  onMerge,
}: BranchComparisonModalProps) {
  const { addToast } = useToast();
  const [baseBranch, setBaseBranch] = useState(currentBranch);
  const [compareBranch, setCompareBranch] = useState('');
  const [comparisonData, setComparisonData] = useState<ComparisonData | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Auto-select first different branch
    const otherBranches = branches.filter(b => b !== currentBranch);
    if (otherBranches.length > 0 && !compareBranch) {
      setCompareBranch(otherBranches[0]);
    }
  }, [branches, currentBranch, compareBranch]);

  useEffect(() => {
    if (baseBranch && compareBranch && baseBranch !== compareBranch) {
      loadComparison();
    }
  }, [baseBranch, compareBranch]);

  const loadComparison = async () => {
    if (!baseBranch || !compareBranch || baseBranch === compareBranch) return;

    setLoading(true);
    try {
      const result = await window.electronAPI?.git.compareBranchesDetailed(
        projectPath,
        baseBranch,
        compareBranch
      );

      if (result?.success && result.data) {
        setComparisonData(result.data);
      } else {
        addToast({
          title: 'Error',
          description: result?.error || 'No se pudo comparar las ramas',
          type: 'error',
        });
      }
    } catch (error) {
      console.error('Error comparing branches:', error);
      addToast({
        title: 'Error',
        description: 'Ocurrió un error al comparar las ramas',
        type: 'error',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleMerge = () => {
    if (onMerge && baseBranch && compareBranch) {
      onMerge(compareBranch, baseBranch);
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-overlay backdrop-blur-sm">
      <div className="w-full max-w-3xl max-h-[90vh] mx-4 bg-background border border-border rounded-lg shadow-lg flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border">
          <div className="flex items-center gap-2">
            <GitBranch className="w-5 h-5 text-accent" />
            <h2 className="text-lg font-semibold">Comparar Ramas</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-accent/50 rounded transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Branch selectors */}
        <div className="p-4 border-b border-border space-y-3">
          <div className="grid grid-cols-2 gap-4">
            {/* Base branch */}
            <div>
              <label className="block text-sm font-medium mb-2">Base (rama destino)</label>
              <select
                value={baseBranch}
                onChange={(e) => setBaseBranch(e.target.value)}
                className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent"
              >
                {branches.map((branch) => (
                  <option key={branch} value={branch}>
                    {branch}
                  </option>
                ))}
              </select>
            </div>

            {/* Compare branch */}
            <div>
              <label className="block text-sm font-medium mb-2">Comparar con</label>
              <select
                value={compareBranch}
                onChange={(e) => setCompareBranch(e.target.value)}
                className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent"
              >
                <option value="">Selecciona una rama...</option>
                {branches
                  .filter((b) => b !== baseBranch)
                  .map((branch) => (
                    <option key={branch} value={branch}>
                      {branch}
                    </option>
                  ))}
              </select>
            </div>
          </div>

          {/* Summary */}
          {comparisonData && !loading && (
            <div className="flex items-center justify-center gap-6 p-4 bg-accent/5 rounded-lg">
              <div className="flex items-center gap-2">
                <ArrowUpCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
                <div className="text-center">
                  <p className="text-2xl font-bold">{comparisonData.ahead}</p>
                  <p className="text-xs text-muted-foreground">commits adelante</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <ArrowDownCircle className="w-5 h-5 text-orange-600 dark:text-orange-400" />
                <div className="text-center">
                  <p className="text-2xl font-bold">{comparisonData.behind}</p>
                  <p className="text-xs text-muted-foreground">commits atrás</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                <div className="text-center">
                  <p className="text-2xl font-bold">{comparisonData.filesChanged.length}</p>
                  <p className="text-xs text-muted-foreground">archivos cambiados</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-center">
                <div className="w-8 h-8 border-4 border-accent border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
                <p className="text-sm text-muted-foreground">Comparando ramas...</p>
              </div>
            </div>
          ) : comparisonData ? (
            <div className="space-y-4">
              {/* Files changed */}
              {comparisonData.filesChanged.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold mb-3">Archivos modificados</h3>
                  <div className="space-y-2">
                    {comparisonData.filesChanged.map((file, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between p-3 bg-accent/5 rounded-lg border border-border"
                      >
                        <p className="text-sm font-mono truncate flex-1 mr-4">{file.path}</p>
                        <div className="flex items-center gap-3 text-xs">
                          <span className="text-green-600 dark:text-green-400">
                            +{file.insertions}
                          </span>
                          <span className="text-red-600 dark:text-red-400">
                            -{file.deletions}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Diff stats */}
              {comparisonData.diff && (
                <div>
                  <h3 className="text-sm font-semibold mb-3">Estadísticas</h3>
                  <pre className="p-3 bg-accent/5 rounded-lg border border-border text-xs font-mono overflow-x-auto">
                    {comparisonData.diff}
                  </pre>
                </div>
              )}

              {/* No changes */}
              {comparisonData.filesChanged.length === 0 && comparisonData.ahead === 0 && (
                <div className="text-center py-8">
                  <p className="text-sm text-muted-foreground">
                    No hay diferencias entre las ramas
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="text-sm text-muted-foreground">
                Selecciona dos ramas para comparar
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 p-4 border-t border-border">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg hover:bg-accent/50 transition-colors text-sm font-medium"
          >
            Cerrar
          </button>
          {onMerge && comparisonData && comparisonData.ahead > 0 && (
            <button
              onClick={handleMerge}
              className={cn(
                'px-4 py-2 rounded-lg bg-accent text-accent-foreground hover:bg-accent/80 transition-colors text-sm font-medium',
                'flex items-center gap-2'
              )}
            >
              <GitMerge className="w-4 h-4" />
              Merge {compareBranch} into {baseBranch}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
