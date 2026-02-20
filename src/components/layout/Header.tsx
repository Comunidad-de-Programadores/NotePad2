import { useTranslation } from 'react-i18next'
import { motion } from 'framer-motion'
import {
  Menu,
  HelpCircle,
  Search,
  Settings,
  Command,
  ChevronRight,
  Home,
  FileText,
} from 'lucide-react'
import { ThemeToggle } from '@/components/ui/ThemeToggle'
import { Button } from '@/components/ui/Button'
import { useAppStore } from '@/store/useAppStore'
import { useNotesStore } from '@/store/useNotesStore'
import { useResponsive } from '@/hooks/useResponsive'

export function Header() {
  const { t } = useTranslation()
  const { isMobile } = useResponsive()
  const {
    sidebarOpen,
    setSidebarOpen,
    setCommandPaletteOpen,
    setShowSettingsModal,
    setSettingsActiveTab,
    focusModeEnabled,
    favoritesViewActive,
  } = useAppStore()

  const {
    selectedProjectId,
    selectedNoteId,
    projects,
    notes,
  } = useNotesStore()

  // Get current context for breadcrumb
  const currentProject = projects.find(p => p.id === selectedProjectId)
  const currentNote = notes.find(n => n.id === selectedNoteId)

  // Check if running in Electron for titlebar offset
  const isElectron = typeof window !== 'undefined' && !!(window as any).electronAPI?.window

  // Don't render in focus mode
  if (focusModeEnabled) {
    return null
  }

  return (
    <motion.header
      initial={{ y: -10, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className={`fixed right-0 z-40 transition-all duration-200 ${
        isElectron ? 'top-8' : 'top-0'
      } ${
        !isMobile && sidebarOpen ? 'left-[280px]' : 'left-0'
      }`}
    >
      <div className="mx-4 mt-3">
        <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-surface/80 backdrop-blur-xl border border-border/50 shadow-sm">
          {/* Left section: Menu button + Breadcrumb */}
          <div className="flex items-center gap-3 min-w-0 flex-1">
            {/* Menu button - visible on mobile or when sidebar is hidden */}
            {(isMobile || !sidebarOpen) && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setSidebarOpen(true)}
                className="flex-shrink-0 w-9 h-9 rounded-lg hover:bg-accent/10"
              >
                <Menu className="w-5 h-5" />
              </Button>
            )}

            {/* Breadcrumb navigation */}
            <nav className="flex items-center gap-1.5 text-sm min-w-0 overflow-hidden">
              <button
                onClick={() => {
                  useNotesStore.getState().selectProject('')
                  useAppStore.getState().setFavoritesViewActive(false)
                }}
                className="flex items-center gap-1.5 text-text-secondary hover:text-accent transition-colors flex-shrink-0"
              >
                <Home className="w-4 h-4" />
                {!isMobile && <span>{t('sidebar.home')}</span>}
              </button>

              {favoritesViewActive && (
                <>
                  <ChevronRight className="w-3.5 h-3.5 text-text-secondary/50 flex-shrink-0" />
                  <span className="text-text-primary font-medium truncate">
                    {t('sidebar.favorites')}
                  </span>
                </>
              )}

              {currentProject && !favoritesViewActive && (
                <>
                  <ChevronRight className="w-3.5 h-3.5 text-text-secondary/50 flex-shrink-0" />
                  <button
                    onClick={() => {
                      useNotesStore.getState().selectProject(currentProject.id)
                      useNotesStore.getState().selectNote('')
                    }}
                    className="flex items-center gap-1.5 text-text-secondary hover:text-accent transition-colors truncate max-w-[120px] md:max-w-[180px]"
                    title={currentProject.name}
                  >
                    <span style={{ color: currentProject.color }}>{currentProject.icon}</span>
                    <span className="truncate">{currentProject.name}</span>
                  </button>
                </>
              )}

              {currentNote && (
                <>
                  <ChevronRight className="w-3.5 h-3.5 text-text-secondary/50 flex-shrink-0" />
                  <span className="flex items-center gap-1.5 text-text-primary font-medium truncate max-w-[100px] md:max-w-[200px]" title={currentNote.title}>
                    <FileText className="w-3.5 h-3.5 text-text-secondary flex-shrink-0" />
                    <span className="truncate">{currentNote.title || t('pages.untitled')}</span>
                  </span>
                </>
              )}
            </nav>
          </div>

          {/* Right section: Action buttons */}
          <div className="flex items-center gap-1">
            {/* Search/Command Palette button */}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setCommandPaletteOpen(true)}
              className="w-9 h-9 rounded-lg hover:bg-accent/10"
              title={`${t('sidebar.search')} (${navigator.platform.includes('Mac') ? '⌘' : 'Ctrl'}+K)`}
            >
              {isMobile ? (
                <Search className="w-5 h-5 text-text-secondary" />
              ) : (
                <Command className="w-5 h-5 text-text-secondary" />
              )}
            </Button>

            {/* Settings button - desktop only */}
            {!isMobile && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowSettingsModal(true)}
                className="w-9 h-9 rounded-lg hover:bg-accent/10"
                title={`${t('sidebar.settings')} (${navigator.platform.includes('Mac') ? '⌘' : 'Ctrl'}+,)`}
              >
                <Settings className="w-5 h-5 text-text-secondary" />
              </Button>
            )}

            {/* Help button */}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => {
                setSettingsActiveTab('help')
                setShowSettingsModal(true)
              }}
              className="w-9 h-9 rounded-lg hover:bg-accent/10"
              title={`${t('common.help', { defaultValue: 'Ayuda' })} (F1)`}
            >
              <HelpCircle className="w-5 h-5 text-text-secondary" />
            </Button>

            {/* Separator */}
            <div className="w-px h-5 bg-border/50 mx-1" />

            {/* Theme toggle */}
            <ThemeToggle />
          </div>
        </div>
      </div>
    </motion.header>
  )
}
