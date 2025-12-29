import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/Button'
import { Download, Trash2, Clock, HardDrive, FolderArchive, AlertCircle } from 'lucide-react'
import type { BackupInfo } from '@/types/backup'

interface BackupsListProps {
  onRestore: (backup: BackupInfo) => void
}

export function BackupsList({ onRestore }: BackupsListProps) {
  const { t } = useTranslation()
  const [backups, setBackups] = useState<BackupInfo[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    loadBackups()
  }, [])

  const loadBackups = async () => {
    try {
      setLoading(true)
      setError(null)

      const result = await window.electronAPI?.backup.list()

      if (result?.success && result.backups) {
        setBackups(result.backups)
      } else {
        setError(result?.error || 'Failed to load backups')
      }
    } catch (err) {
      console.error('Error loading backups:', err)
      setError('Failed to load backups')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (_backup: BackupInfo) => {
    if (!confirm(t('settings.backup.confirmDelete'))) {
      return
    }

    try {
      // Delete the backup folder/file
      // Note: We'd need to add a delete handler to the backend
      // For now, just reload the list
      await loadBackups()
    } catch (err) {
      console.error('Error deleting backup:', err)
      alert(t('settings.backup.deleteError'))
    }
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return new Intl.DateTimeFormat('default', {
      year: 'numeric',
      month: 'short',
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

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-accent"></div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex items-center gap-3 p-4 bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-900/30 rounded-lg">
        <AlertCircle className="w-5 h-5 text-red-500" />
        <div>
          <div className="text-sm font-medium text-red-900 dark:text-red-400">{t('settings.backup.loadError')}</div>
          <div className="text-xs text-red-700 dark:text-red-500 mt-1">{error}</div>
        </div>
        <Button onClick={loadBackups} variant="outline" size="sm" className="ml-auto">
          {t('settings.backup.retry')}
        </Button>
      </div>
    )
  }

  if (backups.length === 0) {
    return (
      <div className="text-center py-8 text-text-secondary">
        <FolderArchive className="w-12 h-12 mx-auto mb-3 opacity-30" />
        <p className="text-sm">{t('settings.backup.noBackups')}</p>
        <p className="text-xs mt-1">{t('settings.backup.createFirstBackup')}</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between mb-2">
        <h4 className="text-sm font-medium text-text-primary">
          {t('settings.backup.availableBackups')} ({backups.length})
        </h4>
        <Button onClick={loadBackups} variant="ghost" size="sm">
          {t('settings.backup.refresh')}
        </Button>
      </div>

      <div className="space-y-2">
        {backups.map((backup) => (
          <div
            key={backup.name}
            className="flex items-center gap-3 p-3 bg-surface rounded-lg border border-border hover:border-accent/50 transition-all"
          >
            <div className="flex-shrink-0 p-2 bg-accent/10 rounded-lg">
              <FolderArchive className="w-5 h-5 text-accent" />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-sm font-medium text-text-primary truncate">
                  {backup.name}
                </span>
                {backup.name.endsWith('.zip') && (
                  <span className="text-xs px-2 py-0.5 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 rounded">
                    ZIP
                  </span>
                )}
              </div>

              <div className="flex items-center gap-4 text-xs text-text-secondary">
                <div className="flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  <span>{formatDate(backup.createdAt)}</span>
                </div>
                <div className="flex items-center gap-1">
                  <HardDrive className="w-3 h-3" />
                  <span>{formatSize(backup.size)}</span>
                </div>
                <div className="flex items-center gap-1">
                  <FolderArchive className="w-3 h-3" />
                  <span>{backup.projectCount} {t('settings.backup.projects')}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                onClick={() => onRestore(backup)}
                variant="outline"
                size="sm"
                className="gap-2"
              >
                <Download className="w-4 h-4" />
                {t('settings.backup.restore')}
              </Button>
              <Button
                onClick={() => handleDelete(backup)}
                variant="ghost"
                size="sm"
                className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
