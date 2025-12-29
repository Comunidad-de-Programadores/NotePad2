// HU-074: Platform detection hook
import { useState, useEffect } from 'react'
import { detectPlatform } from '../utils/platformDetection'
import type { PlatformInfo } from '../types/platform'

export function usePlatform(): PlatformInfo {
  const [platform, setPlatform] = useState<PlatformInfo>(detectPlatform())

  useEffect(() => {
    // Re-detect on mount (for hot reload in development)
    const currentPlatform = detectPlatform()
    setPlatform(currentPlatform)
  }, [])

  return platform
}
