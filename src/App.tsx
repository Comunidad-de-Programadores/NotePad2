import { useEffect } from 'react'
import { ThemeProvider } from '@/contexts/ThemeProvider'
import { ToastProvider } from '@/contexts/ToastProvider'
import { WorkspaceProvider } from '@/contexts/WorkspaceProvider'
import { ErrorBoundaryWrapper } from '@/components/ui/error-boundary'
import { MainLayout } from '@/components/layout/MainLayout'
import { CreateProjectModal } from '@/components/projects/CreateProjectModal'
import { CreatePageModal } from '@/components/pages/CreatePageModal'
import { useAppStore } from '@/store/useAppStore'
import { useNotesStore } from '@/store/useNotesStore'
import { useAppearanceStyles } from '@/hooks/useAppearanceStyles'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { Home } from './pages/Home'

function App() {
  console.log('[App] Rendering...');

  // Apply dynamic appearance settings
  useAppearanceStyles()

  // Update document title based on language
  useDocumentTitle()

  const { setShowCreateProjectModal, setShowCreatePageModal, setVariablesPanelOpen, variablesPanelOpen } = useAppStore()
  const { selectedProjectId, selectedNoteId } = useNotesStore()

  // Global keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl/Cmd + Shift + N to create new project
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'N') {
        e.preventDefault()
        setShowCreateProjectModal(true)
      }

      // Ctrl/Cmd + N to create new page (when a project is selected)
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key === 'n' && selectedProjectId) {
        e.preventDefault()
        setShowCreatePageModal(true)
      }

      // Ctrl/Cmd + Shift + V to toggle variables panel (when a page is selected)
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'V' && selectedNoteId) {
        e.preventDefault()
        setVariablesPanelOpen(!variablesPanelOpen)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [setShowCreateProjectModal, setShowCreatePageModal, selectedProjectId, setVariablesPanelOpen, variablesPanelOpen, selectedNoteId])

  return (
    <ErrorBoundaryWrapper>
      <ThemeProvider>
        <ToastProvider position="top-right">
          <WorkspaceProvider>
            <MainLayout>
              <Home />
            </MainLayout>
            <CreateProjectModal />
            <CreatePageModal />
          </WorkspaceProvider>
        </ToastProvider>
      </ThemeProvider>
    </ErrorBoundaryWrapper>
  )
}

export default App
