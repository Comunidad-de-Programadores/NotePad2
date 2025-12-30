/**
 * Git Auto-Commit Hook
 * Automatically commits changes based on configured triggers
 */

import { useEffect, useRef } from 'react'
import type { GitProjectConfig } from '@/types/git'

interface UseAutoCommitOptions {
  enabled: boolean
  projectPath: string
  config: GitProjectConfig | null
}

export function useAutoCommit({ enabled, projectPath, config }: UseAutoCommitOptions) {
  const intervalRef = useRef<NodeJS.Timeout | null>(null)

  // Trigger: afterSave
  useEffect(() => {
    if (!enabled || !config?.autoCommit.enabled || !config.autoCommit.triggers.afterSave) {
      return
    }

    const handleSave = async (event: Event) => {
      const customEvent = event as CustomEvent
      console.log('[AutoCommit] Note saved:', customEvent.detail)
      await performAutoCommit(projectPath, config.autoCommit.messageTemplate)
    }

    window.addEventListener('note:saved', handleSave)
    return () => window.removeEventListener('note:saved', handleSave)
  }, [enabled, config, projectPath])

  // Trigger: interval
  useEffect(() => {
    if (!enabled || !config?.autoCommit.enabled || !config.autoCommit.triggers.interval) {
      return
    }

    const minutes = config.autoCommit.triggers.interval || 5
    console.log(`[AutoCommit] Setting up interval trigger: every ${minutes} minutes`)

    intervalRef.current = setInterval(async () => {
      console.log('[AutoCommit] Interval trigger fired')
      await performAutoCommit(projectPath, config.autoCommit.messageTemplate)
    }, minutes * 60 * 1000)

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }
  }, [enabled, config, projectPath])

  // Trigger: onClose
  useEffect(() => {
    if (!enabled || !config?.autoCommit.enabled || !config.autoCommit.triggers.onClose) {
      return
    }

    const handleBeforeUnload = async () => {
      console.log('[AutoCommit] Window closing, performing auto-commit')
      await performAutoCommit(projectPath, config.autoCommit.messageTemplate)
    }

    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [enabled, config, projectPath])
}

async function performAutoCommit(projectPath: string, messageTemplate: string) {
  if (!window.electronAPI?.git) {
    console.warn('[AutoCommit] Git API not available')
    return
  }

  try {
    // Check if there are any changes
    const status = await window.electronAPI.git.getStatus(projectPath)
    if (!status.success || !status.data) {
      console.log('[AutoCommit] Failed to get status')
      return
    }

    const hasChanges =
      (status.data.modified || 0) + (status.data.untracked || 0) + (status.data.deleted || 0) > 0
    if (!hasChanges) {
      console.log('[AutoCommit] No changes to commit')
      return
    }

    // Format commit message
    const message = messageTemplate || 'Auto-commit: {{date}}'
    const now = new Date()
    const formattedMessage = message
      .replace('{{date}}', now.toLocaleString())
      .replace('{{time}}', now.toLocaleTimeString())
      .replace('{{timestamp}}', now.toISOString())

    // Stage all changes
    console.log('[AutoCommit] Staging all changes...')
    const stageResult = await window.electronAPI.git.stageFiles(projectPath, ['.'])
    if (!stageResult.success) {
      console.error('[AutoCommit] Failed to stage files:', stageResult.error)
      return
    }

    // Commit
    console.log('[AutoCommit] Creating commit:', formattedMessage)
    const commitResult = await window.electronAPI.git.commit(projectPath, formattedMessage)
    if (commitResult.success) {
      console.log('[AutoCommit] ✓ Commit successful')
    } else {
      console.error('[AutoCommit] Failed to commit:', commitResult.error)
    }
  } catch (error) {
    console.error('[AutoCommit] Error:', error)
  }
}
