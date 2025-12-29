/**
 * HU-073: Git Visual Status Indicators Utilities
 * Helper functions for displaying Git status visually
 */

import type { FileGitStatus, GitStatusColor } from '@/types/git'

/**
 * Get color classes for file Git status
 */
export function getFileStatusColor(status: FileGitStatus['status'], staged: boolean): GitStatusColor {
  // Staged files are shown in blue
  if (staged) {
    return {
      textClass: 'text-blue-600 dark:text-blue-400',
      bgClass: 'bg-blue-500/20',
      borderClass: 'border-blue-500',
      icon: '●',
    }
  }

  // Status-based colors
  switch (status) {
    case 'added':
      return {
        textClass: 'text-green-600 dark:text-green-400',
        bgClass: 'bg-green-500/20',
        borderClass: 'border-green-500',
        icon: '✨',
      }
    case 'modified':
      return {
        textClass: 'text-orange-600 dark:text-orange-400',
        bgClass: 'bg-orange-500/20',
        borderClass: 'border-orange-500',
        icon: '●',
      }
    case 'deleted':
      return {
        textClass: 'text-red-600 dark:text-red-400',
        bgClass: 'bg-red-500/20',
        borderClass: 'border-red-500',
        icon: '🗑️',
      }
    case 'conflicted':
      return {
        textClass: 'text-red-700 dark:text-red-300',
        bgClass: 'bg-red-500/30',
        borderClass: 'border-red-600',
        icon: '⚠️',
      }
    case 'renamed':
      return {
        textClass: 'text-purple-600 dark:text-purple-400',
        bgClass: 'bg-purple-500/20',
        borderClass: 'border-purple-500',
        icon: '↪',
      }
    case 'unmodified':
    default:
      return {
        textClass: 'text-text-secondary',
        bgClass: 'bg-transparent',
        borderClass: 'border-transparent',
        icon: '',
      }
  }
}

/**
 * Get status indicator icon for file
 */
export function getFileStatusIcon(status: FileGitStatus['status'], staged: boolean): string {
  if (staged) return '●'

  switch (status) {
    case 'added':
      return '✨'
    case 'modified':
      return '●'
    case 'deleted':
      return '🗑️'
    case 'conflicted':
      return '⚠️'
    case 'renamed':
      return '↪'
    default:
      return ''
  }
}

/**
 * Get project badge text based on Git status
 */
export function getProjectBadgeText(changes: number, ahead: number, behind: number, hasConflicts: boolean): string {
  if (hasConflicts) return '⚠️'
  if (changes > 0) return '●'
  if (ahead > 0) return `↑${ahead}`
  if (behind > 0) return `↓${behind}`
  return ''
}

/**
 * Get project badge tooltip
 */
export function getProjectBadgeTooltip(changes: number, ahead: number, behind: number, hasConflicts: boolean): string {
  if (hasConflicts) return 'Merge conflicts detected'
  if (changes > 0) return `${changes} uncommitted change${changes > 1 ? 's' : ''}`
  if (ahead > 0 && behind > 0) return `${ahead} ahead, ${behind} behind`
  if (ahead > 0) return `${ahead} commit${ahead > 1 ? 's' : ''} ahead`
  if (behind > 0) return `${behind} commit${behind > 1 ? 's' : ''} behind`
  return 'Up to date'
}

/**
 * Get sync status icons for status bar
 */
export function getSyncStatusText(ahead: number, behind: number): string {
  if (ahead > 0 && behind > 0) return `↑${ahead} ↓${behind}`
  if (ahead > 0) return `↑${ahead}`
  if (behind > 0) return `↓${behind}`
  return '✓'
}

/**
 * Format relative time for last commit
 */
export function formatLastCommitTime(date: Date | string): string {
  const now = new Date()
  const commitDate = typeof date === 'string' ? new Date(date) : date
  const diffMs = now.getTime() - commitDate.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffMins < 1) return 'Just now'
  if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`
  if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`
  if (diffDays < 30) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`

  const diffMonths = Math.floor(diffDays / 30)
  return `${diffMonths} month${diffMonths > 1 ? 's' : ''} ago`
}

/**
 * Get line diff type icon for editor gutter
 */
export function getLineDiffIcon(type: 'added' | 'deleted' | 'modified'): string {
  switch (type) {
    case 'added':
      return '+'
    case 'deleted':
      return '-'
    case 'modified':
      return '~'
  }
}

/**
 * Get line diff color class for editor gutter
 */
export function getLineDiffColor(type: 'added' | 'deleted' | 'modified'): string {
  switch (type) {
    case 'added':
      return 'bg-green-500'
    case 'deleted':
      return 'bg-red-500'
    case 'modified':
      return 'bg-orange-500'
  }
}
