// HU-074: Hook to show Git warning on mobile platforms
import { useState, useEffect } from 'react'
import { usePlatform } from './usePlatform'
import { isGitAvailable } from '@/utils/platformDetection'

/**
 * Hook to detect if Git is being used on a mobile platform
 * Returns whether to show the warning dialog and functions to control it
 */
export function useGitMobileWarning() {
  const platform = usePlatform()
  const [showWarning, setShowWarning] = useState(false)
  const [hasShownWarning, setHasShownWarning] = useState(false)

  const isMobile = platform.type === 'android' || platform.type === 'ios'
  const gitAvailable = isGitAvailable()

  useEffect(() => {
    // Only show warning once per session if on mobile and Git is not available
    if (isMobile && !gitAvailable && !hasShownWarning) {
      // Check if current project has Git
      checkForGitProject()
    }
  }, [isMobile, gitAvailable, hasShownWarning])

  const checkForGitProject = async () => {
    try {
      // Check if there's a .git folder in workspace
      // This would require access to filesystem
      // For now, we'll show the warning when user tries to use Git features

      // In a real implementation, you would check:
      // - If workspace has .git folder
      // - If any project has Git enabled
      // For now, we won't auto-show, but provide the hook for manual triggering
    } catch (error) {
      console.error('Error checking for Git project:', error)
    }
  }

  const triggerWarning = () => {
    if (isMobile && !gitAvailable) {
      setShowWarning(true)
      setHasShownWarning(true)
    }
  }

  const closeWarning = () => {
    setShowWarning(false)
  }

  return {
    showWarning,
    shouldShowWarning: isMobile && !gitAvailable,
    triggerWarning,
    closeWarning,
    isMobile,
    gitAvailable,
  }
}
