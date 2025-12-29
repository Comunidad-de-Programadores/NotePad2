// Backup type definitions for Module 18: Backup System
// HU-081, HU-082, HU-083, HU-084

export interface BackupManifest {
  version: string
  createdAt: string
  projectCount: number
  noteCount?: number
  templateCount?: number
  workspaceName?: string
}

export interface BackupInfo {
  name: string
  createdAt: string
  size: number
  projectCount: number
  path?: string
  isValid?: boolean
}

export interface CreateBackupOptions {
  includeCache?: boolean
  includeLogs?: boolean
  compress?: boolean
}

export interface RestoreBackupOptions {
  createBackupBeforeRestore?: boolean
  overwriteExisting?: boolean
}

export interface BackupProgress {
  stage: 'copying' | 'compressing' | 'validating' | 'restoring'
  percentage: number
  currentFile?: string
  totalFiles?: number
  processedFiles?: number
}

export interface EmergencySaveInfo {
  noteId: string
  projectId: string
  title: string
  content: string
  savedAt: string
  path: string
}

export interface ExportWorkspaceOptions {
  destination: string
  excludePatterns?: string[]
  compress?: boolean
}

export interface ImportWorkspaceOptions {
  source: string
  createBackup?: boolean
  validate?: boolean
}

export interface BackupSchedule {
  enabled: boolean
  frequency: 'daily' | 'weekly' | 'monthly'
  lastRun?: string
  nextRun?: string
}

export interface BackupRotationConfig {
  maxBackups: number
  keepDaily?: number
  keepWeekly?: number
  keepMonthly?: number
}

export interface BackupValidationResult {
  isValid: boolean
  errors: string[]
  warnings: string[]
  manifest?: BackupManifest
}
