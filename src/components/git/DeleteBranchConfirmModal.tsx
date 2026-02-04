/**
 * HU-069: Delete Branch Confirmation Modal
 * Confirmation modal for deleting Git branches with safety checks
 */

import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { X, AlertTriangle, AlertCircle, Trash2, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';

interface DeleteBranchConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (force: boolean) => void;
  branchName: string;
  hasUnmergedCommits: boolean;
  isDeleting: boolean;
}

export function DeleteBranchConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  branchName,
  hasUnmergedCommits,
  isDeleting,
}: DeleteBranchConfirmModalProps) {
  const { t } = useTranslation();
  const [forceDelete, setForceDelete] = useState(false);

  // Reset force delete when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      setForceDelete(false);
    }
  }, [isOpen]);

  // Handle Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isDeleting) {
        onClose();
      }
    };

    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }

    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isDeleting, onClose]);

  const handleConfirm = () => {
    onConfirm(forceDelete);
  };

  if (!isOpen) return null;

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
          className="bg-background border border-red-500/50 rounded-lg shadow-xl w-full max-w-md"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-border bg-red-500/10">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" />
              <h2 className="text-lg font-semibold text-red-600 dark:text-red-400">
                {t('git.deleteBranch.title')}
              </h2>
            </div>
            <button
              onClick={onClose}
              disabled={isDeleting}
              className="p-1 hover:bg-red-500/20 rounded transition-colors disabled:opacity-50"
              aria-label={t('common.close')}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Content */}
          <div className="p-4 space-y-4">
            <p className="text-sm">
              {t('git.deleteBranch.confirmText')}
            </p>

            <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
              <p className="font-mono font-medium text-red-600 dark:text-red-400 break-all">
                {branchName}
              </p>
            </div>

            {hasUnmergedCommits && (
              <div className="p-3 bg-orange-500/10 border border-orange-500/20 rounded-lg">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-orange-600 dark:text-orange-400 mt-0.5 flex-shrink-0" />
                  <div className="text-xs text-orange-600 dark:text-orange-400">
                    <p className="font-medium">{t('git.deleteBranch.unmergedWarning')}</p>
                    <p className="mt-1">
                      {t('git.deleteBranch.unmergedText')}
                    </p>
                  </div>
                </div>

                {/* Force delete checkbox */}
                <div className="flex items-start gap-2 mt-3 p-2 bg-orange-500/10 rounded">
                  <input
                    type="checkbox"
                    checked={forceDelete}
                    onChange={(e) => setForceDelete(e.target.checked)}
                    id="force-delete"
                    className="mt-1"
                    disabled={isDeleting}
                  />
                  <label htmlFor="force-delete" className="text-xs font-medium cursor-pointer">
                    {t('git.deleteBranch.forceDelete')}
                  </label>
                </div>
              </div>
            )}

            <div className="p-3 bg-red-500/5 border border-red-500/10 rounded-lg">
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <AlertCircle className="w-3 h-3" />
                <span className="font-medium">{t('git.deleteBranch.cannotUndo')}</span>
              </p>
            </div>
          </div>

          {/* Footer */}
          <div className="flex gap-2 p-4 border-t border-border">
            <button
              onClick={onClose}
              disabled={isDeleting}
              className="flex-1 px-4 py-2 border border-border rounded-md hover:bg-accent/10 transition-colors disabled:opacity-50"
            >
              {t('common.cancel')}
            </button>
            <button
              onClick={handleConfirm}
              disabled={(hasUnmergedCommits && !forceDelete) || isDeleting}
              className={cn(
                'flex-1 px-4 py-2 rounded-md transition-colors',
                'bg-red-600 text-white hover:bg-red-700',
                'disabled:opacity-50 disabled:cursor-not-allowed',
                'flex items-center justify-center gap-2'
              )}
            >
              {isDeleting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{t('git.deleteBranch.deleting')}</span>
                </>
              ) : (
                <>
                  <Trash2 className="w-4 h-4" />
                  <span>{t('git.deleteBranch.deleteButton')}</span>
                </>
              )}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
