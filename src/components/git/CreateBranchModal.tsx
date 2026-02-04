/**
 * HU-069: Create Branch Modal
 * Modal for creating new Git branches with real-time validation
 */

import { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { X, AlertCircle, Check, XCircle, Loader2, GitBranch } from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import { useGit } from '@/hooks/useGit';
import { useToast } from '@/contexts/ToastProvider';
import type { GitBranch as GitBranchType, BranchValidation } from '@/types/git';

interface CreateBranchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  currentBranch: string;
  branches: GitBranchType[];
}

export function CreateBranchModal({
  isOpen,
  onClose,
  onSuccess,
  currentBranch,
  branches,
}: CreateBranchModalProps) {
  const { t } = useTranslation();
  const { addToast } = useToast();
  const {
    createBranch,
    validateBranchName,
    checkUncommittedChanges,
    stashChanges,
  } = useGit();

  const [name, setName] = useState('');
  const [baseBranch, setBaseBranch] = useState(currentBranch);
  const [checkout, setCheckout] = useState(true);
  const [validation, setValidation] = useState<BranchValidation | null>(null);
  const [isValidating, setIsValidating] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [hasUncommittedChanges, setHasUncommittedChanges] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-focus input when modal opens
  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  // Reset form when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      setName('');
      setBaseBranch(currentBranch);
      setCheckout(true);
      setValidation(null);
      setIsValidating(false);
      setIsCreating(false);
    }
  }, [isOpen, currentBranch]);

  // Check for uncommitted changes when checkout is enabled
  useEffect(() => {
    if (isOpen && checkout) {
      checkUncommittedChanges().then(setHasUncommittedChanges);
    }
  }, [isOpen, checkout, checkUncommittedChanges]);

  // Real-time validation with debounce
  useEffect(() => {
    if (!name.trim()) {
      setValidation(null);
      return;
    }

    setIsValidating(true);

    // ✅ Flag to prevent state updates after unmount
    let isCancelled = false;

    const timer = setTimeout(async () => {
      try {
        // ✅ Check if cancelled before validation
        if (isCancelled) return;

        const result = await validateBranchName(name.trim());

        // ✅ Only update state if not cancelled
        if (!isCancelled) {
          setValidation(result);
        }
      } catch (error) {
        if (!isCancelled) {
          console.error('Error validating branch name:', error);
          setValidation({
            valid: false,
            error: t('git.createBranch.validationError'),
          });
        }
      } finally {
        if (!isCancelled) {
          setIsValidating(false);
        }
      }
    }, 300);

    // ✅ Cleanup: cancel ongoing validation
    return () => {
      isCancelled = true;
      clearTimeout(timer);
    };
  }, [name, validateBranchName]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validation?.valid || isCreating) return;

    // Check for uncommitted changes if checkout is enabled
    if (checkout && hasUncommittedChanges) {
      const action = confirm(t('git.branches.switchConfirm'));

      if (action === null) return; // User cancelled

      if (action) {
        // Stash changes
        try {
          await stashChanges(`Auto-stash before creating branch ${name}`);
          addToast({
            title: t('git.createBranch.changesSaved'),
            description: t('git.createBranch.changesSavedToStash'),
            type: 'success',
          });
        } catch (error) {
          addToast({
            title: t('git.createBranch.saveError'),
            description: error instanceof Error ? error.message : t('git.unknownError'),
            type: 'error',
          });
          return;
        }
      } else {
        // User chose not to stash, cancel operation
        return;
      }
    }

    setIsCreating(true);
    try {
      const result = await createBranch({
        name: name.trim(),
        from: baseBranch,
        checkout,
      });

      if (result.success) {
        addToast({
          title: t('git.createBranch.created'),
          description: checkout
            ? t('git.createBranch.createdActive', { name })
            : t('git.createBranch.createdSuccess', { name }),
          type: 'success',
        });
        onSuccess();
        onClose();
      } else {
        addToast({
          title: t('git.createBranch.createError'),
          description: result.error || t('git.unknownError'),
          type: 'error',
        });
      }
    } catch (error) {
      addToast({
        title: t('git.createBranch.createError'),
        description: error instanceof Error ? error.message : t('git.unknownError'),
        type: 'error',
      });
    } finally {
      setIsCreating(false);
    }
  };

  // Handle Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isCreating) {
        onClose();
      }
    };

    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }

    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isCreating, onClose]);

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
          className="bg-background border border-border rounded-lg shadow-xl w-full max-w-lg"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-border">
            <div className="flex items-center gap-2">
              <GitBranch className="w-5 h-5 text-accent" />
              <h2 className="text-lg font-semibold">{t('git.createBranch.title')}</h2>
            </div>
            <button
              onClick={onClose}
              disabled={isCreating}
              className="p-1 hover:bg-accent/10 rounded transition-colors disabled:opacity-50"
              aria-label={t('common.close')}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="p-4 space-y-4">
            {/* Branch name input */}
            <div>
              <label htmlFor="branch-name" className="block text-sm font-medium mb-2">
                {t('git.createBranch.nameLabel')} *
              </label>
              <div className="relative">
                <input
                  ref={inputRef}
                  id="branch-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t('git.createBranch.namePlaceholder')}
                  className={cn(
                    'w-full px-3 py-2 border rounded-md bg-background',
                    'focus:outline-none focus:ring-2 transition-colors',
                    !name.trim() && 'border-border focus:ring-accent',
                    validation?.valid === false &&
                      'border-red-500 focus:ring-red-500',
                    validation?.valid === true &&
                      'border-green-500 focus:ring-green-500',
                    isValidating && 'border-blue-500 focus:ring-blue-500'
                  )}
                  disabled={isCreating}
                />
                {/* Validation icon */}
                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                  {isValidating && (
                    <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                  )}
                  {!isValidating && validation?.valid === true && (
                    <Check className="w-4 h-4 text-green-600" />
                  )}
                  {!isValidating && validation?.valid === false && (
                    <XCircle className="w-4 h-4 text-red-600" />
                  )}
                </div>
              </div>

              {/* Validation feedback */}
              {validation && !validation.valid && (
                <p className="text-xs text-red-600 mt-1 flex items-start gap-1">
                  <XCircle className="w-3 h-3 mt-0.5 flex-shrink-0" />
                  <span>{validation.error}</span>
                </p>
              )}
              {validation?.suggestion && (
                <p className="text-xs text-blue-600 mt-1 flex items-start gap-1">
                  <AlertCircle className="w-3 h-3 mt-0.5 flex-shrink-0" />
                  <span>{t('git.createBranch.suggestion')} {validation.suggestion}</span>
                </p>
              )}
            </div>

            {/* Base branch selector */}
            <div>
              <label htmlFor="base-branch" className="block text-sm font-medium mb-2">
                {t('git.createBranch.createFrom')}
              </label>
              <select
                id="base-branch"
                value={baseBranch}
                onChange={(e) => setBaseBranch(e.target.value)}
                className="w-full px-3 py-2 border border-border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-accent"
                disabled={isCreating}
              >
                {branches.map((branch) => (
                  <option key={branch.name} value={branch.name}>
                    {branch.name}
                    {branch.current && ` ${t('git.createBranch.currentSuffix')}`}
                  </option>
                ))}
              </select>
            </div>

            {/* Checkout option */}
            <div className="flex items-start gap-3 p-3 bg-accent/5 rounded-lg">
              <input
                type="checkbox"
                id="checkout"
                checked={checkout}
                onChange={(e) => setCheckout(e.target.checked)}
                className="mt-1"
                disabled={isCreating}
              />
              <label htmlFor="checkout" className="flex-1">
                <span className="text-sm font-medium">
                  {t('git.createBranch.checkoutImmediately')}
                </span>
                <p className="text-xs text-muted-foreground mt-1">
                  {t('git.createBranch.checkoutHint')}
                </p>
              </label>
            </div>

            {/* Warning for uncommitted changes */}
            {checkout && hasUncommittedChanges && (
              <div className="p-3 bg-orange-500/10 border border-orange-500/20 rounded-lg">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-orange-600 mt-0.5 flex-shrink-0" />
                  <div className="text-xs text-orange-600">
                    <p className="font-medium">{t('git.createBranch.uncommittedWarning')}</p>
                    <p className="mt-1">
                      {t('git.createBranch.stashWarning')}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Tips */}
            <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
              <p className="text-xs text-blue-600 font-medium mb-2">
                💡 {t('git.createBranch.goodNamesTitle')}
              </p>
              <ul className="text-xs text-blue-600 space-y-1">
                <li className="flex items-center gap-1">
                  <Check className="w-3 h-3" />
                  <code className="bg-blue-500/10 px-1 rounded">feature/nueva-seccion</code>
                </li>
                <li className="flex items-center gap-1">
                  <Check className="w-3 h-3" />
                  <code className="bg-blue-500/10 px-1 rounded">fix/corregir-capitulo-3</code>
                </li>
                <li className="flex items-center gap-1">
                  <Check className="w-3 h-3" />
                  <code className="bg-blue-500/10 px-1 rounded">experiment/nueva-estructura</code>
                </li>
              </ul>
            </div>

            {/* Footer */}
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                disabled={isCreating}
                className="flex-1 px-4 py-2 border border-border rounded-md hover:bg-accent/10 transition-colors disabled:opacity-50"
              >
                {t('common.cancel')}
              </button>
              <button
                type="submit"
                disabled={!validation?.valid || isCreating}
                className={cn(
                  'flex-1 px-4 py-2 rounded-md transition-colors',
                  'bg-accent text-white hover:bg-accent/90',
                  'disabled:opacity-50 disabled:cursor-not-allowed',
                  'flex items-center justify-center gap-2'
                )}
              >
                {isCreating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{t('git.createBranch.creating')}</span>
                  </>
                ) : (
                  <>
                    <GitBranch className="w-4 h-4" />
                    <span>{t('git.createBranch.createButton')}</span>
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
