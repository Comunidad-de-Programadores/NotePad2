// HU-074: Sync status indicator for mobile
import { useState, useEffect } from 'react'
import { Cloud, CloudOff } from 'lucide-react'
import { usePlatform } from '@/hooks/usePlatform'
import { createMobileFileSystemService } from '@/services/MobileFileSystemService'
import type { SyncServiceInfo } from '@/types/platform'

export function SyncStatusIndicator() {
  const platform = usePlatform()
  const [syncInfo, setSyncInfo] = useState<SyncServiceInfo | null>(null)
  const [loading, setLoading] = useState(true)

  // Only show on mobile
  const isMobile = platform.type === 'android' || platform.type === 'ios'

  useEffect(() => {
    if (isMobile) {
      detectSync()
    }
  }, [isMobile])

  const detectSync = async () => {
    try {
      const service = createMobileFileSystemService()
      if (!service) return

      const sync = await service.detectSyncService()
      setSyncInfo(sync)
    } catch (error) {
      console.error('Error detecting sync:', error)
    } finally {
      setLoading(false)
    }
  }

  // Don't render on desktop
  if (!isMobile || loading || !syncInfo) {
    return null
  }

  // Only show if synced
  if (!syncInfo.detected || !syncInfo.synced) {
    return null
  }

  return (
    <div className="flex items-center gap-1.5 px-2 py-1 bg-blue-50 dark:bg-blue-950/20 text-blue-700 dark:text-blue-400 rounded-md text-xs">
      <Cloud className="w-3.5 h-3.5" />
      <span>Synced with {syncInfo.name}</span>
    </div>
  )
}

/**
 * Simple sync badge for minimal display
 */
export function SyncBadge() {
  const platform = usePlatform()
  const [syncInfo, setSyncInfo] = useState<SyncServiceInfo | null>(null)

  const isMobile = platform.type === 'android' || platform.type === 'ios'

  useEffect(() => {
    if (isMobile) {
      detectSync()
    }
  }, [isMobile])

  const detectSync = async () => {
    try {
      const service = createMobileFileSystemService()
      if (!service) return

      const sync = await service.detectSyncService()
      setSyncInfo(sync)
    } catch (error) {
      console.error('Error detecting sync:', error)
    }
  }

  if (!isMobile || !syncInfo?.detected) {
    return null
  }

  return (
    <div className="flex items-center gap-1 text-blue-500 dark:text-blue-400" title={`Synced with ${syncInfo.name}`}>
      {syncInfo.synced ? (
        <Cloud className="w-3.5 h-3.5" />
      ) : (
        <CloudOff className="w-3.5 h-3.5 text-gray-400" />
      )}
    </div>
  )
}
