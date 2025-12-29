// HU-074: Platform detection utilities
import type { PlatformInfo, PlatformType } from '../types/platform'

/**
 * Detect current platform
 */
export function detectPlatform(): PlatformInfo {
  // Check if running in Electron
  if (window.electronAPI) {
    return {
      type: 'electron',
      isDesktop: true,
      isMobile: false,
      isNative: true,
    }
  }

  // Check for Capacitor (mobile native)
  const capacitor = (window as any).Capacitor
  if (capacitor) {
    const platform = capacitor.getPlatform()

    if (platform === 'ios') {
      return {
        type: 'ios',
        isDesktop: false,
        isMobile: true,
        isNative: true,
      }
    }

    if (platform === 'android') {
      return {
        type: 'android',
        isDesktop: false,
        isMobile: true,
        isNative: true,
      }
    }
  }

  // Default to web
  return {
    type: 'web',
    isDesktop: false,
    isMobile: isMobileDevice(),
    isNative: false,
  }
}

/**
 * Check if current device is mobile based on user agent and screen size
 */
function isMobileDevice(): boolean {
  const userAgent = navigator.userAgent.toLowerCase()
  const isMobileUA = /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(userAgent)
  const isSmallScreen = window.innerWidth < 768

  return isMobileUA || isSmallScreen
}

/**
 * Check if platform supports native file system
 */
export function supportsNativeFileSystem(): boolean {
  const platform = detectPlatform()
  return platform.type === 'electron' || platform.type === 'ios' || platform.type === 'android'
}

/**
 * Check if Git is available on current platform
 */
export function isGitAvailable(): boolean {
  const platform = detectPlatform()
  // Git only available on Electron (desktop)
  return platform.type === 'electron'
}

/**
 * Get platform display name
 */
export function getPlatformName(type: PlatformType): string {
  const names: Record<PlatformType, string> = {
    web: 'Web',
    electron: 'Desktop',
    ios: 'iOS',
    android: 'Android',
  }
  return names[type]
}
