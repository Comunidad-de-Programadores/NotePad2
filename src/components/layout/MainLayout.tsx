import { useEffect, lazy, Suspense } from 'react'
import { Sidebar } from './Sidebar'
import { SidebarSearchModal } from './SidebarSearchModal'
import { Header } from './Header'
import { TitleBar } from './TitleBar'
import { CreateProjectModal } from '@/components/projects/CreateProjectModal'
import { EditProjectModal } from '@/components/projects/EditProjectModal'
import { DeleteProjectModal } from '@/components/projects/DeleteProjectModal'
import { CommandPalette } from '@/components/editor/CommandPalette'
import { GitStatusBar } from '@/components/git/GitStatusBar'
import { BottomNavBar } from '@/components/mobile/BottomNavBar'
import { useAppStore } from '@/store/useAppStore'
import { useNotesStore } from '@/store/useNotesStore'
import { useResponsive } from '@/hooks/useResponsive'
import { useTouchGestures } from '@/hooks/useTouchGestures'

// Lazy loaded components para mejor performance
const SettingsModal = lazy(() => import('@/components/settings/SettingsModal').then(m => ({ default: m.SettingsModal })))
const GitPanel = lazy(() => import('@/components/git/GitPanel').then(m => ({ default: m.GitPanel })))

interface MainLayoutProps {
  children: React.ReactNode
}

export function MainLayout({ children }: MainLayoutProps) {
  const { isMobile } = useResponsive()
  const {
    setSidebarOpen,
    setShowEditProjectModal,
    setEditingProjectId,
    setCommandPaletteOpen,
    setShowSettingsModal,
    setSettingsActiveTab,
    toggleFocusMode,
    setFocusModeEnabled,
    focusModeEnabled,
    toggleGitPanel,
    setSearchPanelMode,
    setSearchPanelOpen,
  } = useAppStore()
  const { selectedProjectId } = useNotesStore()

  // HU-032: Touch gestures for mobile
  useTouchGestures({
    onSwipeRight: () => {
      if (isMobile) {
        setSidebarOpen(true)
      }
    },
    onSwipeLeft: () => {
      if (isMobile) {
        setSidebarOpen(false)
      }
    },
    threshold: 100,
  })

  // Global keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Esc: Exit focus mode (HU-048)
      if (e.key === 'Escape' && focusModeEnabled) {
        e.preventDefault()
        setFocusModeEnabled(false)
        return
      }

      // Ctrl/Cmd + Shift + M: Toggle focus mode (HU-048)
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && (e.key === 'M' || e.key === 'm')) {
        e.preventDefault()
        toggleFocusMode()
        return
      }

      // Ctrl/Cmd + Shift + F: Open global search
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && (e.key === 'F' || e.key === 'f')) {
        e.preventDefault()
        setSearchPanelMode('find')
        setSearchPanelOpen(true)
        return
      }

      // F1: Open help documentation (HU-056)
      if (e.key === 'F1') {
        e.preventDefault()
        setSettingsActiveTab('help')
        setShowSettingsModal(true)
        return
      }

      // Ctrl/Cmd + K: Open command palette (HU-027)
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setCommandPaletteOpen(true)
      }

      // Ctrl/Cmd + E: Edit active project
      if ((e.metaKey || e.ctrlKey) && e.key === 'e' && selectedProjectId) {
        e.preventDefault()
        setEditingProjectId(selectedProjectId)
        setShowEditProjectModal(true)
      }

      // Ctrl/Cmd + ,: Open settings (HU-035)
      if ((e.metaKey || e.ctrlKey) && e.key === ',') {
        e.preventDefault()
        setShowSettingsModal(true)
      }

      // Ctrl/Cmd + G: Toggle Git panel (HU-067)
      if ((e.metaKey || e.ctrlKey) && e.key === 'g') {
        e.preventDefault()
        toggleGitPanel()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [setCommandPaletteOpen, setShowEditProjectModal, setEditingProjectId, setShowSettingsModal, setSettingsActiveTab, selectedProjectId, toggleFocusMode, setFocusModeEnabled, focusModeEnabled, toggleGitPanel, setSearchPanelMode, setSearchPanelOpen])

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-background">
      {/* Custom Title Bar for Electron */}
      <TitleBar />

      {/* Main app container */}
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar - hidden in focus mode */}
        {!focusModeEnabled && <Sidebar />}

        {/* Modern Header Bar */}
        <Header />

        <main className={`relative flex-1 overflow-y-auto ${focusModeEnabled ? 'focus-mode' : ''}`}>
          {/* Main content with padding for header (when visible) and mobile nav */}
          <div className={`${focusModeEnabled ? 'pt-0' : 'pt-16'} pb-20 md:pb-0`}>
            {children}
          </div>
        </main>

        {/* HU-073: Git Status Bar - hidden in focus mode and on mobile */}
        {!focusModeEnabled && !isMobile && <GitStatusBar />}
      </div>

      {/* HU-034: Mobile bottom navigation */}
      <BottomNavBar />

      {/* Modals */}
      <CreateProjectModal />
      <EditProjectModal />
      <DeleteProjectModal />
      <SidebarSearchModal />
      <CommandPalette />
      <Suspense fallback={<div />}>
        <SettingsModal />
      </Suspense>

      {/* HU-067: Git Control Panel */}
      <Suspense fallback={<div />}>
        <GitPanel />
      </Suspense>
    </div>
  )
}
