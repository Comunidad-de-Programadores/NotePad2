import { useState, useEffect, useMemo, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '@/store/useAppStore'
import { useNotesStore } from '@/store/useNotesStore'
import {
  Dialog,
  DialogContent,
} from '@/components/ui/dialog'
import {
  Search,
  FileText,
  PlusCircle,
  Moon,
  Sun,
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

interface CommandItem {
  id: string
  type: 'page' | 'command'
  title: string
  subtitle?: string
  icon: React.ReactNode
  action: () => void
  shortcut?: string
}

// Fuzzy search implementation
function fuzzyMatch(text: string, query: string): { matches: boolean; score: number } {
  if (!query) return { matches: true, score: 0 }

  const textLower = text.toLowerCase()
  const queryLower = query.toLowerCase()

  // Exact match gets highest score
  if (textLower.includes(queryLower)) {
    return { matches: true, score: 100 }
  }

  // Fuzzy match
  let queryIndex = 0
  let score = 0
  let consecutiveMatches = 0

  for (let i = 0; i < textLower.length && queryIndex < queryLower.length; i++) {
    if (textLower[i] === queryLower[queryIndex]) {
      score += 1 + consecutiveMatches
      consecutiveMatches++
      queryIndex++
    } else {
      consecutiveMatches = 0
    }
  }

  const matches = queryIndex === queryLower.length
  return { matches, score }
}

export function CommandPalette() {
  const { t } = useTranslation()
  const { commandPaletteOpen, setCommandPaletteOpen, setShowCreatePageModal, theme, setTheme } = useAppStore()
  const { notes, projects, selectNote, selectProject } = useNotesStore()

  const [query, setQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)

  // Build command items
  const allItems = useMemo((): CommandItem[] => {
    const items: CommandItem[] = []

    // Add pages
    notes.forEach((note) => {
      const project = projects.find((p) => p.id === note.projectId)
      items.push({
        id: `page-${note.id}`,
        type: 'page',
        title: note.title || t('common.untitled'),
        subtitle: project?.name,
        icon: <FileText className="w-4 h-4" />,
        action: () => {
          selectProject(note.projectId)
          selectNote(note.id)
          setCommandPaletteOpen(false)
        },
      })
    })

    // Add commands
    items.push({
      id: 'command-new-page',
      type: 'command',
      title: t('search.createNewPage'),
      icon: <PlusCircle className="w-4 h-4" />,
      action: () => {
        setCommandPaletteOpen(false)
        setShowCreatePageModal(true)
      },
      shortcut: 'Ctrl+N',
    })

    items.push({
      id: 'command-toggle-theme',
      type: 'command',
      title: t('search.toggleDarkMode'),
      icon: theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />,
      action: () => {
        setTheme(theme === 'dark' ? 'light' : 'dark')
        setCommandPaletteOpen(false)
      },
      shortcut: 'Ctrl+Shift+L',
    })

    return items
  }, [notes, projects, t, selectNote, selectProject, setCommandPaletteOpen, setShowCreatePageModal, theme, setTheme])

  // Filter and sort items based on query
  const filteredItems = useMemo(() => {
    if (!query) {
      // When no query, show recent items first, then all items
      return allItems
    }

    const results = allItems
      .map((item) => {
        const titleMatch = fuzzyMatch(item.title, query)
        const subtitleMatch = item.subtitle ? fuzzyMatch(item.subtitle, query) : { matches: false, score: 0 }
        const matches = titleMatch.matches || subtitleMatch.matches
        const score = Math.max(titleMatch.score, subtitleMatch.score)

        return { item, matches, score }
      })
      .filter((result) => result.matches)
      .sort((a, b) => b.score - a.score)
      .map((result) => result.item)

    return results
  }, [query, allItems])

  // Group items by type
  const groupedItems = useMemo(() => {
    const pages = filteredItems.filter((item) => item.type === 'page')
    const commands = filteredItems.filter((item) => item.type === 'command')

    return { pages, commands }
  }, [filteredItems])

  // Reset selection when filtered items change
  useEffect(() => {
    setSelectedIndex(0)
  }, [filteredItems])

  // Reset query when modal closes
  useEffect(() => {
    if (!commandPaletteOpen) {
      setQuery('')
      setSelectedIndex(0)
    }
  }, [commandPaletteOpen])

  // Handle keyboard navigation
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setSelectedIndex((prev) => (prev + 1) % filteredItems.length)
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setSelectedIndex((prev) => (prev === 0 ? filteredItems.length - 1 : prev - 1))
      } else if (e.key === 'Enter') {
        e.preventDefault()
        if (filteredItems[selectedIndex]) {
          filteredItems[selectedIndex].action()
        }
      } else if (e.key === 'Escape') {
        setCommandPaletteOpen(false)
      }
    },
    [filteredItems, selectedIndex, setCommandPaletteOpen]
  )

  // Handle item click
  const handleItemClick = useCallback((item: CommandItem) => {
    item.action()
  }, [])

  return (
    <Dialog open={commandPaletteOpen} onOpenChange={setCommandPaletteOpen}>
      <DialogContent className="sm:max-w-2xl p-0 gap-0 overflow-hidden">
        {/* Search Input */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-border">
          <Search className="w-5 h-5 text-text-secondary" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={t('search.commandPlaceholder')}
            className="flex-1 bg-transparent text-text-primary placeholder:text-text-secondary focus:outline-none"
            autoFocus
          />
        </div>

        {/* Results */}
        <div className="max-h-[400px] overflow-y-auto">
          {filteredItems.length === 0 ? (
            <div className="px-4 py-8 text-center text-text-secondary">
              {t('search.noResults')}
            </div>
          ) : (
            <div className="py-2">
              {/* Pages Section */}
              {groupedItems.pages.length > 0 && (
                <div className="mb-2">
                  <div className="px-4 py-2 text-xs font-semibold text-text-secondary">
                    {t('search.pages')}
                  </div>
                  <AnimatePresence mode="popLayout">
                    {groupedItems.pages.map((item) => {
                      const globalIndex = filteredItems.indexOf(item)
                      return (
                        <CommandPaletteItem
                          key={item.id}
                          item={item}
                          isSelected={globalIndex === selectedIndex}
                          onClick={() => handleItemClick(item)}
                          onMouseEnter={() => setSelectedIndex(globalIndex)}
                        />
                      )
                    })}
                  </AnimatePresence>
                </div>
              )}

              {/* Commands Section */}
              {groupedItems.commands.length > 0 && (
                <div>
                  <div className="px-4 py-2 text-xs font-semibold text-text-secondary">
                    {t('search.commands')}
                  </div>
                  <AnimatePresence mode="popLayout">
                    {groupedItems.commands.map((item) => {
                      const globalIndex = filteredItems.indexOf(item)
                      return (
                        <CommandPaletteItem
                          key={item.id}
                          item={item}
                          isSelected={globalIndex === selectedIndex}
                          onClick={() => handleItemClick(item)}
                          onMouseEnter={() => setSelectedIndex(globalIndex)}
                        />
                      )
                    })}
                  </AnimatePresence>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2 bg-surface border-t border-border">
          <div className="flex items-center gap-4 text-xs text-text-secondary">
            <div className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 bg-background border border-border rounded text-xs">↑↓</kbd>
              <span>{t('sidebar.navigate')}</span>
            </div>
            <div className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 bg-background border border-border rounded text-xs">Enter</kbd>
              <span>{t('sidebar.select')}</span>
            </div>
            <div className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 bg-background border border-border rounded text-xs">Esc</kbd>
              <span>{t('common.close')}</span>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// Command Palette Item Component
function CommandPaletteItem({
  item,
  isSelected,
  onClick,
  onMouseEnter,
}: {
  item: CommandItem
  isSelected: boolean
  onClick: () => void
  onMouseEnter: () => void
}) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClick}
      onMouseEnter={onMouseEnter}
      className={`flex items-center justify-between px-4 py-2 cursor-pointer transition-colors ${
        isSelected ? 'bg-accent/10 border-l-2 border-accent' : 'hover:bg-border/50'
      }`}
    >
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <div className={`flex-shrink-0 ${isSelected ? 'text-accent' : 'text-text-secondary'}`}>
          {item.icon}
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-sm text-text-primary truncate">{item.title}</div>
          {item.subtitle && (
            <div className="text-xs text-text-secondary truncate">{item.subtitle}</div>
          )}
        </div>
      </div>
      {item.shortcut && (
        <div className="flex-shrink-0 ml-2">
          <kbd className="px-2 py-1 bg-background border border-border rounded text-xs text-text-secondary">
            {item.shortcut}
          </kbd>
        </div>
      )}
    </motion.div>
  )
}
