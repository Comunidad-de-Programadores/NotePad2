import { useState, useEffect, useRef, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { motion, AnimatePresence } from 'framer-motion'
import { useNotesStore } from '@/store/useNotesStore'
import { useAppStore } from '@/store/useAppStore'
import { useGit } from '@/hooks/useGit'
import { useTheme } from '@/contexts/ThemeProvider'
import { Check, Loader2, MessageSquare, AlertCircle, Clock, BookOpen, ImagePlus } from 'lucide-react'
import type { Note } from '@/types/note'
import { getFileStatusColor } from '@/utils/gitStatusUtils'
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover'
import EmojiPicker, { Theme } from 'emoji-picker-react'
import type { EmojiClickData } from 'emoji-picker-react'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'

interface PageHeaderProps {
  page: Note
  onTitleFocus?: () => void
}

export function PageHeader({ page, onTitleFocus }: PageHeaderProps) {
  const { t } = useTranslation()
  const { updateNote } = useNotesStore()
  const { setCommentsPanelOpen } = useAppStore()
  const { actualTheme } = useTheme()

  const [title, setTitle] = useState(page.title)
  const [isSaving, setIsSaving] = useState(false)
  const [showSaved, setShowSaved] = useState(false)
  const [isFocused, setIsFocused] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)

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
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current)
    }

    if (title !== page.title) {
      setIsSaving(true)
      saveTimeoutRef.current = setTimeout(() => {
        updateNote(page.id, { title: title.trim() || t('pages.untitled') })
        setIsSaving(false)
        setShowSaved(true)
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
    if (title !== page.title && saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current)
      updateNote(page.id, { title: title.trim() || t('pages.untitled') })
      setIsSaving(false)
      setShowSaved(true)
      setTimeout(() => setShowSaved(false), 2000)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      titleRef.current?.blur()
    }
  }

  const handleEmojiSelect = (emojiData: EmojiClickData) => {
    updateNote(page.id, { icon: emojiData.emoji })
    setPickerOpen(false)
  }

  // Expose focus method for keyboard shortcuts
  useEffect(() => {
    const handleShortcut = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'T') {
        e.preventDefault()
        titleRef.current?.focus()
        titleRef.current?.select()
      }
    }

    window.addEventListener('keydown', handleShortcut)
    return () => window.removeEventListener('keydown', handleShortcut)
  }, [])

  // Calculate word count and reading time from content
  const contentText = page.content?.replace(/<[^>]*>/g, '') || ''
  const wordCount = contentText.trim() ? contentText.trim().split(/\s+/).length : 0
  const readingTime = Math.max(1, Math.ceil(wordCount / 200))

  return (
    <div className="space-y-1">
      {/* Cover image hint area — shows on hover */}
      <div className="group relative -mx-8 -mt-10 mb-6 h-2 hover:h-12 transition-all duration-300 overflow-hidden rounded-none cursor-pointer flex items-center justify-center bg-gradient-to-r from-accent/5 to-transparent opacity-0 group-hover:opacity-100"
        style={{ opacity: undefined }}
      >
        <div className="group relative -mx-8 -mt-0 h-0 hover:h-10 transition-all duration-300">
          <button className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1.5 text-xs text-text-secondary hover:text-text-primary px-3 py-1.5 rounded-lg hover:bg-border/50 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap">
            <ImagePlus className="w-3.5 h-3.5" />
            Añadir portada
          </button>
        </div>
      </div>

      {/* Icon + Title inline row */}
      <div className="flex items-start gap-3">
        {/* Emoji icon — clickable to change */}
        <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
          <PopoverTrigger asChild>
            <button
              className="flex-shrink-0 text-4xl leading-none hover:bg-border/40 rounded-xl p-1.5 transition-all hover:scale-110 active:scale-95"
              title={t('pages.changeIcon', { defaultValue: 'Cambiar icono (clic para cambiar)' })}
              style={{ lineHeight: 1, marginTop: '4px' }}
            >
              {page.icon}
            </button>
          </PopoverTrigger>
          <PopoverContent
            className="w-auto p-0 border-none bg-transparent shadow-none"
            align="start"
            sideOffset={6}
          >
            <EmojiPicker
              onEmojiClick={handleEmojiSelect}
              theme={actualTheme === 'dark' ? Theme.DARK : Theme.LIGHT}
              skinTonesDisabled
            />
          </PopoverContent>
        </Popover>

        {/* Title textarea */}
        <textarea
          ref={titleRef}
          value={title}
          onChange={handleTitleChange}
          onFocus={handleFocus}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          placeholder={t('pages.titlePlaceholder')}
          className="flex-1 resize-none overflow-hidden bg-transparent border-none text-[32px] font-bold text-text-primary placeholder:text-text-secondary/40 focus:outline-none"
          rows={1}
          style={{ lineHeight: '1.2' }}
        />
      </div>

      {/* Metadata row — chips style */}
      <div className="flex items-center justify-between pt-1">
        <div className="flex items-center gap-1 flex-wrap">
          {/* Creation date chip */}
          <span className="flex items-center gap-1 text-xs text-text-secondary px-2 py-1 rounded-md hover:bg-border/40 transition-colors cursor-default"
            title={`Creado el ${format(new Date(page.createdAt), "d 'de' MMMM 'de' yyyy", { locale: es })}`}
          >
            <Clock className="w-3 h-3 opacity-60" />
            {format(new Date(page.updatedAt), "d MMM yyyy", { locale: es })}
          </span>

          <span className="text-text-secondary opacity-30 text-xs">·</span>

          {/* Word count chip */}
          <span className="flex items-center gap-1 text-xs text-text-secondary px-2 py-1 rounded-md hover:bg-border/40 transition-colors cursor-default">
            <BookOpen className="w-3 h-3 opacity-60" />
            {wordCount} {wordCount === 1 ? 'palabra' : 'palabras'}
          </span>

          <span className="text-text-secondary opacity-30 text-xs">·</span>

          {/* Reading time */}
          <span className="text-xs text-text-secondary px-2 py-1 rounded-md cursor-default opacity-70">
            ~{readingTime} min lectura
          </span>

          {/* Character counter — only when focused */}
          {isFocused && (
            <>
              <span className="text-text-secondary opacity-30 text-xs">·</span>
              <span className={`text-xs px-2 py-1 rounded-md transition-colors ${
                title.length > 180 ? 'text-orange-500 bg-orange-500/10' : 'text-text-secondary'
              }`}>
                {title.length}/200
              </span>
            </>
          )}

          {/* Comment counter - HU-047 */}
          {comments.length > 0 && (
            <>
              <span className="text-text-secondary opacity-30 text-xs">·</span>
              <button
                onClick={() => setCommentsPanelOpen(true)}
                className="flex items-center gap-1.5 text-xs px-2 py-1 rounded-md hover:bg-border/50 transition-colors text-text-secondary hover:text-text-primary"
                title={t('editor.comments')}
              >
                <MessageSquare className="w-3 h-3" />
                <span className={unresolvedCount > 0 ? 'text-accent font-medium' : ''}>
                  {unresolvedCount > 0 ? `${unresolvedCount} sin resolver` : `${comments.length} comentario${comments.length !== 1 ? 's' : ''}`}
                </span>
              </button>
            </>
          )}

          {/* HU-073: Git Status Indicator */}
          {fileStatus && statusColor && fileStatus.status !== 'unmodified' && (
            <>
              <span className="text-text-secondary opacity-30 text-xs">·</span>
              <div
                className={`flex items-center gap-1 text-xs px-2 py-1 rounded-md ${statusColor.bgClass} ${statusColor.textClass}`}
                title={`${fileStatus.staged ? 'Staged: ' : ''}${fileStatus.status}`}
              >
                {fileStatus.status === 'conflicted' ? (
                  <AlertCircle className="w-3 h-3" />
                ) : (
                  <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: 'currentColor' }} />
                )}
                <span className="font-medium capitalize">{fileStatus.status}</span>
                {fileStatus.staged && <span className="opacity-70">(staged)</span>}
              </div>
            </>
          )}
        </div>

        {/* Save status indicator */}
        <AnimatePresence mode="wait">
          {isSaving && (
            <motion.div
              key="saving"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="flex items-center gap-1.5 text-xs text-text-secondary"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-text-secondary animate-pulse" />
              <span>{t('pages.saving')}</span>
            </motion.div>
          )}
          {showSaved && !isSaving && (
            <motion.div
              key="saved"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="flex items-center gap-1.5 text-xs text-green-500"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse-dot" />
              <Check className="w-3 h-3" />
              <span>{t('pages.saved')}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
