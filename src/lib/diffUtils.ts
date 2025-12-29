/**
 * Diff utilities for version history comparison
 * Module 11: HU-042
 */

import type { ContentDiff } from '@/types/note'

/**
 * Simple diff algorithm using Myers' algorithm concepts
 * Compares two strings and returns an array of diffs
 */
export function computeDiff(oldText: string, newText: string): ContentDiff[] {
  const oldWords = oldText.split(/(\s+)/)
  const newWords = newText.split(/(\s+)/)

  const matrix: number[][] = []

  // Build the edit distance matrix
  for (let i = 0; i <= oldWords.length; i++) {
    matrix[i] = []
    for (let j = 0; j <= newWords.length; j++) {
      if (i === 0) {
        matrix[i][j] = j
      } else if (j === 0) {
        matrix[i][j] = i
      } else if (oldWords[i - 1] === newWords[j - 1]) {
        matrix[i][j] = matrix[i - 1][j - 1]
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j] + 1,     // deletion
          matrix[i][j - 1] + 1,     // insertion
          matrix[i - 1][j - 1] + 1  // substitution
        )
      }
    }
  }

  // Backtrack to find the actual diff
  let i = oldWords.length
  let j = newWords.length

  const diffStack: ContentDiff[] = []

  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && oldWords[i - 1] === newWords[j - 1]) {
      diffStack.push({ type: 'unchanged', value: oldWords[i - 1] })
      i--
      j--
    } else if (j > 0 && (i === 0 || matrix[i][j - 1] <= matrix[i - 1][j])) {
      diffStack.push({ type: 'added', value: newWords[j - 1] })
      j--
    } else if (i > 0) {
      diffStack.push({ type: 'removed', value: oldWords[i - 1] })
      i--
    }
  }

  // Reverse to get correct order
  return diffStack.reverse()
}

/**
 * Merge consecutive diffs of the same type for better readability
 */
export function mergeDiffs(diffs: ContentDiff[]): ContentDiff[] {
  if (diffs.length === 0) return []

  const merged: ContentDiff[] = []
  let current = diffs[0]

  for (let i = 1; i < diffs.length; i++) {
    if (diffs[i].type === current.type) {
      current = {
        type: current.type,
        value: current.value + diffs[i].value
      }
    } else {
      merged.push(current)
      current = diffs[i]
    }
  }

  merged.push(current)
  return merged
}

/**
 * Convert HTML content to plain text for diffing
 */
export function htmlToText(html: string): string {
  // Create a temporary element to parse HTML
  const temp = document.createElement('div')
  temp.innerHTML = html
  return temp.textContent || temp.innerText || ''
}

/**
 * Calculate diff statistics
 */
export interface DiffStats {
  additions: number
  deletions: number
  changes: number
}

export function calculateDiffStats(diffs: ContentDiff[]): DiffStats {
  const stats: DiffStats = {
    additions: 0,
    deletions: 0,
    changes: 0
  }

  for (const diff of diffs) {
    if (diff.type === 'added') {
      stats.additions += diff.value.length
    } else if (diff.type === 'removed') {
      stats.deletions += diff.value.length
    }
  }

  stats.changes = stats.additions + stats.deletions

  return stats
}

/**
 * Format diff for display (generates HTML with styling)
 */
export function formatDiffHtml(diffs: ContentDiff[]): string {
  return diffs
    .map(diff => {
      const escaped = diff.value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')

      switch (diff.type) {
        case 'added':
          return `<span class="diff-added">${escaped}</span>`
        case 'removed':
          return `<span class="diff-removed">${escaped}</span>`
        case 'unchanged':
          return `<span class="diff-unchanged">${escaped}</span>`
      }
    })
    .join('')
}

/**
 * Check if content has significant changes (ignores whitespace-only changes)
 */
export function hasSignificantChanges(oldContent: string, newContent: string): boolean {
  const oldNormalized = oldContent.trim().replace(/\s+/g, ' ')
  const newNormalized = newContent.trim().replace(/\s+/g, ' ')
  return oldNormalized !== newNormalized
}
