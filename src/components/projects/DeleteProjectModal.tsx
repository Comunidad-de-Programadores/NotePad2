import { useTranslation } from 'react-i18next'
import { AlertTriangle } from 'lucide-react'
import { useAppStore } from '@/store/useAppStore'
import { useNotesStore } from '@/store/useNotesStore'
import { Button } from '@/components/ui/Button'
import * as Dialog from '@radix-ui/react-dialog'

export function DeleteProjectModal() {
  const { t } = useTranslation()
  const { showDeleteProjectModal, setShowDeleteProjectModal, deletingProjectId, setDeletingProjectId } = useAppStore()
  const { projects, deleteProject, getProjectNoteCount } = useNotesStore()

  const project = projects.find((p) => p.id === deletingProjectId)
  const noteCount = deletingProjectId ? getProjectNoteCount(deletingProjectId) : 0

  const handleDelete = () => {
    if (deletingProjectId) {
      deleteProject(deletingProjectId)
      setShowDeleteProjectModal(false)
      setDeletingProjectId(null)
    }
  }

  const handleCancel = () => {
    setShowDeleteProjectModal(false)
    setDeletingProjectId(null)
  }

  if (!project) return null

  return (
    <Dialog.Root open={showDeleteProjectModal} onOpenChange={setShowDeleteProjectModal}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-overlay backdrop-blur-sm z-50" />
        <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-surface border border-border rounded-lg p-6 w-full max-w-md z-50 shadow-lg">
          <div className="flex items-start gap-4">
            <div className="p-2 bg-red-500/10 rounded-lg">
              <AlertTriangle className="w-6 h-6 text-red-500" />
            </div>
            <div className="flex-1">
              <Dialog.Title className="text-lg font-semibold text-text-primary mb-2">
                {t('projects.deleteConfirmTitle', { name: project.name })}
              </Dialog.Title>
              <Dialog.Description className="text-sm text-text-secondary mb-4">
                {noteCount > 0 ? (
                  <div className="space-y-2">
                    <p>{t('projects.deleteConfirmDescription')}</p>
                    <div className="bg-background border border-border rounded-md p-3 space-y-1">
                      <p className="font-medium text-text-primary">
                        • {t('projects.deleteConfirmPages', { count: noteCount })}
                      </p>
                      <p className="font-medium text-text-primary">
                        • {t('projects.deleteConfirmBlocks', { count: noteCount * 3 })}
                      </p>
                    </div>
                    <p className="font-semibold text-red-500">{t('projects.deleteConfirmWarning')}</p>
                  </div>
                ) : (
                  <p>{t('projects.deleteConfirmEmpty')}</p>
                )}
              </Dialog.Description>

              <div className="flex gap-3 justify-end">
                <Button variant="outline" onClick={handleCancel}>
                  {t('common.cancel')}
                </Button>
                <Button variant="destructive" onClick={handleDelete}>
                  {t('projects.deleteProject')}
                </Button>
              </div>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
