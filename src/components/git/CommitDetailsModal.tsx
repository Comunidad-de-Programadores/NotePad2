/**
 * HU-068: Commit Details Modal
 * Shows detailed information about a commit with actions
 */

import { useState, useEffect } from 'react';
import {
  X,
  FileText,
  FilePlus,
  FileMinus,
  FileEdit,
  GitBranch,
  RotateCcw,
  GitMerge,
  Download,
  User,
  Calendar,
  Hash,
  Copy,
  Check,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import type { CommitDetails } from '@/types/git';

interface CommitDetailsModalProps {
  projectPath: string;
  commitHash: string;
  isOpen: boolean;
  onClose: () => void;
  onRefresh?: () => void;
}

export function CommitDetailsModal({
  projectPath,
  commitHash,
  isOpen,
  onClose,
  onRefresh,
}: CommitDetailsModalProps) {
  const [details, setDetails] = useState<CommitDetails | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [diff, setDiff] = useState<string>('');
  const [copiedHash, setCopiedHash] = useState(false);
  const [activeTab, setActiveTab] = useState<'files' | 'diff'>('files');
  const [checkoutConfirmPending, setCheckoutConfirmPending] = useState(false);
  const [checkoutResultMessage, setCheckoutResultMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && commitHash) {
      loadCommitDetails();
    }
  }, [isOpen, commitHash]);

  const loadCommitDetails = async () => {
    setIsLoading(true);
    try {
      const result = await window.electronAPI?.git.getCommitDetails(projectPath, commitHash);
      if (result?.success && result.data) {
        setDetails(result.data);
      }
    } catch (error) {
      console.error('Error loading commit details:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const loadDiff = async () => {
    if (!diff) {
      setIsLoading(true);
      try {
        const result = await window.electronAPI?.git.getCommitDiff(projectPath, commitHash);
        if (result?.success && result.data) {
          setDiff(result.data);
        }
      } catch (error) {
        console.error('Error loading diff:', error);
      } finally {
        setIsLoading(false);
      }
    }
    setActiveTab('diff');
  };

  const handleCheckout = async () => {
    // Check if there are uncommitted changes via the real API
    let hasChanges = false;
    try {
      const changesResult = await window.electronAPI?.git.hasUncommittedChanges(projectPath);
      hasChanges = (changesResult?.success && changesResult?.data) ? changesResult.data : false;
    } catch {
      hasChanges = false;
    }

    if (hasChanges) {
      setCheckoutConfirmPending(true);
      return;
    }

    await executeCheckout();
  };

  const executeCheckout = async () => {
    setCheckoutConfirmPending(false);
    try {
      const result = await window.electronAPI?.git.checkoutCommit(projectPath, commitHash);
      if (result?.success) {
        setCheckoutResultMessage('detached');
        onRefresh?.();
      } else {
        setCheckoutResultMessage(`error:${result?.error || 'Error desconocido'}`);
      }
    } catch (error) {
      console.error('Error checking out commit:', error);
      setCheckoutResultMessage('error:Error al hacer checkout del commit');
    }
  };

  const handleRevert = async () => {
    const confirmed = window.confirm(
      'Revertir commit\n\n' +
      'Esto creará un nuevo commit que deshace los cambios de este commit.\n' +
      'Esta es una operación segura que no modifica el historial.\n\n' +
      '¿Deseas continuar?'
    );

    if (!confirmed) return;

    try {
      const result = await window.electronAPI?.git.revertCommit(projectPath, commitHash);
      if (result?.success) {
        alert('✓ Commit revertido exitosamente');
        onRefresh?.();
        onClose();
      } else {
        alert(`Error al revertir: ${result?.error || 'Error desconocido'}`);
      }
    } catch (error) {
      console.error('Error reverting commit:', error);
      alert('Error al revertir el commit');
    }
  };

  const handleCherryPick = async () => {
    const confirmed = window.confirm(
      'Cherry-pick commit\n\n' +
      'Esto aplicará los cambios de este commit a la rama actual.\n\n' +
      '¿Deseas continuar?'
    );

    if (!confirmed) return;

    try {
      const result = await window.electronAPI?.git.cherryPick(projectPath, commitHash);
      if (result?.success) {
        alert('✓ Cambios aplicados exitosamente');
        onRefresh?.();
        onClose();
      } else {
        alert(`Error al aplicar cambios: ${result?.error || 'Error desconocido'}`);
      }
    } catch (error) {
      console.error('Error cherry-picking commit:', error);
      alert('Error al aplicar los cambios');
    }
  };

  const handleCreateBranch = async () => {
    const branchName = prompt('Nombre de la nueva rama:');
    if (!branchName) return;

    try {
      const result = await window.electronAPI?.git.createBranchFromCommit(
        projectPath,
        branchName,
        commitHash
      );
      if (result?.success) {
        alert(`✓ Rama "${branchName}" creada y activada`);
        onRefresh?.();
        onClose();
      } else {
        alert(`Error al crear rama: ${result?.error || 'Error desconocido'}`);
      }
    } catch (error) {
      console.error('Error creating branch:', error);
      alert('Error al crear la rama');
    }
  };

  const copyHash = () => {
    if (details) {
      navigator.clipboard.writeText(details.hash);
      setCopiedHash(true);
      setTimeout(() => setCopiedHash(false), 2000);
    }
  };

  const getFileIcon = (status: string) => {
    switch (status) {
      case 'added':
        return <FilePlus className="w-4 h-4 text-green-500" />;
      case 'deleted':
        return <FileMinus className="w-4 h-4 text-red-500" />;
      case 'renamed':
        return <FileEdit className="w-4 h-4 text-blue-500" />;
      default:
        return <FileText className="w-4 h-4 text-yellow-500" />;
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-overlay backdrop-blur-sm">
      <div className="w-full max-w-4xl max-h-[90vh] bg-background border border-border rounded-lg shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between p-6 border-b border-border">
          <div className="flex-1 min-w-0 pr-4">
            <h2 className="text-xl font-semibold mb-2 break-words">
              {details?.message || 'Cargando...'}
            </h2>
            {details?.body && (
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                {details.body}
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className="flex-shrink-0 p-2 hover:bg-accent rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        {isLoading && !details ? (
          <div className="flex-1 flex items-center justify-center p-8">
            <div className="text-center">
              <div className="w-12 h-12 border-4 border-accent border-t-transparent rounded-full animate-spin mx-auto mb-4" />
              <p className="text-sm text-muted-foreground">Cargando detalles...</p>
            </div>
          </div>
        ) : details ? (
          <>
            {/* Metadata */}
            <div className="p-6 bg-accent/5 border-b border-border space-y-3">
              <div className="flex items-center gap-2 text-sm">
                <User className="w-4 h-4 text-muted-foreground" />
                <span className="font-medium">{details.author.name}</span>
                <span className="text-muted-foreground">&lt;{details.author.email}&gt;</span>
              </div>

              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Calendar className="w-4 h-4" />
                <span>
                  {format(new Date(details.date), "d 'de' MMMM 'de' yyyy 'a las' HH:mm", {
                    locale: es,
                  })}
                </span>
              </div>

              <div className="flex items-center gap-2 text-sm">
                <Hash className="w-4 h-4 text-muted-foreground" />
                <code className="flex-1 px-2 py-1 bg-accent/20 rounded font-mono text-xs">
                  {details.hash}
                </code>
                <button
                  onClick={copyHash}
                  className="p-1.5 hover:bg-accent rounded transition-colors"
                  title="Copiar hash"
                >
                  {copiedHash ? (
                    <Check className="w-4 h-4 text-green-500" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>

              {/* Stats */}
              <div className="flex items-center gap-4 pt-2 text-sm">
                <span className="text-muted-foreground">
                  {details.stats.filesChanged} archivo{details.stats.filesChanged !== 1 ? 's' : ''}{' '}
                  modificado{details.stats.filesChanged !== 1 ? 's' : ''}
                </span>
                <span className="text-green-600 dark:text-green-400">
                  +{details.stats.insertions}
                </span>
                <span className="text-red-600 dark:text-red-400">
                  -{details.stats.deletions}
                </span>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex gap-1 p-2 border-b border-border bg-accent/5">
              <button
                onClick={() => setActiveTab('files')}
                className={cn(
                  'px-4 py-2 rounded-lg text-sm font-medium transition-colors',
                  activeTab === 'files'
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:bg-accent/50'
                )}
              >
                Archivos ({details.filesChanged.length})
              </button>
              <button
                onClick={loadDiff}
                className={cn(
                  'px-4 py-2 rounded-lg text-sm font-medium transition-colors',
                  activeTab === 'diff'
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:bg-accent/50'
                )}
              >
                Diff completo
              </button>
            </div>

            {/* Tab Content */}
            <div className="flex-1 overflow-y-auto">
              {activeTab === 'files' ? (
                <div className="p-4 space-y-2">
                  {details.filesChanged.map((file, index) => (
                    <div
                      key={index}
                      className="flex items-center gap-3 p-3 rounded-lg border border-border hover:bg-accent/20 transition-colors"
                    >
                      {getFileIcon(file.status)}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-mono truncate">{file.path}</p>
                        {file.oldPath && (
                          <p className="text-xs text-muted-foreground font-mono">
                            desde: {file.oldPath}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-xs">
                        {file.insertions > 0 && (
                          <span className="text-green-600 dark:text-green-400">
                            +{file.insertions}
                          </span>
                        )}
                        {file.deletions > 0 && (
                          <span className="text-red-600 dark:text-red-400">
                            -{file.deletions}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-4">
                  <pre className="text-xs font-mono whitespace-pre-wrap bg-accent/5 p-4 rounded-lg border border-border overflow-x-auto">
                    {diff || 'Cargando diff...'}
                  </pre>
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="p-4 border-t border-border bg-accent/5 flex flex-wrap gap-2">
              <button
                onClick={handleCheckout}
                className="flex items-center gap-2 px-4 py-2 bg-accent hover:bg-accent/80 rounded-lg text-sm font-medium transition-colors"
              >
                <Download className="w-4 h-4" />
                Checkout
              </button>

              <button
                onClick={handleRevert}
                className="flex items-center gap-2 px-4 py-2 bg-orange-500/10 hover:bg-orange-500/20 text-orange-600 dark:text-orange-400 rounded-lg text-sm font-medium transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                Revert
              </button>

              <button
                onClick={handleCherryPick}
                className="flex items-center gap-2 px-4 py-2 bg-blue-500/10 hover:bg-blue-500/20 text-blue-600 dark:text-blue-400 rounded-lg text-sm font-medium transition-colors"
              >
                <GitMerge className="w-4 h-4" />
                Cherry-pick
              </button>

              <button
                onClick={handleCreateBranch}
                className="flex items-center gap-2 px-4 py-2 bg-green-500/10 hover:bg-green-500/20 text-green-600 dark:text-green-400 rounded-lg text-sm font-medium transition-colors"
              >
                <GitBranch className="w-4 h-4" />
                Nueva rama
              </button>
            </div>
          </>
        ) : null}
      </div>

      {/* Checkout confirmation dialog */}
      {checkoutConfirmPending && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-overlay/60 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-background border border-border rounded-xl shadow-2xl p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-10 h-10 rounded-full bg-orange-500/10 flex items-center justify-center">
                <span className="text-orange-500 text-lg">⚠️</span>
              </div>
              <div>
                <h3 className="font-semibold text-base mb-1">Cambios sin guardar</h3>
                <p className="text-sm text-muted-foreground">
                  Tienes cambios no confirmados. Al hacer checkout, podrían perderse.
                  ¿Deseas continuar de todas formas?
                </p>
              </div>
            </div>
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setCheckoutConfirmPending(false)}
                className="px-4 py-2 text-sm font-medium rounded-lg border border-border hover:bg-accent/10 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={executeCheckout}
                className="px-4 py-2 text-sm font-medium rounded-lg bg-orange-500 hover:bg-orange-600 text-white transition-colors"
              >
                Continuar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Checkout result dialog */}
      {checkoutResultMessage && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-overlay/60 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-background border border-border rounded-xl shadow-2xl p-6 space-y-4">
            {checkoutResultMessage === 'detached' ? (
              <>
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 w-10 h-10 rounded-full bg-blue-500/10 flex items-center justify-center">
                    <GitBranch className="w-5 h-5 text-blue-500" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-base mb-1">HEAD desconectado</h3>
                    <p className="text-sm text-muted-foreground">
                      Estás en estado <code className="px-1 py-0.5 bg-accent/20 rounded text-xs font-mono">detached HEAD</code>.
                      Los commits que hagas no pertenecerán a ninguna rama.
                      Crea una nueva rama para guardar tu trabajo.
                    </p>
                  </div>
                </div>
                <div className="flex gap-2 justify-end">
                  <button
                    onClick={() => { setCheckoutResultMessage(null); onClose(); }}
                    className="px-4 py-2 text-sm font-medium rounded-lg bg-accent text-text-on-accent hover:bg-accent-hover transition-colors"
                  >
                    Entendido
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 w-10 h-10 rounded-full bg-red-500/10 flex items-center justify-center">
                    <span className="text-red-500 text-lg">✕</span>
                  </div>
                  <div>
                    <h3 className="font-semibold text-base mb-1">Error al hacer checkout</h3>
                    <p className="text-sm text-muted-foreground">
                      {checkoutResultMessage.replace('error:', '')}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2 justify-end">
                  <button
                    onClick={() => setCheckoutResultMessage(null)}
                    className="px-4 py-2 text-sm font-medium rounded-lg border border-border hover:bg-accent/10 transition-colors"
                  >
                    Cerrar
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
