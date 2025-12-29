/**
 * EmergencySaveModal - HU-084: Emergency Auto-Save on Crashes
 *
 * This modal appears on startup if emergency saves are detected,
 * allowing users to recover unsaved work from previous crashes.
 */

import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/Button'
import { AlertTriangle, FileWarning, Trash2, Download, X } from 'lucide-react'

interface EmergencySave {
  id: string
  projectId: string
  title: string
  content: string
  savedAt: string
  path: string
}

interface EmergencySaveModalProps {
  isOpen: boolean
  onClose: () => void
  onRecover: (save: EmergencySave) => void
}

export function EmergencySaveModal({ isOpen, onClose, onRecover }: EmergencySaveModalProps) {
  const { t } = useTranslation()
  const [emergencySaves, setEmergencySaves] = useState<EmergencySave[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (isOpen) {
      loadEmergencySaves()
    }
  }, [isOpen])

  useEffect(() => {
    // Listen for emergency saves found on startup
    const handleEmergencySavesFound = (saves: EmergencySave[]) => {
      setEmergencySaves(saves)
      setLoading(false)
    }

    window.electronAPI?.backup.onEmergencySavesFound(handleEmergencySavesFound)

    return () => {
      window.electronAPI?.backup.removeEmergencySavesListener()
    }
  }, [])

  const loadEmergencySaves = async () => {
    try {
      setLoading(true)
      const result = await window.electronAPI?.backup.listEmergencySaves()

      if (result?.success && result.saves) {
        setEmergencySaves(result.saves)
      }
    } catch (error) {
      console.error('Error loading emergency saves:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleRecover = async (save: EmergencySave) => {
    onRecover(save)
    await handleDelete(save.path)
  }

  const handleDelete = async (path: string) => {
    try {
      await window.electronAPI?.backup.deleteEmergencySave(path)
      setEmergencySaves((prev) => prev.filter((s) => s.path !== path))
    } catch (error) {
      console.error('Error deleting emergency save:', error)
    }
  }

  const handleDiscardAll = async () => {
    if (!confirm(t('settings.backup.emergency.confirmDiscardAll'))) {
      return
    }

    try {
      await window.electronAPI?.backup.clearEmergencySaves()
      setEmergencySaves([])
      onClose()
    } catch (error) {
      console.error('Error clearing emergency saves:', error)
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

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-overlay flex items-center justify-center z-50 p-4">
      <div className="bg-background rounded-lg shadow-xl max-w-2xl w-full max-h-[80vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-orange-100 dark:bg-orange-900/30 rounded-lg">
              <AlertTriangle className="w-6 h-6 text-orange-600 dark:text-orange-400" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-text-primary">
                {t('settings.backup.emergency.title')}
              </h3>
              <p className="text-sm text-text-secondary">
                {t('settings.backup.emergency.subtitle')}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-surface rounded transition-colors"
          >
            <X className="w-5 h-5 text-text-secondary" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-accent"></div>
            </div>
          ) : emergencySaves.length === 0 ? (
            <div className="text-center py-8 text-text-secondary">
              <FileWarning className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p className="text-sm">{t('settings.backup.emergency.noSaves')}</p>
            </div>
          ) : (
            <div className="space-y-3">
              {emergencySaves.map((save) => (
                <div
                  key={save.path}
                  className="flex items-start gap-3 p-4 bg-surface rounded-lg border border-border hover:border-accent/50 transition-all"
                >
                  <div className="flex-shrink-0 p-2 bg-orange-100 dark:bg-orange-900/30 rounded-lg">
                    <FileWarning className="w-5 h-5 text-orange-600 dark:text-orange-400" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div>
                        <h4 className="text-sm font-medium text-text-primary">
                          {save.title || t('settings.backup.emergency.untitled')}
                        </h4>
                        <p className="text-xs text-text-secondary mt-1">
                          {t('settings.backup.emergency.savedAt')}: {formatDate(save.savedAt)}
                        </p>
                      </div>
                    </div>

                    <div className="text-xs text-text-secondary bg-background p-3 rounded border border-border max-h-24 overflow-y-auto font-mono">
                      {save.content.slice(0, 200)}
                      {save.content.length > 200 && '...'}
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    <Button
                      onClick={() => handleRecover(save)}
                      size="sm"
                      className="gap-2"
                    >
                      <Download className="w-4 h-4" />
                      {t('settings.backup.emergency.recover')}
                    </Button>
                    <Button
                      onClick={() => handleDelete(save.path)}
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
          )}
        </div>

        {/* Footer */}
        {emergencySaves.length > 0 && (
          <div className="flex gap-3 p-6 border-t border-border">
            <Button onClick={onClose} variant="outline" className="flex-1">
              {t('common.close')}
            </Button>
            <Button onClick={handleDiscardAll} variant="destructive" className="flex-1 gap-2">
              <Trash2 className="w-4 h-4" />
              {t('settings.backup.emergency.discardAll')}
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
