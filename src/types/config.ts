/**
 * Configuration persistence types for HU-078, HU-079, HU-080
 */

import type { AppearanceSettings, BackupSettings, KeyboardShortcut, DonationSettings } from './settings'
import type { CustomPageTemplate } from './note'

/**
 * Application configuration persisted to .bloc/app-config.json
 */
export interface AppConfig {
  // Appearance (HU-035)
  appearance: AppearanceSettings

  // Language (HU-036)
  language: string
  region: string

  // Keyboard Shortcuts (HU-037)
  keyboardShortcuts: Record<string, KeyboardShortcut>

  // Backup (HU-038)
  backup: BackupSettings

  // Donation
  donation: DonationSettings

  // Tutorial
  showTutorial: boolean
  tutorialStep: number

  // UI State (persisted)
  sidebarOpen: boolean

  // Workspace metadata
  lastWorkspacePath?: string
  recentWorkspaces?: string[]

  // Version for future migrations
  version: string
}

/**
 * Version history metadata persisted to .versions/{noteId}/versions.json
 */
export interface VersionMetadata {
  id: string
  timestamp: number
  changeType: 'auto' | 'manual' | 'before-destructive'
  changeDescription?: string
  fileName: string // The .md file containing the version content
}

/**
 * Custom templates export/import format
 * Persisted to Templates/custom-templates.json
 */
export interface TemplatesConfig {
  version: string
  lastModified: string
  templates: CustomPageTemplate[]
}

/**
 * Version history storage structure
 */
export interface VersionsConfig {
  version: string
  noteId: string
  projectId: string
  versions: VersionMetadata[]
}
