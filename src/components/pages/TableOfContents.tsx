/**
 * Table of Contents Component
 * Shows navigable table of contents based on headings
 * Module 11: HU-041
 */

import { useEffect, useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { List, Settings, ChevronRight, ChevronDown } from 'lucide-react'
import { useNotesStore } from '@/store/useNotesStore'
import { useAppStore } from '@/store/useAppStore'
import { extractHeadings, scrollToAnchor } from '@/lib/tocUtils'
import type { TocSettings } from '@/types/note'

interface TableOfContentsProps {
  noteId: string
  content: string
}

export function TableOfContents({ noteId, content }: TableOfContentsProps) {
  const { getTocSettings, updateTocSettings } = useNotesStore()
  const { showTocSettings, setShowTocSettings } = useAppStore()

  const [activeHeadingId, setActiveHeadingId] = useState<string | null>(null)
  const [isCollapsed, setIsCollapsed] = useState(false)

  const settings = getTocSettings(noteId) || {
    enabled: true,
    maxLevel: 3,
    style: 'list',
    position: 'sidebar'
  }

  const headings = useMemo(() => {
    if (!settings.enabled) return []
    return extractHeadings(content, settings.maxLevel)
  }, [content, settings.enabled, settings.maxLevel])

  // Track scroll position to highlight active heading
  useEffect(() => {
    if (headings.length === 0) return

    const handleScroll = () => {
      const scrollPosition = window.scrollY + 100

      // Find the active heading based on scroll position
      let active: string | null = null
      for (const heading of headings) {
        const element = document.getElementById(heading.anchor)
        if (element && element.offsetTop <= scrollPosition) {
          active = heading.id
        }
      }

      setActiveHeadingId(active)
    }

    window.addEventListener('scroll', handleScroll)
    handleScroll() // Initial check

    return () => window.removeEventListener('scroll', handleScroll)
  }, [headings])

  const handleHeadingClick = (anchor: string) => {
    scrollToAnchor(anchor)
  }

  const handleToggleEnabled = () => {
    updateTocSettings(noteId, { enabled: !settings.enabled })
  }

  const handleUpdateMaxLevel = (level: 1 | 2 | 3) => {
    updateTocSettings(noteId, { maxLevel: level })
  }

  const handleUpdateStyle = (style: TocSettings['style']) => {
    updateTocSettings(noteId, { style })
  }

  if (!settings.enabled) {
    return (
      <div className="p-4 bg-background-secondary rounded-lg border border-border">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2 text-text-secondary">
            <List className="w-5 h-5" />
            <span className="font-medium">Tabla de Contenidos</span>
          </div>
          <button
            onClick={handleToggleEnabled}
            className="text-sm text-primary hover:underline"
          >
            Habilitar
          </button>
        </div>
        <p className="text-sm text-text-secondary">
          Genera un índice navegable basado en los títulos del documento
        </p>
      </div>
    )
  }

  if (headings.length === 0) {
    return (
      <div className="p-4 bg-background-secondary rounded-lg border border-border">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2 text-text-secondary">
            <List className="w-5 h-5" />
            <span className="font-medium">Tabla de Contenidos</span>
          </div>
          <button
            onClick={() => setShowTocSettings(!showTocSettings)}
            className="p-1.5 hover:bg-background-hover rounded transition-colors"
          >
            <Settings className="w-4 h-4 text-text-secondary" />
          </button>
        </div>
        <p className="text-sm text-text-secondary">
          No hay encabezados en este documento. Agrega títulos (H1, H2, H3) para generar la tabla de contenidos.
        </p>
      </div>
    )
  }

  return (
    <div className="sticky top-4 space-y-2">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2 bg-background-secondary rounded-lg border border-border">
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="flex items-center gap-2 text-text-primary font-medium hover:text-primary transition-colors"
        >
          {isCollapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <ChevronDown className="w-4 h-4" />
          )}
          <List className="w-5 h-5" />
          <span>Tabla de Contenidos</span>
          <span className="text-xs text-text-secondary">({headings.length})</span>
        </button>
        <button
          onClick={() => setShowTocSettings(!showTocSettings)}
          className="p-1.5 hover:bg-background-hover rounded transition-colors"
        >
          <Settings className="w-4 h-4 text-text-secondary" />
        </button>
      </div>

      {/* Settings panel */}
      <AnimatePresence>
        {showTocSettings && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="p-4 bg-background-secondary rounded-lg border border-border space-y-4">
              <div>
                <label className="text-sm font-medium text-text-primary block mb-2">
                  Niveles de encabezados
                </label>
                <div className="flex gap-2">
                  {[1, 2, 3].map((level) => (
                    <button
                      key={level}
                      onClick={() => handleUpdateMaxLevel(level as 1 | 2 | 3)}
                      className={`flex-1 px-3 py-2 text-sm rounded transition-colors ${
                        settings.maxLevel === level
                          ? 'bg-primary text-white'
                          : 'bg-background-hover text-text-secondary hover:bg-background-hover/80'
                      }`}
                    >
                      H1-H{level}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-text-primary block mb-2">
                  Estilo
                </label>
                <div className="flex gap-2">
                  {(['list', 'numbered', 'minimal'] as const).map((style) => (
                    <button
                      key={style}
                      onClick={() => handleUpdateStyle(style)}
                      className={`flex-1 px-3 py-2 text-sm rounded transition-colors ${
                        settings.style === style
                          ? 'bg-primary text-white'
                          : 'bg-background-hover text-text-secondary hover:bg-background-hover/80'
                      }`}
                    >
                      {style === 'list' ? 'Lista' : style === 'numbered' ? 'Numerado' : 'Minimal'}
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={handleToggleEnabled}
                className="w-full px-3 py-2 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors"
              >
                Deshabilitar tabla de contenidos
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Headings list */}
      <AnimatePresence>
        {!isCollapsed && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <nav className="p-3 bg-background-secondary rounded-lg border border-border">
              {settings.style === 'numbered' ? (
                <ol className="space-y-1 list-decimal list-inside">
                  {headings.map((heading) => (
                    <li
                      key={heading.id}
                      style={{ marginLeft: `${(heading.level - 1) * 16}px` }}
                    >
                      <button
                        onClick={() => handleHeadingClick(heading.anchor)}
                        className={`text-left text-sm hover:text-primary transition-colors ${
                          activeHeadingId === heading.id
                            ? 'text-primary font-medium'
                            : 'text-text-secondary'
                        }`}
                      >
                        {heading.text}
                      </button>
                    </li>
                  ))}
                </ol>
              ) : (
                <ul className="space-y-1">
                  {headings.map((heading) => (
                    <li
                      key={heading.id}
                      style={{ marginLeft: `${(heading.level - 1) * 16}px` }}
                    >
                      <button
                        onClick={() => handleHeadingClick(heading.anchor)}
                        className={`flex items-start gap-2 text-left text-sm hover:text-primary transition-colors w-full ${
                          activeHeadingId === heading.id
                            ? 'text-primary font-medium'
                            : 'text-text-secondary'
                        }`}
                      >
                        {settings.style === 'list' && (
                          <span className="text-text-secondary">•</span>
                        )}
                        <span className="flex-1">{heading.text}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
