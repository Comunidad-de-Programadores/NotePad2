// HU-074: Wrapper component to show Git warning on mobile
import { useEffect } from 'react'
import { useGitMobileWarning } from '@/hooks/useGitMobileWarning'
import { GitNotAvailableDialog } from './GitNotAvailableDialog'

/**
 * Wrapper component that listens for Git-related actions on mobile
 * and shows the Git not available dialog
 */
export function MobileGitWarningWrapper() {
  const { showWarning, closeWarning, triggerWarning, shouldShowWarning } = useGitMobileWarning()

  useEffect(() => {
    if (!shouldShowWarning) return

    // Listen for Git panel open attempts
    const handleGitPanelOpen = () => {
      triggerWarning()
    }

    // Listen for custom events that try to use Git features
    window.addEventListener('open-git-panel', handleGitPanelOpen)

    return () => {
      window.removeEventListener('open-git-panel', handleGitPanelOpen)
    }
  }, [shouldShowWarning, triggerWarning])

  return (
    <GitNotAvailableDialog
      open={showWarning}
      onClose={closeWarning}
      hasSyncOption={true}
    />
  )
}
