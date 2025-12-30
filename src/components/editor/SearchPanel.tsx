import { useState, useEffect, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { Editor } from '@tiptap/react'
import { useAppStore } from '@/store/useAppStore'
import { useAnalyticsStore } from '@/store/useAnalyticsStore'
import { useNotesStore } from '@/store/useNotesStore'
import {
  X,
  ChevronUp,
  ChevronDown,
  Search,
  Replace,
  CaseSensitive,
  WholeWord,
  Regex,
  AlertTriangle,
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/Button'

interface SearchPanelProps {
  editor: Editor | null
}

export function SearchPanel({ editor }: SearchPanelProps) {
  const { t } = useTranslation()
  const { searchPanelOpen, searchPanelMode, setSearchPanelOpen, setSearchPanelMode } = useAppStore()
  const { trackSearch } = useAnalyticsStore()
  const { selectedProjectId, selectedNoteId, projects, notes } = useNotesStore()

  const selectedProject = projects.find(p => p.id === selectedProjectId)
  const selectedNote = notes.find(n => n.id === selectedNoteId)

  const [searchTerm, setSearchTerm] = useState('')
  const [replaceTerm, setReplaceTerm] = useState('')
  const [caseSensitive, setCaseSensitive] = useState(false)
  const [wholeWord, setWholeWord] = useState(false)
  const [useRegex, setUseRegex] = useState(false)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [totalResults, setTotalResults] = useState(0)
  const [showReplaceAllConfirm, setShowReplaceAllConfirm] = useState(false)

  // Update search when term or options change
  useEffect(() => {
    if (!editor || !searchPanelOpen) return

    if (searchTerm && searchTerm.trim()) {
      // Reset to first result
      setCurrentIndex(0)

      // Set search options (this will trigger the plugin)
      ;(editor.commands as any).setSearchOptions({
        searchTerm: searchTerm.trim(),
        caseSensitive,
        wholeWord,
        useRegex,
        currentIndex: 0,
      })

      // Get results from global state via command
      // ✅ Capture refs for cleanup
      let rafId: number | null = null
      let timeout1: NodeJS.Timeout | null = null
      let timeout2: NodeJS.Timeout | null = null

      rafId = requestAnimationFrame(() => {
        timeout1 = setTimeout(() => {
          const results = (editor.commands as any).getSearchResults() || []
          setTotalResults(results.length)

          console.log('[SearchPanel] Updated results count:', results.length)

          // Scroll to first result if found (without selecting text)
          if (results.length > 0) {
            timeout2 = setTimeout(() => {
              const activeResult = document.querySelector('.search-result-active')
              if (activeResult) {
                activeResult.scrollIntoView({ behavior: 'smooth', block: 'center' })
              }
            }, 100)
          }

          // HU-104: Track search analytics
          if (selectedProject && results.length >= 0) {
            trackSearch(searchTerm, results.length, selectedProject.id, selectedNote?.id)
          }
        }, 50)
      })

      // ✅ Cleanup all timers on effect cleanup
      return () => {
        if (rafId !== null) cancelAnimationFrame(rafId)
        if (timeout1) clearTimeout(timeout1)
        if (timeout2) clearTimeout(timeout2)
      }
    } else {
      // Clear search
      ;(editor.commands as any).setSearchTerm('')
      setTotalResults(0)
      setCurrentIndex(0)
    }
  }, [searchTerm, caseSensitive, wholeWord, useRegex, editor, searchPanelOpen])

  // Update results count when editor changes
  useEffect(() => {
    if (!editor || !searchPanelOpen || !searchTerm) return

    const updateResults = () => {
      const results = (editor.commands as any).getSearchResults() || []
      setTotalResults(results.length)
    }

    editor.on('update', updateResults)
    return () => {
      editor.off('update', updateResults)
    }
  }, [editor, searchPanelOpen, searchTerm])

  // Reset when panel closes
  useEffect(() => {
    if (!searchPanelOpen && editor) {
      ;(editor.commands as any).setSearchTerm('')
      setSearchTerm('')
      setReplaceTerm('')
      setCurrentIndex(0)
      setTotalResults(0)
    }
  }, [searchPanelOpen, editor])

  const handleNext = useCallback(() => {
    if (!editor || totalResults === 0) return
    const newIndex = (currentIndex + 1) % totalResults
    setCurrentIndex(newIndex)

    // Update current index via command
    ;(editor.commands as any).setSearchOptions({
      currentIndex: newIndex,
    })

    // Scroll to the active result without selecting text
    setTimeout(() => {
      const activeResult = document.querySelector('.search-result-active')
      if (activeResult) {
        activeResult.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }
    }, 10)
  }, [editor, totalResults, currentIndex])

  const handlePrevious = useCallback(() => {
    if (!editor || totalResults === 0) return
    const newIndex = currentIndex === 0 ? totalResults - 1 : currentIndex - 1
    setCurrentIndex(newIndex)

    // Update current index via command
    ;(editor.commands as any).setSearchOptions({
      currentIndex: newIndex,
    })

    // Scroll to the active result without selecting text
    setTimeout(() => {
      const activeResult = document.querySelector('.search-result-active')
      if (activeResult) {
        activeResult.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }
    }, 10)
  }, [editor, totalResults, currentIndex])

  const handleReplace = useCallback(() => {
    if (!editor || totalResults === 0 || !replaceTerm) return

    const results = (editor.commands as any).getSearchResults() || []
    const result = results[currentIndex]
    if (!result) return

    // Replace the current result
    editor.chain()
      .setTextSelection({ from: result.from, to: result.to })
      .insertContent(replaceTerm)
      .run()

    // Update search after replacement
    setTimeout(() => {
      // Re-run search to update results
      ;(editor.commands as any).setSearchTerm(searchTerm)
      ;(editor.commands as any).setSearchOptions({
        searchTerm,
        caseSensitive,
        wholeWord,
        useRegex,
        currentIndex: currentIndex,
      })

      setTimeout(() => {
        const updatedResults = (editor.commands as any).getSearchResults() || []
        setTotalResults(updatedResults.length)
        if (updatedResults.length === 0) {
          setCurrentIndex(0)
        } else if (currentIndex >= updatedResults.length) {
          setCurrentIndex(Math.max(0, updatedResults.length - 1))
        }
      }, 50)
    }, 50)
  }, [editor, totalResults, replaceTerm, currentIndex, searchTerm, caseSensitive, wholeWord, useRegex])

  const executeReplaceAll = useCallback(() => {
    if (!editor || !replaceTerm) return

    const results = (editor.commands as any).getSearchResults() || []
    if (results.length === 0) return

    // Replace all results in reverse order to maintain positions
    const sortedResults = [...results].sort((a, b) => b.from - a.from)

    editor.chain().command(({ tr, state }: { tr: any, state: any }) => {
      sortedResults.forEach((result) => {
        const textNode = state.schema.text(replaceTerm)
        tr.replaceWith(result.from, result.to, textNode)
      })
      return true
    }).run()

    // Clear search after replace all
    setShowReplaceAllConfirm(false)
    setSearchTerm('')
    setReplaceTerm('')
    setCurrentIndex(0)
    setTotalResults(0)
    ;(editor.commands as any).setSearchTerm('')
  }, [editor, replaceTerm])

  const handleReplaceAll = useCallback(() => {
    if (!editor || totalResults === 0) return

    // Show confirmation if more than 10 replacements
    if (totalResults > 10) {
      setShowReplaceAllConfirm(true)
    } else {
      executeReplaceAll()
    }
  }, [editor, totalResults, executeReplaceAll])

  const handleSkip = useCallback(() => {
    handleNext()
  }, [handleNext])

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter') {
        if (e.shiftKey) {
          e.preventDefault()
          handlePrevious()
        } else {
          e.preventDefault()
          handleNext()
        }
      } else if (e.key === 'Escape') {
        setSearchPanelOpen(false)
      }
    },
    [handleNext, handlePrevious, setSearchPanelOpen]
  )

  if (!searchPanelOpen) return null

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        className="fixed top-4 right-4 z-50 bg-surface border-2 border-border rounded-lg shadow-2xl p-3 min-w-[320px] max-w-[400px]"
        style={{ backgroundColor: 'var(--color-surface)', opacity: 1 }}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2 text-text-primary font-medium">
            <Search className="w-4 h-4" />
            {searchPanelMode === 'find' ? t('search.find') : t('search.replace')}
          </div>
          <button
            onClick={() => setSearchPanelOpen(false)}
            className="text-text-secondary hover:text-text-primary transition-colors"
            title={t('common.close')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search Input */}
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={t('search.searchPlaceholder')}
              className="flex-1 px-3 py-2 bg-background border border-border rounded-md text-text-primary placeholder:text-text-secondary focus:outline-none focus:ring-2 focus:ring-accent text-sm"
              autoFocus
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="text-text-secondary hover:text-text-primary transition-colors"
                title={t('common.clear')}
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Replace Input (only in replace mode) */}
          <AnimatePresence>
            {searchPanelMode === 'replace' && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden"
              >
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={replaceTerm}
                    onChange={(e) => setReplaceTerm(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={t('search.replacePlaceholder')}
                    className="flex-1 px-3 py-2 bg-background border border-border rounded-md text-text-primary placeholder:text-text-secondary focus:outline-none focus:ring-2 focus:ring-accent text-sm"
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Controls */}
        <div className="flex items-center justify-between mt-3 pt-3 border-t border-border">
          {/* Navigation and Counter */}
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrevious}
              disabled={totalResults === 0}
              className="p-1 rounded hover:bg-border disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              title={t('search.previous')}
            >
              <ChevronUp className="w-4 h-4" />
            </button>
            <button
              onClick={handleNext}
              disabled={totalResults === 0}
              className="p-1 rounded hover:bg-border disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              title={t('search.next')}
            >
              <ChevronDown className="w-4 h-4" />
            </button>
            <span className="text-xs text-text-secondary min-w-[60px]">
              {totalResults > 0 ? `${currentIndex + 1} ${t('search.of')} ${totalResults}` : t('search.noResults')}
            </span>
          </div>

          {/* Options */}
          <div className="flex items-center gap-1">
            <button
              onClick={() => setCaseSensitive(!caseSensitive)}
              className={`p-1.5 rounded text-xs font-medium transition-colors ${
                caseSensitive
                  ? 'bg-accent text-text-on-accent'
                  : 'text-text-secondary hover:bg-border hover:text-text-primary'
              }`}
              title={t('search.caseSensitive')}
            >
              <CaseSensitive className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setWholeWord(!wholeWord)}
              className={`p-1.5 rounded text-xs font-medium transition-colors ${
                wholeWord
                  ? 'bg-accent text-text-on-accent'
                  : 'text-text-secondary hover:bg-border hover:text-text-primary'
              }`}
              title={t('search.wholeWord')}
            >
              <WholeWord className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setUseRegex(!useRegex)}
              className={`p-1.5 rounded text-xs font-medium transition-colors ${
                useRegex
                  ? 'bg-accent text-text-on-accent'
                  : 'text-text-secondary hover:bg-border hover:text-text-primary'
              }`}
              title={t('search.regex')}
            >
              <Regex className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Replace Actions */}
        <AnimatePresence>
          {searchPanelMode === 'replace' && totalResults > 0 && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="flex items-center gap-2 mt-3 pt-3 border-t border-border overflow-hidden"
            >
              <button
                onClick={handleReplace}
                className="flex-1 px-3 py-1.5 bg-accent text-text-on-accent rounded text-xs font-medium hover:bg-accent-hover transition-colors"
              >
                {t('search.replace')}
              </button>
              <button
                onClick={handleSkip}
                className="px-3 py-1.5 bg-border text-text-primary rounded text-xs font-medium hover:bg-border/80 transition-colors"
              >
                {t('search.skip')}
              </button>
              <button
                onClick={handleReplaceAll}
                className="px-3 py-1.5 bg-warning text-text-on-accent rounded text-xs font-medium hover:bg-warning/90 transition-colors"
              >
                {t('search.replaceAll')}
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Mode Toggle */}
        <div className="flex items-center gap-2 mt-3 pt-3 border-t border-border">
          <button
            onClick={() =>
              setSearchPanelMode(searchPanelMode === 'find' ? 'replace' : 'find')
            }
            className="text-xs text-accent hover:underline flex items-center gap-1"
          >
            <Replace className="w-3 h-3" />
            {searchPanelMode === 'find'
              ? t('search.showReplace')
              : t('search.hideReplace')}
          </button>
        </div>
      </motion.div>

      {/* Replace All Confirmation Dialog */}
      <Dialog open={showReplaceAllConfirm} onOpenChange={setShowReplaceAllConfirm}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-orange-500" />
              {t('search.confirmReplaceAll')}
            </DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <p className="text-text-primary">
              {t('search.confirmReplaceAllMessage', { count: totalResults })}
            </p>
          </div>
          <DialogFooter>
            <Button
              onClick={() => setShowReplaceAllConfirm(false)}
              variant="outline"
              size="sm"
            >
              {t('common.cancel')}
            </Button>
            <Button onClick={executeReplaceAll} size="sm" className="bg-orange-500 hover:bg-orange-600">
              {t('common.confirm')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
