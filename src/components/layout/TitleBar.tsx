import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Minus, Square, X, Maximize2 } from 'lucide-react'

export function TitleBar() {
  const { t } = useTranslation()
  const [isMaximized, setIsMaximized] = useState(false)
  const [isElectron, setIsElectron] = useState(false)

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
    <div className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between h-8 bg-surface border-b border-border select-none">
      {/* Draggable region - app title */}
      <div
        className="flex items-center gap-2 px-3 h-full flex-1"
        style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
      >
        {/* App icon */}
        <div className="w-4 h-4 rounded bg-gradient-to-br from-accent to-accent-hover flex items-center justify-center">
          <span className="text-[10px] font-bold text-white">B</span>
        </div>
        {/* App name */}
        <span className="text-xs font-medium text-text-secondary">
          {t('app.name', { defaultValue: 'Bloc de Notas 2' })}
        </span>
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
          className="w-11 h-full flex items-center justify-center text-text-secondary hover:bg-red-500 hover:text-white transition-colors"
          title={t('window.close', { defaultValue: 'Cerrar' })}
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}
