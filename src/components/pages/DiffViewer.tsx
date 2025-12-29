/**
 * DiffViewer Component
 * Displays differences between two versions of content
 * Module 11: HU-042
 */

import { useMemo } from 'react'
import { computeDiff, mergeDiffs, htmlToText, calculateDiffStats } from '@/lib/diffUtils'
import type { ContentDiff } from '@/types/note'

interface DiffViewerProps {
  oldContent: string
  newContent: string
  showStats?: boolean
}

export function DiffViewer({ oldContent, newContent, showStats = true }: DiffViewerProps) {
  const diffs = useMemo(() => {
    const oldText = htmlToText(oldContent)
    const newText = htmlToText(newContent)
    const rawDiffs = computeDiff(oldText, newText)
    return mergeDiffs(rawDiffs)
  }, [oldContent, newContent])

  const stats = useMemo(() => calculateDiffStats(diffs), [diffs])

  const renderDiff = (diff: ContentDiff, index: number) => {
    switch (diff.type) {
      case 'added':
        return (
          <span
            key={index}
            className="bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200 px-0.5 rounded"
          >
            {diff.value}
          </span>
        )
      case 'removed':
        return (
          <span
            key={index}
            className="bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-200 line-through px-0.5 rounded"
          >
            {diff.value}
          </span>
        )
      case 'unchanged':
        return (
          <span key={index} className="text-text-secondary">
            {diff.value}
          </span>
        )
    }
  }

  return (
    <div className="space-y-4">
      {/* Stats */}
      {showStats && stats.changes > 0 && (
        <div className="flex items-center gap-4 text-sm">
          <div className="flex items-center gap-1">
            <span className="font-medium text-green-600 dark:text-green-400">
              +{stats.additions}
            </span>
            <span className="text-text-secondary">agregado</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="font-medium text-red-600 dark:text-red-400">
              -{stats.deletions}
            </span>
            <span className="text-text-secondary">eliminado</span>
          </div>
        </div>
      )}

      {/* Diff content */}
      <div className="bg-background-secondary rounded-lg p-4 font-mono text-sm whitespace-pre-wrap break-words">
        {diffs.map((diff, index) => renderDiff(diff, index))}
      </div>

      {/* No changes */}
      {stats.changes === 0 && (
        <div className="text-center text-text-secondary py-4">
          Sin cambios significativos
        </div>
      )}
    </div>
  )
}
