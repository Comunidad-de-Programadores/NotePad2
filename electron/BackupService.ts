/**
 * BackupService - Complete Backup System for BlocNotas2
 * Module 18: HU-081, HU-082, HU-083, HU-084
 *
 * Features:
 * - Automatic scheduled backups
 * - Manual backup creation
 * - Backup restoration with safety checks
 * - Backup rotation (keep last N backups)
 * - Workspace export to ZIP
 * - Workspace import from ZIP
 * - Emergency auto-save
 */

import fs from 'fs-extra'
import path from 'path'
import archiver from 'archiver'
import { createReadStream, createWriteStream } from 'fs'
import { Extract } from 'unzipper'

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

export class BackupService {
  private workspacePath: string
  private backupsPath: string
  private scheduler: NodeJS.Timeout | null = null
  private emergencySavePath: string

  constructor(workspacePath: string) {
    this.workspacePath = workspacePath
    this.backupsPath = path.join(workspacePath, '.bloc', 'backups')
    this.emergencySavePath = path.join(workspacePath, '.bloc', 'cache', 'emergency-save')
  }

  /**
   * HU-081: Create a backup of the workspace
   */
  async createBackup(options: CreateBackupOptions = {}): Promise<string> {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').split('.')[0]
    const backupName = `backup-${timestamp}`
    const backupPath = path.join(this.backupsPath, backupName)

    // Ensure backups directory exists
    await fs.ensureDir(this.backupsPath)
    await fs.ensureDir(backupPath)

    try {
      // 1. Copy all projects
      const projectsSource = path.join(this.workspacePath, 'Proyectos')
      const projectsDest = path.join(backupPath, 'Proyectos')

      if (await fs.pathExists(projectsSource)) {
        await fs.copy(projectsSource, projectsDest, {
          filter: (src: string) => {
            // Exclude .git directories by default
            return !src.includes('.git')
          }
        })
      }

      // 2. Copy templates
      const templatesSource = path.join(this.workspacePath, 'Templates')
      const templatesDest = path.join(backupPath, 'Templates')

      if (await fs.pathExists(templatesSource)) {
        await fs.copy(templatesSource, templatesDest)
      }

      // 3. Copy config files
      const configSource = path.join(this.workspacePath, '.bloc', 'app-config.json')
      const configDest = path.join(backupPath, 'app-config.json')

      if (await fs.pathExists(configSource)) {
        await fs.copy(configSource, configDest)
      }

      // 4. Copy workspace config
      const workspaceConfigSource = path.join(this.workspacePath, '.bloc', 'config.json')
      const workspaceConfigDest = path.join(backupPath, 'config.json')

      if (await fs.pathExists(workspaceConfigSource)) {
        await fs.copy(workspaceConfigSource, workspaceConfigDest)
      }

      // 5. Optionally include cache
      if (options.includeCache) {
        const cacheSource = path.join(this.workspacePath, '.bloc', 'cache')
        const cacheDest = path.join(backupPath, 'cache')

        if (await fs.pathExists(cacheSource)) {
          await fs.copy(cacheSource, cacheDest)
        }
      }

      // 6. Optionally include logs
      if (options.includeLogs) {
        const logsSource = path.join(this.workspacePath, '.bloc', 'logs')
        const logsDest = path.join(backupPath, 'logs')

        if (await fs.pathExists(logsSource)) {
          await fs.copy(logsSource, logsDest)
        }
      }

      // 7. Count projects and notes
      let projectCount = 0
      let noteCount = 0

      if (await fs.pathExists(projectsDest)) {
        const projects = await fs.readdir(projectsDest)
        projectCount = projects.length

        for (const project of projects) {
          const notesPath = path.join(projectsDest, project, 'Páginas')
          if (await fs.pathExists(notesPath)) {
            const notes = await fs.readdir(notesPath)
            noteCount += notes.filter(n => n.endsWith('.md')).length
          }
        }
      }

      // 8. Count templates
      let templateCount = 0
      if (await fs.pathExists(templatesDest)) {
        const templates = await fs.readdir(templatesDest)
        templateCount = templates.filter(t => t.endsWith('.md')).length
      }

      // 9. Create manifest
      const manifest: BackupManifest = {
        version: '1.0',
        createdAt: new Date().toISOString(),
        projectCount,
        noteCount,
        templateCount,
        workspaceName: path.basename(this.workspacePath),
      }

      await fs.writeJson(
        path.join(backupPath, 'manifest.json'),
        manifest,
        { spaces: 2 }
      )

      // 10. Optionally compress to ZIP
      if (options.compress) {
        await this.compressBackup(backupPath)
        // Remove uncompressed backup folder
        await fs.remove(backupPath)
        return `${backupPath}.zip`
      }

      return backupPath
    } catch (error) {
      // Clean up failed backup
      if (await fs.pathExists(backupPath)) {
        await fs.remove(backupPath)
      }
      throw error
    }
  }

