/**
 * HU-073: Git Status Bar Component
 * Bottom status bar showing Git information
 */

import { useMemo } from 'react'
import { GitBranch, AlertCircle } from 'lucide-react'
import { useGit } from '@/hooks/useGit'
import { getSyncStatusText, formatLastCommitTime } from '@/utils/gitStatusUtils'

export function GitStatusBar() {
  const { isRepo, status, commits, totalChanges } = useGit({ autoRefresh: true })

  // Don't show if not a git repo
  if (!isRepo || !status) {
    return null
  }

  const lastCommit = commits?.[0]
  const lastCommitTime = lastCommit ? formatLastCommitTime(lastCommit.date) : null

  const syncText = useMemo(() => {
    return getSyncStatusText(status.ahead || 0, status.behind || 0)
  }, [status.ahead, status.behind])

  const hasChanges = totalChanges > 0
  const hasConflicts = (status.conflicts || 0) > 0

  return (
    <div className="h-6 bg-surface/50 border-t border-border flex items-center px-4 text-xs text-text-secondary gap-4">
      {/* Current branch */}
      <div className="flex items-center gap-1.5">
        <GitBranch className="w-3.5 h-3.5" />
        <span className="font-medium">{status.branch || 'main'}</span>
      </div>

      {/* Sync status */}
      {(status.ahead || status.behind) && (
        <div className="flex items-center gap-1">
          <span>{syncText}</span>
        </div>
      )}

      {/* Changes count */}
      {hasChanges && (
        <div className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-orange-500" />
          <span>
            {totalChanges} change{totalChanges > 1 ? 's' : ''}
          </span>
        </div>
      )}

      {/* Conflicts warning */}
      {hasConflicts && (
        <div className="flex items-center gap-1 text-red-600 dark:text-red-400">
          <AlertCircle className="w-3.5 h-3.5" />
          <span>{status.conflicts} conflict{status.conflicts! > 1 ? 's' : ''}</span>
        </div>
      )}

      {/* Last commit */}
      {lastCommitTime && (
        <div className="ml-auto flex items-center gap-1">
          <span>Last commit:</span>
          <span className="font-medium">{lastCommitTime}</span>
        </div>
      )}
    </div>
  )
}
