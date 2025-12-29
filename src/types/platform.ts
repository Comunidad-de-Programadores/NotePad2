// HU-074: Platform detection types
export type PlatformType = 'web' | 'electron' | 'ios' | 'android'

export interface PlatformInfo {
  type: PlatformType
  isDesktop: boolean
  isMobile: boolean
  isNative: boolean
  version?: string
}

export interface StoragePermission {
  granted: boolean
  canRequest: boolean
  message?: string
}

export interface MobileStorageConfig {
  platform: 'android' | 'ios'
  defaultPath: string
  usesSAF: boolean // Storage Access Framework for Android 10+
  supportsICloud: boolean
  supportsFilesApp: boolean
}

export interface SyncServiceInfo {
  name: 'dropbox' | 'drive' | 'icloud' | 'none'
  detected: boolean
  path?: string
  synced: boolean
}
