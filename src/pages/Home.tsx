import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/Button'
import { useNotesStore } from '@/store/useNotesStore'
import { useAppStore } from '@/store/useAppStore'
import { PageView } from '@/components/pages/PageView'
import { FavoritesView } from './FavoritesView'
import { FileText, FolderPlus } from 'lucide-react'
import { useShallow } from 'zustand/react/shallow'

export function Home() {
  const { t } = useTranslation()

  // FIXED: Use shallow selector to prevent infinite re-renders
  const { notesLength, projectsLength, selectedNoteId, noteExists } = useNotesStore(
    useShallow((state) => ({
      notesLength: state.notes.length,
      projectsLength: state.projects.length,
      selectedNoteId: state.selectedNoteId,
      noteExists: state.selectedNoteId ? state.notes.some(note => note.id === state.selectedNoteId) : false
    }))
  )

  const { setShowCreatePageModal, setShowCreateProjectModal, favoritesViewActive } = useAppStore()

  // If favorites view is active, show the favorites view
  if (favoritesViewActive) {
    return <FavoritesView />
  }

  // If a page is selected, show the page view
  // SAFETY CHECK: Only render PageView if the note actually exists
  if (selectedNoteId && noteExists) {
    console.log('[Home] Rendering PageView for note:', selectedNoteId)
    return <PageView />
  } else if (selectedNoteId && !noteExists) {
    console.warn('[Home] Selected note not found, clearing selection:', selectedNoteId)
    // Clear invalid selection
    useNotesStore.setState({ selectedNoteId: null })
  }

  // Otherwise, show the welcome screen
  return (
    <div className="flex flex-col items-center justify-center h-full p-8">
      <div className="max-w-2xl text-center space-y-6">
        <h1 className="text-4xl font-bold text-text-primary">{t('app.welcome')}</h1>

        <div className="grid grid-cols-2 gap-4 mt-8">
          <div className="p-6 bg-surface rounded-lg border border-border">
            <div className="text-3xl font-bold text-accent">{notesLength}</div>
            <div className="text-sm text-text-secondary">{t('notes.title')}</div>
          </div>
          <div className="p-6 bg-surface rounded-lg border border-border">
            <div className="text-3xl font-bold text-accent">{projectsLength}</div>
            <div className="text-sm text-text-secondary">{t('projects.title')}</div>
          </div>
        </div>

        {notesLength === 0 && (
          <div className="mt-8 space-y-4">
            <p className="text-text-secondary">{t('notes.emptyDescription')}</p>
            <div className="flex gap-4 justify-center">
              <Button size="lg" onClick={() => setShowCreatePageModal(true)}>
                <FileText className="w-5 h-5" />
                {t('sidebar.newNote')}
              </Button>
              <Button variant="outline" size="lg" onClick={() => setShowCreateProjectModal(true)}>
                <FolderPlus className="w-5 h-5" />
                {t('sidebar.newProject')}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
