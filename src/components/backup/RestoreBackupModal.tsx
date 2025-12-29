import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/Button'
import { AlertTriangle, Download, X, Loader2 } from 'lucide-react'
import type { BackupInfo } from '@/types/backup'

interface RestoreBackupModalProps {
  backup: BackupInfo | null
  isOpen: boolean
  onClose: () => void
  onConfirm: (backup: BackupInfo) => Promise<void>
}

export function RestoreBackupModal({ backup, isOpen, onClose, onConfirm }: RestoreBackupModalProps) {
  const { t } = useTranslation()
  const [restoring, setRestoring] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!isOpen || !backup) return null

  const handleRestore = async () => {
    try {
      setRestoring(true)
      setError(null)

      await onConfirm(backup)

      // Close modal on success
      onClose()

      // Suggest reloading the app
      if (confirm(t('settings.backup.restoreSuccessReload'))) {
        window.location.reload()
      }
    } catch (err: any) {
      console.error('Error restoring backup:', err)
      setError(err.message || t('settings.backup.restoreError'))
    } finally {
      setRestoring(false)
    }
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return new Intl.DateTimeFormat('default', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date)
  }

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i]
  }

  return (
    <div className="fixed inset-0 bg-overlay flex items-center justify-center z-50 p-4">
      <div className="bg-background rounded-lg shadow-xl max-w-md w-full">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-orange-100 dark:bg-orange-900/30 rounded-lg">
              <AlertTriangle className="w-5 h-5 text-orange-600 dark:text-orange-400" />
            </div>
            <h3 className="text-lg font-semibold text-text-primary">
              {t('settings.backup.restoreBackupTitle')}
            </h3>
          </div>
          <button
            onClick={onClose}
            disabled={restoring}
            className="p-1 hover:bg-surface rounded transition-colors"
          >
            <X className="w-5 h-5 text-text-secondary" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          {/* Warning */}
          <div className="p-4 bg-orange-50 dark:bg-orange-900/10 border border-orange-200 dark:border-orange-900/30 rounded-lg">
            <div className="flex gap-3">
              <AlertTriangle className="w-5 h-5 text-orange-600 dark:text-orange-400 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-orange-900 dark:text-orange-400">
                <p className="font-medium mb-1">{t('settings.backup.restoreWarningTitle')}</p>
                <ul className="list-disc list-inside space-y-1 text-xs">
                  <li>{t('settings.backup.restoreWarning1')}</li>
                  <li>{t('settings.backup.restoreWarning2')}</li>
                  <li>{t('settings.backup.restoreWarning3')}</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Backup Info */}
          <div className="p-4 bg-surface rounded-lg border border-border">
            <h4 className="text-sm font-medium text-text-primary mb-3">
              {t('settings.backup.backupDetails')}
            </h4>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-text-secondary">{t('settings.backup.backupName')}:</dt>
                <dd className="text-text-primary font-medium">{backup.name}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-text-secondary">{t('settings.backup.createdAt')}:</dt>
                <dd className="text-text-primary">{formatDate(backup.createdAt)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-text-secondary">{t('settings.backup.size')}:</dt>
                <dd className="text-text-primary">{formatSize(backup.size)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-text-secondary">{t('settings.backup.projects')}:</dt>
                <dd className="text-text-primary">{backup.projectCount}</dd>
              </div>
            </dl>
          </div>

          {/* Safety Note */}
          <div className="p-3 bg-blue-50 dark:bg-blue-900/10 border border-blue-200 dark:border-blue-900/30 rounded-lg">
            <p className="text-xs text-blue-900 dark:text-blue-400">
              <strong className="font-medium">{t('settings.backup.safetyNote')}:</strong>{' '}
              {t('settings.backup.safetyNoteText')}
            </p>
          </div>

          {/* Error Message */}
          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-900/30 rounded-lg">
              <p className="text-sm text-red-900 dark:text-red-400">{error}</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex gap-3 p-6 border-t border-border">
          <Button
            onClick={onClose}
            variant="outline"
            className="flex-1"
            disabled={restoring}
          >
            {t('common.cancel')}
          </Button>
          <Button
            onClick={handleRestore}
            variant="destructive"
            className="flex-1 gap-2"
            disabled={restoring}
          >
            {restoring ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                {t('settings.backup.restoring')}
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                {t('settings.backup.restoreConfirm')}
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}
