/**
 * HU-075: Sync Status Indicator
 * Shows the current synchronization status with file system
 */

import { useEffect, useState } from 'react'
import { getSyncStatus } from '@/store/fileSystemMiddleware'
import { Loader2, CheckCircle2, AlertCircle } from 'lucide-react'

interface SyncStatusProps {
  showLabel?: boolean
  className?: string
}

export function SyncStatus({ showLabel = true, className = '' }: SyncStatusProps) {
  const [status, setStatus] = useState<'idle' | 'syncing' | 'error'>('idle')
  const [pendingCount, setPendingCount] = useState(0)
  const [lastError, setLastError] = useState<string | null>(null)

  useEffect(() => {
    // Check sync status every second
    const interval = setInterval(() => {
      const syncStatus = getSyncStatus()
      setPendingCount(syncStatus.pendingOperations)
      setLastError(syncStatus.lastError)

      if (syncStatus.pendingOperations > 0) {
        setStatus('syncing')
      } else if (syncStatus.lastError) {
        setStatus('error')
      } else {
        setStatus('idle')
      }
    }, 1000)

    return () => clearInterval(interval)
  }, [])

  // Don't render if file system is not available
  if (typeof window === 'undefined' || !window.electronAPI?.fileSystem) {
    return null
  }

  const getIcon = () => {
    switch (status) {
      case 'syncing':
        return <Loader2 className="w-4 h-4 animate-spin text-blue-500" />
      case 'error':
        return <AlertCircle className="w-4 h-4 text-red-500" />
      case 'idle':
        return <CheckCircle2 className="w-4 h-4 text-green-500" />
    }
  }

  const getLabel = () => {
    switch (status) {
      case 'syncing':
        return `Sincronizando ${pendingCount} ${pendingCount === 1 ? 'cambio' : 'cambios'}...`
      case 'error':
        return 'Error de sincronización'
      case 'idle':
        return 'Sincronizado'
    }
  }

  const getTooltip = () => {
    if (status === 'error' && lastError) {
      return lastError
    }
    return getLabel()
  }

  return (
    <div
      className={`flex items-center gap-2 text-sm ${className}`}
      title={getTooltip()}
    >
      {getIcon()}
      {showLabel && <span className="text-gray-600 dark:text-gray-400">{getLabel()}</span>}
    </div>
  )
}

/**
 * Compact version for toolbar/status bar
 */
export function SyncStatusCompact() {
  return <SyncStatus showLabel={false} />
}
