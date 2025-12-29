/**
 * Page Analytics Component
 * HU-103: Page Analytics (Reading Time, Word Count)
 * Module 23: Analytics and Metrics
 */

import { useEffect, useState, useMemo } from 'react'
import { Editor } from '@tiptap/react'
import { useAnalyticsStore } from '@/store/useAnalyticsStore'
import { useAppStore } from '@/store/useAppStore'
import { Clock, FileText, Hash, Calendar } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'

interface PageAnalyticsProps {
  editor: Editor
  projectId: string
  noteId: string
  lastEdited?: string | Date
}

export function PageAnalytics({ editor, projectId, noteId, lastEdited }: PageAnalyticsProps) {
  const { analyticsSettings, updatePageStats } = useAnalyticsStore()
  const { focusModeEnabled } = useAppStore()
  const [stats, setStats] = useState({
    wordCount: 0,
    characterCount: 0,
    readingTime: 0,
  })

  // Calculate stats from editor content
  useEffect(() => {
    if (!editor) return

    const updateStats = () => {
      const text = editor.getText()
      const words = text.trim().split(/\s+/).filter(word => word.length > 0).length
      const characters = text.length
      const readingTime = Math.ceil(words / 200) // 200 words per minute

      setStats({
        wordCount: words,
        characterCount: characters,
        readingTime: Math.max(1, readingTime), // At least 1 minute
      })

      // Update analytics store
      if (analyticsSettings.enabled && analyticsSettings.showPageAnalytics) {
        updatePageStats(projectId, noteId, words, characters)
      }
    }

    // Update immediately
    updateStats()

    // Update on content change
    editor.on('update', updateStats)

    return () => {
      editor.off('update', updateStats)
    }
  }, [editor, projectId, noteId, analyticsSettings, updatePageStats])

  // Format last edited time
  const lastEditedText = useMemo(() => {
    if (!lastEdited) return 'Never'
    try {
      return formatDistanceToNow(new Date(lastEdited), { addSuffix: true })
    } catch {
      return 'Unknown'
    }
  }, [lastEdited])

  // Don't show in focus mode or if disabled
  if (focusModeEnabled || !analyticsSettings.showPageAnalytics) {
    return null
  }

  return (
    <div className="flex items-center justify-end gap-4 px-4 py-2 bg-surface/50 border-t border-border text-xs text-text-tertiary">
      <div className="flex items-center gap-1.5" title="Word count">
        <FileText className="w-3.5 h-3.5" />
        <span>{stats.wordCount.toLocaleString()} words</span>
      </div>

      <div className="flex items-center gap-1.5" title="Character count">
        <Hash className="w-3.5 h-3.5" />
        <span>{stats.characterCount.toLocaleString()} characters</span>
      </div>

      <div className="flex items-center gap-1.5" title="Estimated reading time">
        <Clock className="w-3.5 h-3.5" />
        <span>{stats.readingTime} min read</span>
      </div>

      {lastEdited && (
        <div className="flex items-center gap-1.5" title={`Last edited: ${new Date(lastEdited).toLocaleString()}`}>
          <Calendar className="w-3.5 h-3.5" />
          <span>Edited {lastEditedText}</span>
        </div>
      )}
    </div>
  )
}
