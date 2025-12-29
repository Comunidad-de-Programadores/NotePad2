import { useTranslation } from 'react-i18next'
import { useNotesStore } from '@/store/useNotesStore'
import { useAppStore } from '@/store/useAppStore'
import { PageHeader } from './PageHeader'
import { PageProperties } from './PageProperties'
import { PageEditor } from './PageEditor'
import { PageActions } from './PageActions'
import { TableOfContents } from './TableOfContents'
import { VersionHistoryModal } from './VersionHistoryModal'
import { FileText } from 'lucide-react'

export function PageView() {
  const { t } = useTranslation()
  const { notes, selectedNoteId, selectedProjectId } = useNotesStore()
  const { tocPanelOpen, focusModeEnabled } = useAppStore()

  // Find the selected page
  const selectedPage = notes.find((note) => note.id === selectedNoteId)

  // If no page is selected, show empty state
  if (!selectedPage) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center p-8">
        <FileText className="w-16 h-16 text-text-secondary opacity-50 mb-4" />
        <h2 className="text-2xl font-bold text-text-primary mb-2">
          {selectedProjectId ? t('pages.empty') : t('projects.empty')}
        </h2>
        <p className="text-text-secondary max-w-md">
          {selectedProjectId
            ? t('pages.emptyDescription')
            : t('projects.emptyDescription')}
        </p>
      </div>
    )
  }

  return (
    <div className="h-full overflow-y-auto">
      <div className="flex gap-6">
        {/* Main content */}
        <div className={`flex-1 ${
          focusModeEnabled
            ? 'max-w-[680px]'
            : tocPanelOpen
              ? 'max-w-3xl'
              : 'max-w-4xl'
        } mx-auto p-8`}>
          <div className="space-y-6">
            {/* Page header with actions */}
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                {/* Page Icon - hidden in focus mode */}
                {!focusModeEnabled && (
                  <div className="text-5xl mb-4">{selectedPage.icon}</div>
                )}

                {/* Page Header (Title with auto-save) */}
                <PageHeader page={selectedPage} />
              </div>

              {/* Page Actions Menu - hidden in focus mode */}
              {!focusModeEnabled && <PageActions page={selectedPage} />}
            </div>

            {/* Page Properties (Collapsible metadata panel) - hidden in focus mode */}
            {!focusModeEnabled && <PageProperties page={selectedPage} />}

            {/* Page Editor (TipTap rich text editor) */}
            <PageEditor page={selectedPage} />
          </div>
        </div>

        {/* Table of Contents Sidebar - hidden in focus mode */}
        {tocPanelOpen && !focusModeEnabled && (
          <div className="w-80 p-6 border-l border-border">
            <TableOfContents noteId={selectedPage.id} content={selectedPage.content} />
          </div>
        )}
      </div>

      {/* Version History Modal */}
      <VersionHistoryModal noteId={selectedPage.id} />
    </div>
  )
}