  /**
   * HU-081: Schedule automatic backups
   */
  async scheduleBackups(frequency: 'daily' | 'weekly' | 'monthly'): Promise<void> {
    // Clear any existing scheduler
    if (this.scheduler) {
      clearInterval(this.scheduler)
      this.scheduler = null
    }

    // Calculate interval in milliseconds
    const intervals = {
      daily: 24 * 60 * 60 * 1000, // 24 hours
      weekly: 7 * 24 * 60 * 60 * 1000, // 7 days
      monthly: 30 * 24 * 60 * 60 * 1000, // 30 days
    }

    const interval = intervals[frequency]

    // Create new scheduler
    this.scheduler = setInterval(async () => {
      try {
        console.log(`[BackupService] Running scheduled backup (${frequency})`)
        await this.createBackup({ compress: true })
        await this.rotateBackups(5) // Keep last 5 backups
        console.log('[BackupService] Scheduled backup completed successfully')
      } catch (error) {
        console.error('[BackupService] Scheduled backup failed:', error)
      }
    }, interval)

    // Also run initial backup
    try {
      await this.createBackup({ compress: true })
      await this.rotateBackups(5)
    } catch (error) {
      console.error('[BackupService] Initial backup failed:', error)
    }
  }

  /**
   * HU-081: Stop automatic backups
   */
  stopScheduledBackups(): void {
    if (this.scheduler) {
      clearInterval(this.scheduler)
      this.scheduler = null
      console.log('[BackupService] Scheduled backups stopped')
    }
  }

  /**
   * HU-081: Rotate backups - keep only the last N backups
   */
  async rotateBackups(keepLast: number = 5): Promise<void> {
    const backups = await this.listBackups()

    // Sort by creation date (newest first)
    backups.sort((a, b) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )

    // Delete old backups
    for (let i = keepLast; i < backups.length; i++) {
      const backup = backups[i]
      const backupPath = backup.path || path.join(this.backupsPath, backup.name)

      try {
        await fs.remove(backupPath)
        console.log(`[BackupService] Deleted old backup: ${backup.name}`)
      } catch (error) {
        console.error(`[BackupService] Failed to delete backup ${backup.name}:`, error)
      }
    }
  }

  /**
   * HU-081: List all available backups
   */
  async listBackups(): Promise<BackupInfo[]> {
    await fs.ensureDir(this.backupsPath)

    const entries = await fs.readdir(this.backupsPath, { withFileTypes: true })
    const backupInfos: BackupInfo[] = []

    for (const entry of entries) {
      try {
        let backupPath: string
        let manifestPath: string

        if (entry.isDirectory()) {
          // Uncompressed backup
          backupPath = path.join(this.backupsPath, entry.name)
          manifestPath = path.join(backupPath, 'manifest.json')
        } else if (entry.name.endsWith('.zip')) {
          // Compressed backup
          backupPath = path.join(this.backupsPath, entry.name)
          // For ZIP files, we'll read the manifest later
          // For now, just get stats
          const stats = await fs.stat(backupPath)

          backupInfos.push({
            name: entry.name,
            createdAt: stats.mtime.toISOString(),
            size: stats.size,
            projectCount: 0, // Would need to extract ZIP to get this
            path: backupPath,
            isValid: true,
          })
          continue
        } else {
          continue
        }

        // Read manifest for uncompressed backups
        if (await fs.pathExists(manifestPath)) {
          const manifest: BackupManifest = await fs.readJson(manifestPath)
          const stats = await fs.stat(backupPath)

          backupInfos.push({
            name: entry.name,
            createdAt: manifest.createdAt,
            size: await this.getDirectorySize(backupPath),
            projectCount: manifest.projectCount,
            path: backupPath,
            isValid: true,
          })
        }
      } catch (error) {
        console.error(`[BackupService] Error reading backup ${entry.name}:`, error)
      }
    }

    // Sort by date (newest first)
    backupInfos.sort((a, b) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )

    return backupInfos
  }

