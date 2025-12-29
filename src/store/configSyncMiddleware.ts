/**
 * HU-078: Config Synchronization Middleware
 * Automatically syncs app settings to .bloc/app-config.json
 */

import type { StateCreator } from 'zustand'
import type { AppConfig } from '@/types/config'

/**
 * Check if file system is available
 */
function isFileSystemEnabled(): boolean {
  return typeof window !== 'undefined' && window.electronAPI?.fileSystem !== undefined
}

/**
 * Extract settings from app store state
 */
function extractSettings(state: any): AppConfig {
  return {
    // Appearance
    appearance: state.appearance,

    // Language
    language: state.language,
    region: state.region,

    // Keyboard Shortcuts
    keyboardShortcuts: state.keyboardShortcuts,

    // Backup
    backup: state.backup,

    // Donation
    donation: state.donation,

    // Tutorial
    showTutorial: state.showTutorial,
    tutorialStep: state.tutorialStep,

    // UI State
    sidebarOpen: state.sidebarOpen,

    // Version
    version: '1.0',
  }
}

/**
 * Debounce helper to avoid excessive sync calls
 */
function debounce<T extends (...args: any[]) => any>(fn: T, delay: number): T {
  let timeoutId: NodeJS.Timeout | null = null

  return ((...args: any[]) => {
    if (timeoutId) {
      clearTimeout(timeoutId)
    }

    timeoutId = setTimeout(() => {
      fn(...args)
      timeoutId = null
    }, delay)
  }) as T
}

/**
 * Sync config to file system
 */
async function syncConfig(config: AppConfig): Promise<void> {
  if (!isFileSystemEnabled()) {
    console.warn('[ConfigSyncMiddleware] Electron API not available, skipping sync')
    return
  }

  try {
    const result = await window.electronAPI?.fileSystem.saveAppConfig(config)
    if (result && !result.success) {
      console.error('[ConfigSyncMiddleware] Failed to save config:', result.error)
    }
  } catch (error) {
    console.error('[ConfigSyncMiddleware] Error saving config:', error)
  }
}

// Debounced sync function (2 seconds delay as per requirements)
const debouncedSync = debounce(syncConfig, 2000)

/**
 * Config Synchronization Middleware
 *
 * This middleware intercepts settings mutations and automatically
 * syncs them to .bloc/app-config.json via Electron APIs.
 *
 * Features:
 * - Automatic detection of setting changes
 * - Debounced sync (2 seconds) to batch rapid changes
 * - Error handling
 * - Non-blocking (runs in background)
 */
export const configSyncMiddleware = <T,>(
  config: StateCreator<T, [], []>
): StateCreator<T, [], []> => {
  return (set, get, api) => {
    const wrappedSet = ((args: any) => {
      // Apply mutation
      set(args)

      // Get new state after mutation
      const newState = get()

      // Extract settings
      const settings = extractSettings(newState)

      // Sync settings in background (debounced)
      debouncedSync(settings)
    }) as typeof set

    return config(wrappedSet, get, api)
  }
}

/**
 * Force immediate sync without debouncing
 * Useful for app close events
 */
export async function forceSyncConfig(state: any): Promise<void> {
  const settings = extractSettings(state)
  await syncConfig(settings)
}
