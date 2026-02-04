/**
 * HU-067: Git Control Panel - Commit Dialog
 * Dialog for creating commits with message validation
 */

import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { X, AlertCircle, Check, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';

interface CommitDialogProps {
  onClose: () => void;
  onCommit: (message: string) => void;
  isCommitting: boolean;
}

export function CommitDialog({ onClose, onCommit, isCommitting }: CommitDialogProps) {
  const { t } = useTranslation();
  const [message, setMessage] = useState('');
  const [description, setDescription] = useState('');
  const [amendLast, setAmendLast] = useState(false);

  const isMessageValid = message.trim().length >= 3;

  // Validation feedback
  const getMessageFeedback = () => {
    const trimmed = message.trim();

    if (trimmed.length === 0) {
      return null;
    }

    if (trimmed.length < 3) {
      return {
        type: 'error' as const,
        message: t('git.commit.messageMinLength'),
      };
    }

    // Bad examples
    const badPatterns = [
      /^(cambios?|asdf|\.+|test|wip)$/i,
      /^[a-z\s]+$/, // All lowercase
    ];

    if (badPatterns.some((pattern) => pattern.test(trimmed))) {
      return {
        type: 'warning' as const,
        message: t('git.commit.messageBetterDesc'),
      };
    }

    if (trimmed.length >= 10 && /^[A-Z]/.test(trimmed)) {
      return {
        type: 'success' as const,
        message: t('git.commit.messageGood'),
      };
    }

    return null;
  };

  const feedback = getMessageFeedback();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isMessageValid || isCommitting) return;
    onCommit(message.trim());
  };

  // Handle Ctrl/Cmd + Enter
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        if (isMessageValid && !isCommitting) {
          onCommit(message.trim());
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [message, isMessageValid, isCommitting, onCommit]);

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 bg-overlay backdrop-blur-sm z-50 flex items-center justify-center p-4"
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
            <h2 className="text-lg font-semibold">{t('git.commit.createTitle')}</h2>
            <button
              onClick={onClose}
              disabled={isCommitting}
              className="p-1 hover:bg-accent rounded-md transition-colors disabled:opacity-50"
              aria-label={t('common.close')}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="p-4 space-y-4">
            {/* Commit message */}
            <div>
              <label htmlFor="commit-message" className="block text-sm font-medium mb-2">
                {t('git.commit.messageLabel')} *
              </label>
              <input
                id="commit-message"
                type="text"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={t('git.commit.messagePlaceholder')}
                disabled={isCommitting}
                autoFocus
                className={cn(
                  'w-full px-3 py-2 border rounded-lg bg-background',
                  'focus:outline-none focus:ring-2 focus:ring-accent',
                  'disabled:opacity-50 disabled:cursor-not-allowed',
                  feedback?.type === 'error' && 'border-red-500',
                  feedback?.type === 'warning' && 'border-yellow-500',
                  feedback?.type === 'success' && 'border-green-500'
                )}
              />
              {feedback && (
                <div
                  className={cn(
                    'mt-2 flex items-start gap-2 text-xs p-2 rounded-md',
                    feedback.type === 'error' && 'bg-red-500/10 text-red-600 dark:text-red-400',
                    feedback.type === 'warning' && 'bg-yellow-500/10 text-yellow-600 dark:text-yellow-400',
                    feedback.type === 'success' && 'bg-green-500/10 text-green-600 dark:text-green-400'
                  )}
                >
                  {feedback.type === 'error' && <XCircle className="w-3 h-3 mt-0.5 flex-shrink-0" />}
                  {feedback.type === 'warning' && <AlertCircle className="w-3 h-3 mt-0.5 flex-shrink-0" />}
                  {feedback.type === 'success' && <Check className="w-3 h-3 mt-0.5 flex-shrink-0" />}
                  <span>{feedback.message}</span>
                </div>
              )}
            </div>

            {/* Description (optional) */}
            <div>
              <label htmlFor="commit-description" className="block text-sm font-medium mb-2">
                {t('git.commit.descriptionLabel')}
              </label>
              <textarea
                id="commit-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={t('git.commit.descriptionPlaceholder')}
                disabled={isCommitting}
                rows={3}
                className={cn(
                  'w-full px-3 py-2 border border-border rounded-lg bg-background resize-none',
                  'focus:outline-none focus:ring-2 focus:ring-accent',
                  'disabled:opacity-50 disabled:cursor-not-allowed'
                )}
              />
            </div>

            {/* Amend option */}
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="amend-last"
                checked={amendLast}
                onChange={(e) => setAmendLast(e.target.checked)}
                disabled={isCommitting}
                className="w-4 h-4 rounded border-border text-accent focus:ring-accent disabled:opacity-50"
              />
              <label htmlFor="amend-last" className="text-sm text-muted-foreground">
                {t('git.commit.amendLast')}
              </label>
            </div>

            {/* Good commit examples */}
            <div className="p-3 bg-accent/10 border border-border rounded-lg">
              <p className="text-xs font-medium mb-2">{t('git.commit.goodExamples')}</p>
              <ul className="text-xs text-muted-foreground space-y-1">
                <li className="flex items-start gap-1.5">
                  <Check className="w-3 h-3 text-green-600 dark:text-green-400 mt-0.5 flex-shrink-0" />
                  <span>"{t('git.commit.example1')}"</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <Check className="w-3 h-3 text-green-600 dark:text-green-400 mt-0.5 flex-shrink-0" />
                  <span>"{t('git.commit.example2')}"</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <Check className="w-3 h-3 text-green-600 dark:text-green-400 mt-0.5 flex-shrink-0" />
                  <span>"{t('git.commit.example3')}"</span>
                </li>
              </ul>
            </div>

            {/* Actions */}
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                disabled={isCommitting}
                className={cn(
                  'flex-1 px-4 py-2 border border-border rounded-lg font-medium',
                  'hover:bg-accent/50 transition-colors',
                  'disabled:opacity-50 disabled:cursor-not-allowed'
                )}
              >
                {t('common.cancel')}
              </button>
              <button
                type="submit"
                disabled={!isMessageValid || isCommitting}
                className={cn(
                  'flex-1 px-4 py-2 rounded-lg font-medium transition-colors',
                  'bg-accent text-accent-foreground hover:bg-accent/80',
                  'disabled:opacity-50 disabled:cursor-not-allowed'
                )}
              >
                {isCommitting ? t('git.commit.saving') : t('git.commit.title')}
                {!isCommitting && (
                  <span className="ml-2 text-xs opacity-60">(Ctrl+Enter)</span>
                )}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
