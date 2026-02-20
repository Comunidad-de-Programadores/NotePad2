import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Minus, Square, X, Maximize2 } from 'lucide-react'
import { useNotesStore } from '@/store/useNotesStore'

export function TitleBar() {
  const { t } = useTranslation()
  const [isMaximized, setIsMaximized] = useState(false)
  const [isElectron, setIsElectron] = useState(false)
  const [closeHovered, setCloseHovered] = useState(false)
  const { notes, selectedNoteId, selectedProjectId, projects } = useNotesStore()

  const selectedPage = notes.find((n) => n.id === selectedNoteId)
  const selectedProject = projects.find((p) => p.id === selectedProjectId)

  useEffect(() => {
    // Check if running in Electron
    const electronAPI = (window as any).electronAPI
    if (electronAPI?.window) {
      setIsElectron(true)

      // Get initial maximized state
      electronAPI.window.isMaximized().then((maximized: boolean) => {
        setIsMaximized(maximized)
      })

      // Listen for maximize/unmaximize events
      electronAPI.window.onMaximizedChange((maximized: boolean) => {
        setIsMaximized(maximized)
      })

      return () => {
        electronAPI.window.removeMaximizedChangeListener()
      }
    }
  }, [])

  // Don't render if not in Electron
  if (!isElectron) {
    return null
  }

  const handleMinimize = () => {
    ;(window as any).electronAPI?.window?.minimize()
  }

  const handleMaximize = () => {
    ;(window as any).electronAPI?.window?.maximize()
  }

  const handleClose = () => {
    ;(window as any).electronAPI?.window?.close()
  }

  return (
    <div className="w-full z-50 flex items-center justify-between h-8 bg-surface border-b border-border select-none flex-shrink-0">
      {/* Draggable region - app title + breadcrumb */}
      <div
        className="flex items-center gap-2 px-3 h-full flex-1 min-w-0"
        style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
      >
        {/* App icon — SVG notebook */}
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" className="flex-shrink-0">
          <defs>
            <linearGradient id="titlebar-logo-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="var(--color-accent)" />
              <stop offset="100%" stopColor="var(--color-accent-hover)" />
            </linearGradient>
          </defs>
          <rect x="2" y="1" width="11" height="14" rx="2" fill="url(#titlebar-logo-grad)" />
          <rect x="4" y="4" width="7" height="1.2" rx="0.6" fill="white" fillOpacity="0.9" />
          <rect x="4" y="7" width="7" height="1.2" rx="0.6" fill="white" fillOpacity="0.7" />
          <rect x="4" y="10" width="4" height="1.2" rx="0.6" fill="white" fillOpacity="0.5" />
          <rect x="0.5" y="3" width="2" height="10" rx="1" fill="var(--color-accent-hover)" />
        </svg>

        {/* Breadcrumb: App name > Project > Page */}
        <div className="flex items-center gap-1 min-w-0">
          <span className="text-xs font-medium text-text-secondary flex-shrink-0">
            {t('app.name', { defaultValue: 'Bloc de Notas 2' })}
          </span>
          {selectedProject && (
            <>
              <span className="text-text-secondary opacity-40 text-xs flex-shrink-0">›</span>
              <span className="text-xs text-text-secondary truncate max-w-[120px] flex-shrink-0">
                {selectedProject.icon} {selectedProject.name}
              </span>
            </>
          )}
          {selectedPage && (
            <>
              <span className="text-text-secondary opacity-40 text-xs flex-shrink-0">›</span>
              <span className="text-xs text-text-primary font-medium truncate max-w-[160px]">
                {selectedPage.icon} {selectedPage.title}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Window controls */}
      <div
        className="flex items-center h-full"
        style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
      >
        {/* Minimize button */}
        <button
          onClick={handleMinimize}
          className="w-11 h-full flex items-center justify-center text-text-secondary hover:bg-border/50 transition-colors"
          title={t('window.minimize', { defaultValue: 'Minimizar' })}
        >
          <Minus className="w-4 h-4" />
        </button>

        {/* Maximize/Restore button */}
        <button
          onClick={handleMaximize}
          className="w-11 h-full flex items-center justify-center text-text-secondary hover:bg-border/50 transition-colors"
          title={isMaximized
            ? t('window.restore', { defaultValue: 'Restaurar' })
            : t('window.maximize', { defaultValue: 'Maximizar' })
          }
        >
          {isMaximized ? (
            <Maximize2 className="w-3.5 h-3.5" />
          ) : (
            <Square className="w-3.5 h-3.5" />
          )}
        </button>

        {/* Close button */}
        <button
          onClick={handleClose}
          onMouseEnter={() => setCloseHovered(true)}
          onMouseLeave={() => setCloseHovered(false)}
          className="w-11 h-full flex items-center justify-center transition-colors"
          style={{
            backgroundColor: closeHovered ? '#ef4444' : 'transparent',
            color: closeHovered ? '#ffffff' : 'var(--color-text-secondary)',
          }}
          title={t('window.close', { defaultValue: 'Cerrar' })}
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}
