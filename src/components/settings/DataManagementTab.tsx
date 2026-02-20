import { useState, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '@/store/useAppStore'
import { useNotesStore } from '@/store/useNotesStore'
import { Button } from '@/components/ui/Button'
import { BackupsList } from '@/components/backup/BackupsList'
import { RestoreBackupModal } from '@/components/backup/RestoreBackupModal'
import {
  Database,
  Download,
  Trash2,
  FolderOpen,
  AlertTriangle,
  FileJson,
  FileText,
  FileCode,
  FileImage,
  PackagePlus,
  PackageMinus,
} from 'lucide-react'
import type { ExportFormat } from '@/types/settings'
import type { BackupInfo } from '@/types/backup'

export function DataManagementTab() {
  const { t } = useTranslation()
  const { backup, updateBackup } = useAppStore()
  const { notes, projects, getGlobalVariables } = useNotesStore()
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [restoreModalOpen, setRestoreModalOpen] = useState(false)
  const [selectedBackup, setSelectedBackup] = useState<BackupInfo | null>(null)
  const [creatingBackup, setCreatingBackup] = useState(false)

  // Calculate data statistics
  const statistics = useMemo(() => {
    const allVariables = getGlobalVariables('')
    const imageCount = notes.reduce((count, note) => {
      // Simple regex to count image tags in content
      const images = note.content.match(/<img|!\[.*?\]\(/g)
      return count + (images?.length || 0)
    }, 0)

    const videoCount = notes.reduce((count, note) => {
      // Simple regex to count video tags in content
      const videos = note.content.match(/<video|!\[.*?\]\(.*?\.(mp4|webm|ogg)/g)
      return count + (videos?.length || 0)
    }, 0)

    // Calculate approximate storage (rough estimate based on JSON stringified data)
    const dataString = JSON.stringify({ notes, projects })
    const storageMB = new Blob([dataString]).size / (1024 * 1024)

    return {
      projectCount: projects.length,
      pageCount: notes.length,
      blockCount: notes.reduce((count, note) => {
        // Estimate blocks by counting paragraphs, headings, lists, etc.
        return count + (note.content.split('\n').length || 1)
      }, 0),
      imageCount,
      videoCount,
      variableCount: allVariables.length,
      storageUsedMB: parseFloat(storageMB.toFixed(2)),
    }
  }, [notes, projects, getGlobalVariables])

  // HU-081: Create backup using BackupService
  const handleBackupNow = async () => {
    try {
      setCreatingBackup(true)

      const result = await window.electronAPI?.backup.create({ compress: true })

      if (result && result.success) {
        updateBackup({ lastBackupDate: new Date() })
        alert(t('settings.backup.backupSuccess'))
        // Reload backup list
        window.location.reload()
      } else {
        alert(t('settings.backup.backupError') + ': ' + (result?.error || 'Unknown error'))
      }
    } catch (error) {
      console.error('Error creating backup:', error)
      alert(t('settings.backup.backupError'))
    } finally {
      setCreatingBackup(false)
    }
  }

  // HU-081: Handle automatic backup toggle and scheduling
  const handleAutoBackupToggle = async (enabled: boolean) => {
    updateBackup({ autoBackup: enabled })

    if (enabled && backup.backupFrequency) {
      try {
        await window.electronAPI?.backup.schedule(backup.backupFrequency)
      } catch (error) {
        console.error('Error scheduling backups:', error)
      }
    } else if (!enabled) {
      try {
        await window.electronAPI?.backup.stopSchedule()
      } catch (error) {
        console.error('Error stopping scheduled backups:', error)
      }
    }
  }

  // HU-081: Handle backup frequency change
  const handleBackupFrequencyChange = async (frequency: 'daily' | 'weekly' | 'monthly') => {
    updateBackup({ backupFrequency: frequency })

    if (backup.autoBackup) {
      try {
        await window.electronAPI?.backup.schedule(frequency)
      } catch (error) {
        console.error('Error updating backup schedule:', error)
      }
    }
  }

  // HU-081: Handle backup restore
  const handleRestoreBackup = async (backupInfo: BackupInfo) => {
    try {
      const result = await window.electronAPI?.backup.restore(backupInfo.name, {
        createBackupBeforeRestore: true,
        overwriteExisting: true,
      })

      if (result && result.success) {
        alert(t('settings.backup.restoreSuccess'))
      } else {
        throw new Error(result?.error || 'Restore failed')
      }
    } catch (error: any) {
      console.error('Error restoring backup:', error)
      throw error
    }
  }

  // HU-082: Export workspace to ZIP
  const handleExportWorkspace = async () => {
    try {
      const result = await window.electronAPI?.backup.exportWorkspace()

      if (result && result.success) {
        alert(t('settings.backup.exportSuccess'))
      } else {
        alert(t('settings.backup.exportError') + ': ' + (result?.error || 'Unknown error'))
      }
    } catch (error) {
      console.error('Error exporting workspace:', error)
      alert(t('settings.backup.exportError'))
    }
  }

  // HU-083: Import workspace from ZIP
  const handleImportWorkspace = async () => {
    if (!confirm(t('settings.backup.importWarning'))) {
      return
    }

    try {
      const result = await window.electronAPI?.backup.importWorkspace()

      if (result && result.success) {
        alert(t('settings.backup.importSuccess'))
        if (confirm(t('settings.backup.reloadApp'))) {
          window.location.reload()
        }
      } else {
        if (result && result.error !== 'Import cancelled') {
          alert(t('settings.backup.importError') + ': ' + result.error)
        }
      }
    } catch (error) {
      console.error('Error importing workspace:', error)
      alert(t('settings.backup.importError'))
    }
  }


  const handleExport = (format: ExportFormat) => {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5)

    switch (format) {
      case 'json':
        handleBackupNow()
        break

      case 'markdown':
        // Export all notes as markdown files in a structure
        const mdContent = projects
          .map((project) => {
            const projectNotes = notes.filter((n) => n.projectId === project.id)
            return `# ${project.icon} ${project.name}\n\n${projectNotes
              .map((note) => `## ${note.icon} ${note.title}\n\n${note.content}`)
              .join('\n\n---\n\n')}`
          })
          .join('\n\n\n')

        const mdBlob = new Blob([mdContent], { type: 'text/markdown' })
        const mdUrl = URL.createObjectURL(mdBlob)
        const mdLink = document.createElement('a')
        mdLink.href = mdUrl
        mdLink.download = `blocnotas2-export-${timestamp}.md`
        mdLink.click()
        URL.revokeObjectURL(mdUrl)
        break

      case 'html':
        // Export as single HTML file
        const htmlContent = `
<!DOCTYPE html>
<html lang="${t('settings.language.current')}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>BlocNotas2 Export</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 800px; margin: 0 auto; padding: 2rem; }
    h1 { color: #333; border-bottom: 2px solid #4D9FFF; padding-bottom: 0.5rem; }
    h2 { color: #555; margin-top: 2rem; }
    .project { margin-bottom: 3rem; }
    .note { margin-bottom: 2rem; padding: 1rem; background: #f9f9f9; border-radius: 8px; }
  </style>
</head>
<body>
  <h1>📝 BlocNotas2 - Export</h1>
  <p><em>Exported on ${new Date().toLocaleString()}</em></p>
  ${projects
    .map(
      (project) => `
    <div class="project">
      <h1>${project.icon} ${project.name}</h1>
      <p>${project.description}</p>
      ${notes
        .filter((n) => n.projectId === project.id)
        .map(
          (note) => `
        <div class="note">
          <h2>${note.icon} ${note.title}</h2>
          <div>${note.content}</div>
          <p><small>Created: ${new Date(note.createdAt).toLocaleDateString()}</small></p>
        </div>
      `
        )
        .join('')}
    </div>
  `
    )
    .join('')}
</body>
</html>
        `

        const htmlBlob = new Blob([htmlContent], { type: 'text/html' })
        const htmlUrl = URL.createObjectURL(htmlBlob)
        const htmlLink = document.createElement('a')
        htmlLink.href = htmlUrl
        htmlLink.download = `blocnotas2-export-${timestamp}.html`
        htmlLink.click()
        URL.revokeObjectURL(htmlUrl)
        break

      case 'pdf': {
        // Generate HTML and open browser print dialog for PDF export
        const pdfHtml = `<!DOCTYPE html>
<html lang="es">
<head><meta charset="UTF-8"><title>BlocNotas2 Export</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; font-size: 14px; color: #111; }
  h1 { font-size: 1.5em; border-bottom: 2px solid #ccc; padding-bottom: 0.5em; }
  h2 { font-size: 1.1em; background: #f0f0f0; padding: 0.5em; margin-top: 2em; }
  .meta { color: #555; font-size: 0.85em; margin-bottom: 0.5em; }
  .content { line-height: 1.6; white-space: pre-wrap; }
  @media print { body { margin: 1.5cm; } }
</style>
</head>
<body>${notes
          .map(
            (note) =>
              `<h1>${note.title || 'Sin título'}</h1>
<div class="meta">${new Date(note.updatedAt).toLocaleDateString('es-ES')}</div>
<div class="content">${note.content.replace(/<[^>]+>/g, ' ').trim()}</div>`
          )
          .join('<hr style="margin:2em 0;">')}</body></html>`
        const printWindow = window.open('', '_blank')
        if (printWindow) {
          printWindow.document.write(pdfHtml)
          printWindow.document.close()
          printWindow.focus()
          setTimeout(() => printWindow.print(), 500)
        }
        break
      }
    }
  }

  const handleDeleteAllData = () => {
    if (showDeleteConfirm) {
      // This would require additional store methods to delete all data
      localStorage.clear()
      window.location.reload()
    } else {
      setShowDeleteConfirm(true)
      setTimeout(() => setShowDeleteConfirm(false), 5000)
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h3 className="text-lg font-semibold text-text-primary mb-1">{t('settings.data.title')}</h3>
        <p className="text-sm text-text-secondary">{t('settings.data.description')}</p>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <div className="p-4 bg-surface rounded-lg border border-border">
          <div className="text-2xl font-bold text-accent">{statistics.projectCount}</div>
          <div className="text-sm text-text-secondary">{t('settings.data.stats.projects')}</div>
        </div>
        <div className="p-4 bg-surface rounded-lg border border-border">
          <div className="text-2xl font-bold text-accent">{statistics.pageCount}</div>
          <div className="text-sm text-text-secondary">{t('settings.data.stats.pages')}</div>
        </div>
        <div className="p-4 bg-surface rounded-lg border border-border">
          <div className="text-2xl font-bold text-accent">{statistics.blockCount}</div>
          <div className="text-sm text-text-secondary">{t('settings.data.stats.blocks')}</div>
        </div>
        <div className="p-4 bg-surface rounded-lg border border-border">
          <div className="text-2xl font-bold text-accent">{statistics.imageCount}</div>
          <div className="text-sm text-text-secondary">{t('settings.data.stats.images')}</div>
        </div>
        <div className="p-4 bg-surface rounded-lg border border-border">
          <div className="text-2xl font-bold text-accent">{statistics.videoCount}</div>
          <div className="text-sm text-text-secondary">{t('settings.data.stats.videos')}</div>
        </div>
        <div className="p-4 bg-surface rounded-lg border border-border">
          <div className="text-2xl font-bold text-accent">{statistics.variableCount}</div>
          <div className="text-sm text-text-secondary">{t('settings.data.stats.variables')}</div>
        </div>
        <div className="p-4 bg-surface rounded-lg border border-border col-span-2 md:col-span-3">
          <div className="text-2xl font-bold text-accent">{statistics.storageUsedMB} MB</div>
          <div className="text-sm text-text-secondary">{t('settings.data.stats.storage')}</div>
        </div>
      </div>

      {/* Storage Location */}
      <div className="space-y-3">
        <h4 className="text-sm font-medium text-text-primary">{t('settings.data.location.title')}</h4>
        <div className="flex items-center gap-3 p-4 bg-surface rounded-lg border border-border">
          <Database className="w-5 h-5 text-text-secondary" />
          <div className="flex-1">
            <div className="text-sm font-medium text-text-primary">Browser Local Storage</div>
            <div className="text-xs text-text-secondary font-mono mt-1">
              localStorage: app-storage, notes-storage
            </div>
          </div>
          <Button variant="outline" size="sm" disabled>
            <FolderOpen className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Backup - HU-081 */}
      <div className="space-y-3">
        <h4 className="text-sm font-medium text-text-primary">{t('settings.data.backup.title')}</h4>

        <div className="flex items-center justify-between p-4 bg-surface rounded-lg border border-border">
          <div className="flex-1">
            <div className="text-sm font-medium text-text-primary">
              {t('settings.data.backup.automatic')}
            </div>
            <div className="text-xs text-text-secondary">{t('settings.data.backup.automaticDesc')}</div>
          </div>
          <button
            onClick={() => handleAutoBackupToggle(!backup.autoBackup)}
            className={`w-12 h-6 rounded-full transition-all ${
              backup.autoBackup ? 'bg-accent' : 'bg-border'
            }`}
          >
            <div
              className={`w-5 h-5 rounded-full bg-white transition-transform ${
                backup.autoBackup ? 'translate-x-6' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>

        {backup.autoBackup && (
          <div className="grid grid-cols-3 gap-2">
            {(['daily', 'weekly', 'monthly'] as const).map((freq) => (
              <button
                key={freq}
                onClick={() => handleBackupFrequencyChange(freq)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  backup.backupFrequency === freq
                    ? 'bg-accent text-white'
                    : 'bg-surface border border-border text-text-secondary hover:bg-surface/80'
                }`}
              >
                {t(`settings.data.backup.frequency.${freq}`)}
              </button>
            ))}
          </div>
        )}

        <div className="flex gap-2">
          <Button
            onClick={handleBackupNow}
            className="flex-1 gap-2"
            disabled={creatingBackup}
          >
            <Download className="w-4 h-4" />
            {creatingBackup ? t('settings.backup.creating') : t('settings.data.backup.backupNow')}
          </Button>
        </div>

        {backup.lastBackupDate && (
          <p className="text-xs text-text-secondary text-center">
            {t('settings.data.backup.lastBackup')}:{' '}
            {new Date(backup.lastBackupDate).toLocaleString()}
          </p>
        )}

        {/* HU-081: Backup list */}
        <BackupsList
          onRestore={(backup) => {
            setSelectedBackup(backup)
            setRestoreModalOpen(true)
          }}
        />

        {/* HU-082 & HU-083: Workspace Export/Import */}
        <div className="pt-4 border-t border-border space-y-3">
          <h4 className="text-sm font-medium text-text-primary">
            {t('settings.backup.workspacePortability')}
          </h4>
          <div className="flex gap-2">
            <Button
              onClick={handleExportWorkspace}
              variant="outline"
              className="flex-1 gap-2"
            >
              <PackagePlus className="w-4 h-4" />
              {t('settings.backup.exportWorkspace')}
            </Button>
            <Button
              onClick={handleImportWorkspace}
              variant="outline"
              className="flex-1 gap-2"
            >
              <PackageMinus className="w-4 h-4" />
              {t('settings.backup.importWorkspace')}
            </Button>
          </div>
          <p className="text-xs text-text-secondary">
            {t('settings.backup.workspacePortabilityDesc')}
          </p>
        </div>
      </div>

      {/* HU-081: Restore Backup Modal */}
      <RestoreBackupModal
        backup={selectedBackup}
        isOpen={restoreModalOpen}
        onClose={() => {
          setRestoreModalOpen(false)
          setSelectedBackup(null)
        }}
        onConfirm={handleRestoreBackup}
      />

      {/* Export */}
      <div className="space-y-3">
        <h4 className="text-sm font-medium text-text-primary">{t('settings.data.export.title')}</h4>
        <p className="text-xs text-text-secondary">{t('settings.data.export.description')}</p>
        <div className="grid grid-cols-2 gap-3">
          <Button onClick={() => handleExport('json')} variant="outline" className="gap-2">
            <FileJson className="w-4 h-4" />
            {t('settings.data.export.formats.json')}
          </Button>
          <Button onClick={() => handleExport('markdown')} variant="outline" className="gap-2">
            <FileText className="w-4 h-4" />
            {t('settings.data.export.formats.markdown')}
          </Button>
          <Button onClick={() => handleExport('html')} variant="outline" className="gap-2">
            <FileCode className="w-4 h-4" />
            {t('settings.data.export.formats.html')}
          </Button>
          <Button onClick={() => handleExport('pdf')} variant="outline" className="gap-2" disabled>
            <FileImage className="w-4 h-4" />
            {t('settings.data.export.formats.pdf')}
          </Button>
        </div>
      </div>

      {/* Danger Zone */}
      <div className="space-y-3 pt-6 border-t border-red-500/20">
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-red-500" />
          <h4 className="text-sm font-medium text-red-500">{t('settings.data.danger.title')}</h4>
        </div>
        <div className="p-4 bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-900/30 rounded-lg">
          <p className="text-sm text-red-900 dark:text-red-400 mb-3">
            {t('settings.data.danger.warning')}
          </p>
          <Button
            onClick={handleDeleteAllData}
            variant="destructive"
            className="gap-2"
            disabled={!showDeleteConfirm}
          >
            <Trash2 className="w-4 h-4" />
            {showDeleteConfirm
              ? t('settings.data.danger.confirmDelete')
              : t('settings.data.danger.deleteAll')}
          </Button>
          {showDeleteConfirm && (
            <p className="text-xs text-red-700 dark:text-red-500 mt-2">
              {t('settings.data.danger.clickAgain')}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
