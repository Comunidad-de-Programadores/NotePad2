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

    if (searchTerm) {
      ;(editor.commands as any).setSearchOptions({
        searchTerm,
        caseSensitive,
        wholeWord,
        useRegex,
        currentIndex,
      })

      // Get results from storage
      const searchExtension = editor.extensionManager.extensions.find((ext) => ext.name === 'search')
      if (searchExtension) {
        const results = searchExtension.storage.results || []
        setTotalResults(results.length)

        // HU-104: Track search analytics
        if (selectedProject && searchTerm.trim().length > 0) {
          trackSearch(searchTerm, results.length, selectedProject.id, selectedNote?.id)
        }
      }
    } else {
      ;(editor.commands as any).setSearchTerm('')
      setTotalResults(0)
      setCurrentIndex(0)
    }
  }, [searchTerm, caseSensitive, wholeWord, useRegex, currentIndex, editor, searchPanelOpen, selectedProject, selectedNote, trackSearch])

  // Update results count when editor changes
  useEffect(() => {
    if (!editor || !searchPanelOpen || !searchTerm) return

    const updateResults = () => {
      const searchExtension = editor.extensionManager.extensions.find((ext) => ext.name === 'search')
      if (searchExtension) {
        const results = searchExtension.storage.results || []
        setTotalResults(results.length)
      }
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
    ;(editor.commands as any).goToNextResult()
    setCurrentIndex((prev) => (prev + 1) % totalResults)
  }, [editor, totalResults])

  const handlePrevious = useCallback(() => {
    if (!editor || totalResults === 0) return
    ;(editor.commands as any).goToPreviousResult()
    setCurrentIndex((prev) => (prev === 0 ? totalResults - 1 : prev - 1))
  }, [editor, totalResults])

  const handleReplace = useCallback(() => {
    if (!editor || totalResults === 0) return
    ;(editor.commands as any).replaceCurrentResult(replaceTerm)

    // Update search after a short delay
    setTimeout(() => {
      const searchExtension = editor.extensionManager.extensions.find((ext) => ext.name === 'search')
      if (searchExtension) {
        const results = searchExtension.storage.results || []
        setTotalResults(results.length)
        if (results.length === 0) {
          setCurrentIndex(0)
        } else if (currentIndex >= results.length) {
          setCurrentIndex(results.length - 1)
        }
      }
    }, 50)
  }, [editor, totalResults, replaceTerm, currentIndex])

  const handleReplaceAll = useCallback(() => {
    if (!editor || totalResults === 0) return

    // Show confirmation if more than 10 replacements
    if (totalResults > 10) {
      setShowReplaceAllConfirm(true)
    } else {
      executeReplaceAll()
    }
  }, [editor, totalResults])

  const executeReplaceAll = useCallback(() => {
    if (!editor) return
    ;(editor.commands as any).replaceAllResults(replaceTerm)
    setShowReplaceAllConfirm(false)
    setSearchTerm('')
    setReplaceTerm('')
    setCurrentIndex(0)
    setTotalResults(0)
  }, [editor, replaceTerm])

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
        className="fixed top-4 right-4 z-50 bg-surface border border-border rounded-lg shadow-lg p-3 min-w-[320px] max-w-[400px]"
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
