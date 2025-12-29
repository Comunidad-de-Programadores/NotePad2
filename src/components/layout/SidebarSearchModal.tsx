import { useState, useEffect, useMemo, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { Search, FileText, X } from 'lucide-react'
import { useAppStore } from '@/store/useAppStore'
import { useNotesStore } from '@/store/useNotesStore'
import * as Dialog from '@radix-ui/react-dialog'
import { motion } from 'framer-motion'

export function SidebarSearchModal() {
  const { t } = useTranslation()
  const { sidebarSearchOpen, setSidebarSearchOpen, sidebarSearchQuery, setSidebarSearchQuery } =
    useAppStore()
  const { projects, notes, selectProject, selectNote } = useNotesStore()

  const [selectedIndex, setSelectedIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  // Filter projects and notes based on search query
  const searchResults = useMemo(() => {
    const query = sidebarSearchQuery.toLowerCase().trim()

    if (!query) {
      return {
        projects: projects.filter((p) => !p.isArchived).slice(0, 5),
        notes: notes.slice(0, 5),
      }
    }

    const filteredProjects = projects
      .filter((p) => !p.isArchived && (
        p.name.toLowerCase().includes(query) ||
        p.description.toLowerCase().includes(query)
      ))
      .slice(0, 5)

    const filteredNotes = notes
      .filter((n) =>
        n.title.toLowerCase().includes(query) || n.content.toLowerCase().includes(query)
      )
      .slice(0, 5)

    return { projects: filteredProjects, notes: filteredNotes }
  }, [sidebarSearchQuery, projects, notes])

  const totalResults = searchResults.projects.length + searchResults.notes.length

  // Focus input when modal opens
  useEffect(() => {
    if (sidebarSearchOpen) {
      setTimeout(() => inputRef.current?.focus(), 100)
      setSelectedIndex(0)
    }
  }, [sidebarSearchOpen])

  // Handle keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelectedIndex((prev) => (prev + 1) % totalResults)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelectedIndex((prev) => (prev - 1 + totalResults) % totalResults)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      handleSelect(selectedIndex)
    }
  }

  const handleSelect = (index: number) => {
    if (index < searchResults.projects.length) {
      // Select project
      const project = searchResults.projects[index]
      selectProject(project.id)
    } else {
      // Select note
      const noteIndex = index - searchResults.projects.length
      const note = searchResults.notes[noteIndex]
      selectNote(note.id)
      selectProject(note.projectId)
    }

    // Close modal
    setSidebarSearchOpen(false)
    setSidebarSearchQuery('')
  }

  return (
    <Dialog.Root open={sidebarSearchOpen} onOpenChange={setSidebarSearchOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-overlay backdrop-blur-sm z-50" />
        <Dialog.Content
          className="fixed top-[20%] left-1/2 -translate-x-1/2 bg-surface border border-border rounded-lg shadow-xl w-full max-w-2xl z-50 overflow-hidden"
          onKeyDown={handleKeyDown}
        >
          {/* Search Input */}
          <div className="flex items-center gap-3 p-4 border-b border-border">
            <Search className="w-5 h-5 text-text-secondary" />
            <input
              ref={inputRef}
              type="text"
              value={sidebarSearchQuery}
              onChange={(e) => setSidebarSearchQuery(e.target.value)}
              placeholder={t('sidebar.searchPlaceholder')}
              className="flex-1 bg-transparent text-text-primary placeholder-text-secondary outline-none"
            />
            {sidebarSearchQuery && (
              <button
                onClick={() => setSidebarSearchQuery('')}
                className="text-text-secondary hover:text-text-primary transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Results */}
          <div ref={listRef} className="max-h-[400px] overflow-y-auto">
            {totalResults === 0 ? (
              <div className="p-8 text-center text-text-secondary">
                <Search className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>{t('sidebar.noResults')}</p>
              </div>
            ) : (
              <div className="p-2">
                {/* Projects Section */}
                {searchResults.projects.length > 0 && (
                  <div className="mb-2">
                    <h3 className="px-3 py-2 text-xs font-semibold text-text-secondary uppercase tracking-wider">
                      {t('sidebar.projects')}
                    </h3>
                    <div className="space-y-1">
                      {searchResults.projects.map((project, index) => (
                        <motion.button
                          key={project.id}
                          onClick={() => handleSelect(index)}
                          className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-left transition-colors ${
                            selectedIndex === index
                              ? 'bg-accent/10 text-accent'
                              : 'text-text-primary hover:bg-border/50'
                          }`}
                          initial={false}
                          animate={{
                            backgroundColor: selectedIndex === index ? 'var(--color-accent-hover)' : 'transparent',
                          }}
                        >
                          <span className="text-xl" style={{ color: project.color }}>
                            {project.icon}
                          </span>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium truncate">{project.name}</p>
                            {project.description && (
                              <p className="text-xs text-text-secondary truncate">
                                {project.description}
                              </p>
                            )}
                          </div>
                        </motion.button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Notes Section */}
                {searchResults.notes.length > 0 && (
                  <div>
                    <h3 className="px-3 py-2 text-xs font-semibold text-text-secondary uppercase tracking-wider">
                      {t('sidebar.pages')}
                    </h3>
                    <div className="space-y-1">
                      {searchResults.notes.map((note, index) => {
                        const globalIndex = searchResults.projects.length + index
                        return (
                          <motion.button
                            key={note.id}
                            onClick={() => handleSelect(globalIndex)}
                            className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-left transition-colors ${
                              selectedIndex === globalIndex
                                ? 'bg-accent/10 text-accent'
                                : 'text-text-primary hover:bg-border/50'
                            }`}
                            initial={false}
                            animate={{
                              backgroundColor: selectedIndex === globalIndex ? 'var(--color-accent-hover)' : 'transparent',
                            }}
                          >
                            <FileText className="w-4 h-4 text-text-secondary" />
                            <div className="flex-1 min-w-0">
                              <p className="font-medium truncate">{note.title || t('common.untitled')}</p>
                              <p className="text-xs text-text-secondary truncate">
                                {projects.find((p) => p.id === note.projectId)?.name}
                              </p>
                            </div>
                          </motion.button>
                        )
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between px-4 py-3 border-t border-border bg-background text-xs text-text-secondary">
            <div className="flex gap-4">
              <div className="flex items-center gap-1">
                <kbd className="px-2 py-1 bg-surface border border-border rounded">↑</kbd>
                <kbd className="px-2 py-1 bg-surface border border-border rounded">↓</kbd>
                <span>{t('sidebar.navigate')}</span>
              </div>
              <div className="flex items-center gap-1">
                <kbd className="px-2 py-1 bg-surface border border-border rounded">↵</kbd>
                <span>{t('sidebar.select')}</span>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <kbd className="px-2 py-1 bg-surface border border-border rounded">Esc</kbd>
              <span>{t('common.close')}</span>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
