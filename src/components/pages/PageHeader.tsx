import { useState, useEffect, useRef, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { motion, AnimatePresence } from 'framer-motion'
import { useNotesStore } from '@/store/useNotesStore'
import { useAppStore } from '@/store/useAppStore'
import { useGit } from '@/hooks/useGit'
import { Check, Loader2, MessageSquare, AlertCircle } from 'lucide-react'
import type { Note } from '@/types/note'
import { getFileStatusColor } from '@/utils/gitStatusUtils'

interface PageHeaderProps {
  page: Note
  onTitleFocus?: () => void
}

export function PageHeader({ page, onTitleFocus }: PageHeaderProps) {
  const { t } = useTranslation()
  const { updateNote } = useNotesStore()
  const { setCommentsPanelOpen } = useAppStore()

  const [title, setTitle] = useState(page.title)
  const [isSaving, setIsSaving] = useState(false)
  const [showSaved, setShowSaved] = useState(false)
  const [isFocused, setIsFocused] = useState(false)

  // HU-073: Get Git status for this page
  const { isRepo, getFileStatus } = useGit({ autoRefresh: true })
  const pageFileName = `${page.id}.md`
  const fileStatus = isRepo ? getFileStatus?.(pageFileName) : undefined
  const statusColor = fileStatus ? getFileStatusColor(fileStatus.status, fileStatus.staged) : null

  // Count unresolved comments
  const comments = page.comments || []
  const unresolvedCount = comments.filter((c) => !c.resolved).length

  const titleRef = useRef<HTMLTextAreaElement>(null)
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Update local title when page changes
  useEffect(() => {
    setTitle(page.title)
  }, [page.title])

  // Auto-save every 2 seconds after user stops typing
  useEffect(() => {
    // Clear previous timeout
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current)
    }

    // Only save if title has changed
    if (title !== page.title) {
      setIsSaving(true)
      saveTimeoutRef.current = setTimeout(() => {
        updateNote(page.id, { title: title.trim() || t('pages.untitled') })
        setIsSaving(false)
        setShowSaved(true)

        // Hide "saved" indicator after 2 seconds
        setTimeout(() => setShowSaved(false), 2000)
      }, 2000)
    }

    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current)
      }
    }
  }, [title, page.title, page.id, updateNote, t])

  // Auto-resize textarea to fit content
  const autoResize = useCallback(() => {
    if (titleRef.current) {
      titleRef.current.style.height = 'auto'
      titleRef.current.style.height = `${titleRef.current.scrollHeight}px`
    }
  }, [])

  useEffect(() => {
    autoResize()
  }, [title, autoResize])

  const handleTitleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newTitle = e.target.value
    // Enforce max length
    if (newTitle.length <= 200) {
      setTitle(newTitle)
    }
  }

  const handleFocus = () => {
    setIsFocused(true)
    onTitleFocus?.()
  }

  const handleBlur = () => {
    setIsFocused(false)
    // Save immediately on blur
    if (title !== page.title && saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current)
      updateNote(page.id, { title: title.trim() || t('pages.untitled') })
      setIsSaving(false)
      setShowSaved(true)
      setTimeout(() => setShowSaved(false), 2000)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Prevent new lines in title
    if (e.key === 'Enter') {
      e.preventDefault()
      titleRef.current?.blur()
    }
  }

  // Expose focus method for keyboard shortcuts
  useEffect(() => {
    const handleShortcut = (e: KeyboardEvent) => {
      // Ctrl/Cmd + Shift + T to focus title
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'T') {
        e.preventDefault()
        titleRef.current?.focus()
        titleRef.current?.select()
      }
    }

    window.addEventListener('keydown', handleShortcut)
    return () => window.removeEventListener('keydown', handleShortcut)
  }, [])

  return (
    <div className="space-y-2">
      <textarea
        ref={titleRef}
        value={title}
        onChange={handleTitleChange}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        placeholder={t('pages.titlePlaceholder')}
        className={`w-full resize-none overflow-hidden bg-transparent border-none text-[32px] font-bold text-text-primary placeholder-text-secondary focus:outline-none transition-all ${
          isFocused ? 'ring-0' : ''
        }`}
        rows={1}
        style={{ lineHeight: '1.2' }}
      />

      <div className="flex items-center justify-between text-xs text-text-secondary">
        {/* Left side: Character counter, comment counter, and Git status */}
        <div className="flex items-center gap-3">
          <div className={title.length > 180 ? 'text-orange-500' : ''}>
            {title.length}/200 {t('common.characters', { defaultValue: 'caracteres' })}
          </div>

          {/* Comment counter - HU-047 */}
          {comments.length > 0 && (
            <button
              onClick={() => setCommentsPanelOpen(true)}
              className="flex items-center gap-1.5 px-2 py-1 rounded hover:bg-border/50 transition-colors"
              title={t('editor.comments')}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span className={unresolvedCount > 0 ? 'text-accent font-medium' : ''}>
                {unresolvedCount > 0 ? unresolvedCount : comments.length}
              </span>
            </button>
          )}

          {/* HU-073: Git Status Indicator */}
          {fileStatus && statusColor && fileStatus.status !== 'unmodified' && (
            <div
              className={`flex items-center gap-1.5 px-2 py-1 rounded ${statusColor.bgClass} ${statusColor.textClass}`}
              title={`${fileStatus.staged ? 'Staged: ' : ''}${fileStatus.status}`}
            >
              {fileStatus.status === 'conflicted' ? (
                <AlertCircle className="w-3.5 h-3.5" />
              ) : (
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: 'currentColor' }} />
              )}
              <span className="font-medium capitalize">{fileStatus.status}</span>
              {fileStatus.staged && <span>(staged)</span>}
            </div>
          )}
        </div>

        {/* Save status indicator */}
        <AnimatePresence mode="wait">
          {isSaving && (
            <motion.div
              key="saving"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              className="flex items-center gap-1 text-text-secondary"
            >
              <Loader2 className="w-3 h-3 animate-spin" />
              <span>{t('pages.saving')}</span>
            </motion.div>
          )}
          {showSaved && !isSaving && (
            <motion.div
              key="saved"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              className="flex items-center gap-1 text-green-500"
            >
              <Check className="w-3 h-3" />
              <span>{t('pages.saved')}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