  /**
   * HU-081: Restore a backup
   */
  async restoreBackup(backupName: string, options: RestoreBackupOptions = {}): Promise<void> {
    const backupPath = path.join(this.backupsPath, backupName)

    // Check if backup exists
    if (!await fs.pathExists(backupPath)) {
      throw new Error(`Backup not found: ${backupName}`)
    }

    // 1. Create safety backup of current state
    if (options.createBackupBeforeRestore !== false) {
      console.log('[BackupService] Creating safety backup before restore...')
      await this.createBackup({ compress: true })
    }

    let tempExtractPath: string | null = null

    try {
      // 2. If backup is compressed, extract it first
      if (backupPath.endsWith('.zip')) {
        tempExtractPath = path.join(this.workspacePath, '.bloc', 'cache', 'restore-temp')
        await fs.ensureDir(tempExtractPath)
        await this.extractZip(backupPath, tempExtractPath)

        // Find the actual backup folder inside
        const entries = await fs.readdir(tempExtractPath)
        if (entries.length === 1) {
          tempExtractPath = path.join(tempExtractPath, entries[0])
        }
      } else {
        tempExtractPath = backupPath
      }

      // 3. Restore projects
      const projectsSource = path.join(tempExtractPath, 'Proyectos')
      const projectsDest = path.join(this.workspacePath, 'Proyectos')

      if (await fs.pathExists(projectsSource)) {
        if (options.overwriteExisting !== false) {
          await fs.remove(projectsDest)
        }
        await fs.copy(projectsSource, projectsDest)
      }

      // 4. Restore templates
      const templatesSource = path.join(tempExtractPath, 'Templates')
      const templatesDest = path.join(this.workspacePath, 'Templates')

      if (await fs.pathExists(templatesSource)) {
        if (options.overwriteExisting !== false) {
          await fs.remove(templatesDest)
        }
        await fs.copy(templatesSource, templatesDest)
      }

      // 5. Restore app config
      const configSource = path.join(tempExtractPath, 'app-config.json')
      const configDest = path.join(this.workspacePath, '.bloc', 'app-config.json')

      if (await fs.pathExists(configSource)) {
        await fs.copy(configSource, configDest)
      }

      // 6. Restore workspace config
      const workspaceConfigSource = path.join(tempExtractPath, 'config.json')
      const workspaceConfigDest = path.join(this.workspacePath, '.bloc', 'config.json')

      if (await fs.pathExists(workspaceConfigSource)) {
        await fs.copy(workspaceConfigSource, workspaceConfigDest)
      }

      console.log('[BackupService] Backup restored successfully')
    } finally {
      // Clean up temp extraction folder
      if (tempExtractPath && backupPath.endsWith('.zip')) {
        const tempBase = path.join(this.workspacePath, '.bloc', 'cache', 'restore-temp')
        if (await fs.pathExists(tempBase)) {
          await fs.remove(tempBase)
        }
      }
    }
  }

  /**
   * HU-082: Export entire workspace to ZIP
   */
  async exportWorkspace(destination: string, excludePatterns: string[] = []): Promise<string> {
    const defaultExcludes = [
      '.bloc/cache',
      '.bloc/logs',
      '.bloc/backups',
      '**/.git',
      '**/node_modules',
    ]

    const allExcludes = [...defaultExcludes, ...excludePatterns]

    const zipPath = destination.endsWith('.zip') ? destination : `${destination}.zip`

    await this.createZip(this.workspacePath, zipPath, allExcludes)

    return zipPath
  }

  /**
   * HU-083: Import workspace from ZIP
   */
  async importWorkspace(zipPath: string, createSafetyBackup: boolean = true): Promise<void> {
    // Validate ZIP file exists
    if (!await fs.pathExists(zipPath)) {
      throw new Error(`ZIP file not found: ${zipPath}`)
    }

    // 1. Create safety backup
    if (createSafetyBackup) {
      console.log('[BackupService] Creating safety backup before import...')
      await this.createBackup({ compress: true })
    }

    // 2. Extract to workspace
    const tempExtractPath = path.join(this.workspacePath, '.bloc', 'cache', 'import-temp')

    try {
      await fs.ensureDir(tempExtractPath)
      await this.extractZip(zipPath, tempExtractPath)

      // Find the workspace root in extracted files
      let extractedRoot = tempExtractPath
      const entries = await fs.readdir(tempExtractPath)

      // If there's a single folder, it's likely the workspace root
      if (entries.length === 1 && (await fs.stat(path.join(tempExtractPath, entries[0]))).isDirectory()) {
        extractedRoot = path.join(tempExtractPath, entries[0])
      }

      // Validate structure
      const hasProjects = await fs.pathExists(path.join(extractedRoot, 'Proyectos'))
      const hasBlocFolder = await fs.pathExists(path.join(extractedRoot, '.bloc'))

      if (!hasProjects && !hasBlocFolder) {
        throw new Error('Invalid workspace structure in ZIP file')
      }

      // 3. Copy all contents
      await fs.copy(extractedRoot, this.workspacePath, {
        overwrite: true,
        filter: (src: string) => {
          // Don't copy backups, cache, or logs
          return !src.includes('.bloc/backups') &&
                 !src.includes('.bloc/cache') &&
                 !src.includes('.bloc/logs')
        }
      })

      console.log('[BackupService] Workspace imported successfully')
    } finally {
      // Clean up temp folder
      if (await fs.pathExists(tempExtractPath)) {
        await fs.remove(tempExtractPath)
      }
    }
  }

