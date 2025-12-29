// HU-074: Mobile file system service using Capacitor
import type { StoragePermission, SyncServiceInfo } from '../types/platform'

// Define MobileStorageConfig type
export interface MobileStorageConfig {
  platform: 'android' | 'ios'
  defaultPath: string
  usesSAF: boolean
  supportsICloud: boolean
  supportsFilesApp: boolean
}

/**
 * Mobile-specific file system service
 * Uses Capacitor Filesystem API for Android and iOS
 */
export class MobileFileSystemService {
  private basePath: string = ''
  private platform: 'android' | 'ios' = 'android'

  constructor() {
    this.detectPlatform()
  }

  /**
   * Detect platform and set defaults
   */
  private detectPlatform(): void {
    const capacitor = (window as any).Capacitor
    if (capacitor) {
      const platform = capacitor.getPlatform()
      this.platform = platform === 'ios' ? 'ios' : 'android'
      this.basePath = this.getDefaultPath()
    }
  }

  /**
   * Get platform-specific default path
   */
  private getDefaultPath(): string {
    if (this.platform === 'android') {
      // Android: Documents/Bloc de Notas 2
      return 'Bloc de Notas 2'
    } else {
      // iOS: App Documents Directory
      return 'Bloc de Notas 2'
    }
  }

  /**
   * Get mobile storage configuration
   */
  getMobileConfig(): MobileStorageConfig {
    return {
      platform: this.platform,
      defaultPath: this.getDefaultPath(),
      usesSAF: this.platform === 'android', // Storage Access Framework
      supportsICloud: this.platform === 'ios',
      supportsFilesApp: true, // Both platforms support Files app
    }
  }

  /**
   * Request storage permissions
   */
  async requestPermissions(): Promise<StoragePermission> {
    // Check if Capacitor is available
    const capacitor = (window as any).Capacitor
    if (!capacitor) {
      return {
        granted: false,
        canRequest: false,
        message: 'Capacitor not available',
      }
    }

    try {
      const { Filesystem } = capacitor.Plugins

      // For Android 10+ (API 29+), we use scoped storage
      if (this.platform === 'android') {
        // Check permissions
        const permissions = await Filesystem.checkPermissions()

        if (permissions.publicStorage !== 'granted') {
          // Request permissions
          const result = await Filesystem.requestPermissions()
          return {
            granted: result.publicStorage === 'granted',
            canRequest: true,
            message: result.publicStorage !== 'granted'
              ? 'Se requieren permisos de almacenamiento para guardar tus notas'
              : undefined,
          }
        }

        return {
          granted: true,
          canRequest: true,
        }
      }

      // iOS doesn't require explicit permissions for app's Documents directory
      return {
        granted: true,
        canRequest: false,
        message: 'iOS no requiere permisos para el directorio de la app',
      }
    } catch (error) {
      console.error('Error requesting permissions:', error)
      return {
        granted: false,
        canRequest: true,
        message: (error as Error).message,
      }
    }
  }

  /**
   * Initialize mobile workspace
   */
  async initializeWorkspace(): Promise<boolean> {
    try {
      const capacitor = (window as any).Capacitor
      if (!capacitor) {
        return false
      }

      const { Directory } = capacitor.Plugins

      // Get directory based on platform
      const directory = this.platform === 'android'
        ? Directory.Documents
        : Directory.Documents

      // Create folder structure
      await this.ensureDirectory('Proyectos', directory)
      await this.ensureDirectory('Templates', directory)
      await this.ensureDirectory('Archivados', directory)
      await this.ensureDirectory('.bloc', directory)
      await this.ensureDirectory('.bloc/cache', directory)
      await this.ensureDirectory('.bloc/backups', directory)

      // Create config file if it doesn't exist
      await this.createConfigIfNeeded(directory)

      return true
    } catch (error) {
      console.error('Error initializing mobile workspace:', error)
      return false
    }
  }

  /**
   * Ensure directory exists
   */
  private async ensureDirectory(path: string, directory: any): Promise<void> {
    try {
      const capacitor = (window as any).Capacitor
      const { Filesystem } = capacitor.Plugins

      const fullPath = `${this.basePath}/${path}`

      await Filesystem.mkdir({
        path: fullPath,
        directory,
        recursive: true,
      })
    } catch (error) {
      // Directory might already exist, ignore error
      if (!(error as any).message?.includes('exists')) {
        throw error
      }
    }
  }

  /**
   * Create config file if needed
   */
  private async createConfigIfNeeded(directory: any): Promise<void> {
    try {
      const capacitor = (window as any).Capacitor
      const { Filesystem } = capacitor.Plugins

      const configPath = `${this.basePath}/.bloc/config.json`

      // Check if exists
      try {
        await Filesystem.readFile({
          path: configPath,
          directory,
        })
        // File exists, no need to create
        return
      } catch {
        // File doesn't exist, create it
      }

      const config = {
        version: '1.0.0',
        platform: this.platform,
        createdAt: new Date().toISOString(),
        lastModified: new Date().toISOString(),
      }

      await Filesystem.writeFile({
        path: configPath,
        data: JSON.stringify(config, null, 2),
        directory,
        encoding: 'utf8' as any,
      })
    } catch (error) {
      console.error('Error creating config:', error)
    }
  }

  /**
   * Detect if workspace is in a sync service folder
   */
  async detectSyncService(): Promise<SyncServiceInfo> {
    // This is a simplified version - in a real implementation,
    // you would check the actual path or use platform-specific APIs

    try {
      const capacitor = (window as any).Capacitor
      if (!capacitor) {
        return { name: 'none', detected: false, synced: false }
      }

      // For iOS, check if iCloud is enabled
      if (this.platform === 'ios') {
        // This would require Capacitor iCloud plugin
        return {
          name: 'icloud',
          detected: false, // Would need actual detection
          synced: false,
        }
      }

      // For Android, we can't easily detect Dropbox/Drive sync
      // User would need to manually select sync folder
      return {
        name: 'none',
        detected: false,
        synced: false,
      }
    } catch (error) {
      console.error('Error detecting sync service:', error)
      return {
        name: 'none',
        detected: false,
        synced: false,
      }
    }
  }

  /**
   * Get workspace path for display
   */
  getWorkspacePath(): string {
    if (this.platform === 'android') {
      return `/storage/emulated/0/Documents/${this.basePath}`
    } else {
      return `App Documents/${this.basePath}`
    }
  }

  /**
   * Check if workspace is accessible via Files app
   */
  isAccessibleViaFilesApp(): boolean {
    return true // Both iOS and Android support this
  }

  /**
   * Share workspace folder (iOS only)
   */
  async shareWorkspaceFolder(): Promise<boolean> {
    if (this.platform !== 'ios') {
      return false
    }

    try {
      const capacitor = (window as any).Capacitor
      if (!capacitor) {
        return false
      }

      const { Share } = capacitor.Plugins

      await Share.share({
        title: 'Bloc de Notas 2 - Workspace',
        text: `Ubicación: ${this.getWorkspacePath()}`,
        dialogTitle: 'Compartir carpeta de workspace',
      })

      return true
    } catch (error) {
      console.error('Error sharing folder:', error)
      return false
    }
  }
}

/**
 * Check if mobile file system is available
 */
export function isMobileFileSystemAvailable(): boolean {
  const capacitor = (window as any).Capacitor
  return capacitor !== undefined
}

/**
 * Create mobile file system service instance
 */
export function createMobileFileSystemService(): MobileFileSystemService | null {
  if (isMobileFileSystemAvailable()) {
    return new MobileFileSystemService()
  }
  return null
}