  /**
   * HU-084: Save emergency backup of a note
   */
  async saveEmergencyBackup(note: { id: string; projectId: string; title: string; content: string }): Promise<string> {
    await fs.ensureDir(this.emergencySavePath)

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
    const fileName = `emergency-${note.projectId}-${note.id}-${timestamp}.json`
    const filePath = path.join(this.emergencySavePath, fileName)

    const emergencyData = {
      ...note,
      savedAt: new Date().toISOString(),
    }

    await fs.writeJson(filePath, emergencyData, { spaces: 2 })

    console.log(`[BackupService] Emergency backup saved: ${fileName}`)
    return filePath
  }

  /**
   * HU-084: List all emergency saves
   */
  async listEmergencySaves(): Promise<any[]> {
    if (!await fs.pathExists(this.emergencySavePath)) {
      return []
    }

    const files = await fs.readdir(this.emergencySavePath)
    const emergencySaves = []

    for (const file of files) {
      if (file.startsWith('emergency-') && file.endsWith('.json')) {
        const filePath = path.join(this.emergencySavePath, file)
        const data = await fs.readJson(filePath)
        emergencySaves.push({
          ...data,
          path: filePath,
        })
      }
    }

    // Sort by savedAt (newest first)
    emergencySaves.sort((a, b) =>
      new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime()
    )

    return emergencySaves
  }

  /**
   * HU-084: Delete emergency save
   */
  async deleteEmergencySave(filePath: string): Promise<void> {
    if (await fs.pathExists(filePath)) {
      await fs.remove(filePath)
      console.log(`[BackupService] Emergency save deleted: ${filePath}`)
    }
  }

  /**
   * HU-084: Clear all emergency saves
   */
  async clearEmergencySaves(): Promise<void> {
    if (await fs.pathExists(this.emergencySavePath)) {
      await fs.emptyDir(this.emergencySavePath)
      console.log('[BackupService] All emergency saves cleared')
    }
  }

  // ============================================================================
  // Private Helper Methods
  // ============================================================================

  /**
   * Compress a backup folder to ZIP
   */
  private async compressBackup(backupPath: string): Promise<void> {
    const zipPath = `${backupPath}.zip`

    return new Promise((resolve, reject) => {
      const output = createWriteStream(zipPath)
      const archive = archiver('zip', { zlib: { level: 9 } })

      output.on('close', () => resolve())
      archive.on('error', (err) => reject(err))

      archive.pipe(output)
      archive.directory(backupPath, path.basename(backupPath))
      archive.finalize()
    })
  }

  /**
   * Create a ZIP file from a directory
   */
  private async createZip(sourceDir: string, zipPath: string, excludePatterns: string[] = []): Promise<void> {
    return new Promise((resolve, reject) => {
      const output = createWriteStream(zipPath)
      const archive = archiver('zip', { zlib: { level: 9 } })

      output.on('close', () => resolve())
      archive.on('error', (err) => reject(err))

      archive.pipe(output)

      archive.glob('**/*', {
        cwd: sourceDir,
        ignore: excludePatterns,
      })

      archive.finalize()
    })
  }

  /**
   * Extract a ZIP file
   */
  private async extractZip(zipPath: string, destination: string): Promise<void> {
    await fs.ensureDir(destination)

    return new Promise((resolve, reject) => {
      createReadStream(zipPath)
        .pipe(Extract({ path: destination }))
        .on('close', () => resolve())
        .on('error', (err: any) => reject(err))
    })
  }

  /**
   * Calculate directory size recursively
   */
  private async getDirectorySize(dirPath: string): Promise<number> {
    let size = 0

    const files = await fs.readdir(dirPath, { withFileTypes: true })

    for (const file of files) {
      const filePath = path.join(dirPath, file.name)

      if (file.isDirectory()) {
        size += await this.getDirectorySize(filePath)
      } else {
        const stats = await fs.stat(filePath)
        size += stats.size
      }
    }

    return size
  }

  /**
   * Format bytes to human readable size
   */
  static formatBytes(bytes: number, decimals: number = 2): string {
    if (bytes === 0) return '0 Bytes'

    const k = 1024
    const dm = decimals < 0 ? 0 : decimals
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB']

    const i = Math.floor(Math.log(bytes) / Math.log(k))

    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i]
  }
}
