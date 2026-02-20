import { app, BrowserWindow, ipcMain, dialog, shell, clipboard } from 'electron'
import path from 'path'
import { fileURLToPath } from 'url'
import { dirname } from 'path'
import { exec } from 'child_process'
import Store from 'electron-store'
import { FileSystemService } from './FileSystemService'
import { AssetManager } from './AssetManager'
import { GitService } from './GitService'
import { BackupService } from './BackupService'
import AnalyticsService from './AnalyticsService'

// Define __dirname for ES modules
const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)


// Inicializar electron-store para persistencia
const store = new Store()

// Inicializar FileSystemService
let fileSystemService: FileSystemService | null = null

// Inicializar AssetManager
let assetManager: AssetManager | null = null

// Inicializar GitService
const gitService = new GitService()

// Inicializar BackupService
let backupService: BackupService | null = null

// Keep a global reference of the window object
let mainWindow: BrowserWindow | null = null

const isDev = process.env.NODE_ENV === 'development'

function createWindow() {
  console.log('[Main] Creating window...')
  console.log('[Main] __dirname:', __dirname)

  // Create the browser window with custom titlebar
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    webPreferences: {
      preload: path.join(__dirname, 'preload.mjs'), // FIXED: Changed from preload.js to preload.mjs
      contextIsolation: true,
      nodeIntegration: false,
    },
    // Custom titlebar configuration
    frame: false, // Remove native frame for custom titlebar
    titleBarStyle: 'hidden',
    titleBarOverlay: false,
    backgroundColor: '#1a1a1a',
    show: false, // No mostrar hasta que esté listo
  })

  // Mostrar ventana cuando esté lista para prevenir flash
  mainWindow.once('ready-to-show', () => {
    mainWindow?.show()
  })

  // Send window state changes to renderer for custom titlebar
  mainWindow.on('maximize', () => {
    mainWindow?.webContents.send('window-maximized-change', true)
  })
  mainWindow.on('unmaximize', () => {
    mainWindow?.webContents.send('window-maximized-change', false)
  })

  // Load the app
  if (isDev) {
    mainWindow.loadURL('http://localhost:5173')
    mainWindow.webContents.openDevTools()
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'))
  }

  // Emitted when the window is closed
  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

// This method will be called when Electron has finished initialization
app.whenReady().then(() => {
  createWindow()

  app.on('activate', () => {
    // On macOS it's common to re-create a window when dock icon is clicked
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

// Quit when all windows are closed, except on macOS
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// IPC Handlers

// Window control handlers for custom titlebar
ipcMain.handle('window-minimize', () => {
  mainWindow?.minimize()
})

ipcMain.handle('window-maximize', () => {
  if (mainWindow?.isMaximized()) {
    mainWindow.unmaximize()
  } else {
    mainWindow?.maximize()
  }
})

ipcMain.handle('window-close', () => {
  mainWindow?.close()
})

ipcMain.handle('window-is-maximized', () => {
  return mainWindow?.isMaximized() ?? false
})

ipcMain.handle('store-get', (_event, key: string) => {
  return store.get(key)
})

ipcMain.handle('store-set', (_event, key: string, value: unknown) => {
  store.set(key, value)
})

ipcMain.handle('store-delete', (_event, key: string) => {
  store.delete(key)
})

ipcMain.handle('store-clear', () => {
  store.clear()
})

// FileSystem IPC Handlers

// Initialize workspace
ipcMain.handle('fs-initialize-workspace', async (_event, customPath?: string) => {
  try {
    if (!fileSystemService) {
      fileSystemService = new FileSystemService(customPath)
    } else if (customPath) {
      fileSystemService.setWorkspacePath(customPath)
    }
    await fileSystemService.initializeWorkspace()

    // HU-065: Initialize AssetManager
    const workspacePath = fileSystemService.getWorkspacePath()
    if (!assetManager) {
      assetManager = new AssetManager(workspacePath)
    }

    // HU-081: Initialize BackupService
    if (!backupService) {
      backupService = new BackupService(workspacePath)
    }

    // Load app config and schedule backups if enabled
    try {
      const config = await fileSystemService.loadAppConfig()
      if (config?.backup?.autoBackup && config?.backup?.backupFrequency) {
        await backupService.scheduleBackups(config.backup.backupFrequency)
      }
    } catch (error) {
      console.error('Error loading backup config:', error)
    }

    // HU-102: Initialize AnalyticsService
    try {
      AnalyticsService.setWorkspacePath(workspacePath)
      await AnalyticsService.initializeAnalytics()
    } catch (error) {
      console.error('Error initializing analytics:', error)
    }

    return { success: true, workspacePath }
  } catch (error) {
    console.error('Error initializing workspace:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Get workspace path
ipcMain.handle('fs-get-workspace-path', () => {
  if (!fileSystemService) {
    fileSystemService = new FileSystemService()
  }
  return fileSystemService.getWorkspacePath()
})

// Check if workspace exists
ipcMain.handle('fs-workspace-exists', async (_event, workspacePath?: string) => {
  if (!fileSystemService) {
    fileSystemService = new FileSystemService()
  }
  return await fileSystemService.workspaceExists(workspacePath)
})

// Select workspace folder
ipcMain.handle('fs-select-workspace-folder', async () => {
  const result = await dialog.showOpenDialog({
    properties: ['openDirectory', 'createDirectory'],
    title: 'Seleccionar ubicación del workspace',
    buttonLabel: 'Seleccionar',
  })

  if (result.canceled || result.filePaths.length === 0) {
    return null
  }

  return result.filePaths[0]
})

// Save note
ipcMain.handle('fs-save-note', async (_event, note) => {
  try {
    if (!fileSystemService) {
      throw new Error('FileSystemService not initialized')
    }
    await fileSystemService.saveNote(note)
    return { success: true }
  } catch (error) {
    console.error('Error saving note:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Load note
ipcMain.handle('fs-load-note', async (_event, projectId: string, noteId: string) => {
  try {
    if (!fileSystemService) {
      throw new Error('FileSystemService not initialized')
    }
    const note = await fileSystemService.loadNote(projectId, noteId)
    return { success: true, note }
  } catch (error) {
    console.error('Error loading note:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Delete note
ipcMain.handle('fs-delete-note', async (_event, projectId: string, noteId: string) => {
  try {
    if (!fileSystemService) {
      throw new Error('FileSystemService not initialized')
    }
    await fileSystemService.deleteNote(projectId, noteId)
    return { success: true }
  } catch (error) {
    console.error('Error deleting note:', error)
    return { success: false, error: (error as Error).message }
  }
})

// List notes
ipcMain.handle('fs-list-notes', async (_event, projectId: string) => {
  try {
    if (!fileSystemService) {
      throw new Error('FileSystemService not initialized')
    }
    const notes = await fileSystemService.listNotes(projectId)
    return { success: true, notes }
  } catch (error) {
    console.error('Error listing notes:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Save project
ipcMain.handle('fs-save-project', async (_event, project) => {
  try {
    if (!fileSystemService) {
      throw new Error('FileSystemService not initialized')
    }
    await fileSystemService.saveProject(project)
    return { success: true }
  } catch (error) {
    console.error('Error saving project:', error)
    return { success: false, error: (error as Error).message }
  }
})

// HU-105: Create example project
ipcMain.handle('fs-create-example-project', async () => {
  try {
    if (!fileSystemService) {
      throw new Error('FileSystemService not initialized')
    }
    await fileSystemService.createExampleProject()
    return { success: true }
  } catch (error) {
    console.error('Error creating example project:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Load project
ipcMain.handle('fs-load-project', async (_event, projectId: string) => {
  try {
    if (!fileSystemService) {
      throw new Error('FileSystemService not initialized')
    }
    const project = await fileSystemService.loadProject(projectId)
    return { success: true, project }
  } catch (error) {
    console.error('Error loading project:', error)
    return { success: false, error: (error as Error).message }
  }
})

// List projects
ipcMain.handle('fs-list-projects', async () => {
  try {
    if (!fileSystemService) {
      throw new Error('FileSystemService not initialized')
    }
    const projects = await fileSystemService.listProjects()
    return { success: true, projects }
  } catch (error) {
    console.error('Error listing projects:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Delete project
ipcMain.handle('fs-delete-project', async (_event, projectId: string) => {
  try {
    if (!fileSystemService) {
      throw new Error('FileSystemService not initialized')
    }
    await fileSystemService.deleteProject(projectId)
    return { success: true }
  } catch (error) {
    console.error('Error deleting project:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Watch file for external changes
ipcMain.handle('fs-watch-file', (_event, filePath: string) => {
  try {
    if (!fileSystemService) {
      throw new Error('FileSystemService not initialized')
    }

    fileSystemService.watchFile(filePath, (event, changedPath) => {
      // Send event to renderer process
      mainWindow?.webContents.send('fs-file-changed', { event, path: changedPath })
    })

    return { success: true }
  } catch (error) {
    console.error('Error watching file:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Unwatch file
ipcMain.handle('fs-unwatch-file', (_event, filePath: string) => {
  try {
    if (!fileSystemService) {
      throw new Error('FileSystemService not initialized')
    }
    fileSystemService.unwatchFile(filePath)
    return { success: true }
  } catch (error) {
    console.error('Error unwatching file:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Load workspace config
ipcMain.handle('fs-load-config', async () => {
  try {
    if (!fileSystemService) {
      fileSystemService = new FileSystemService()
    }
    const config = await fileSystemService.loadConfig()
    return { success: true, config }
  } catch (error) {
    console.error('Error loading config:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Save workspace config
ipcMain.handle('fs-save-config', async (_event, config) => {
  try {
    if (!fileSystemService) {
      throw new Error('FileSystemService not initialized')
    }
    await fileSystemService.saveConfig(config)
    return { success: true }
  } catch (error) {
    console.error('Error saving config:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Validate workspace path
ipcMain.handle('fs-validate-workspace-path', async (_event, pathToCheck: string) => {
  try {
    if (!fileSystemService) {
      fileSystemService = new FileSystemService()
    }
    const result = await fileSystemService.validateWorkspacePath(pathToCheck)
    return { success: true, ...result }
  } catch (error) {
    console.error('Error validating workspace path:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Open workspace in explorer
ipcMain.handle('fs-open-in-explorer', async () => {
  try {
    if (!fileSystemService) {
      throw new Error('FileSystemService not initialized')
    }
    await fileSystemService.openInExplorer()
    return { success: true }
  } catch (error) {
    console.error('Error opening in explorer:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Save emergency backup
ipcMain.handle('fs-save-emergency-backup', async (_event, note) => {
  try {
    if (!fileSystemService) {
      throw new Error('FileSystemService not initialized')
    }
    const backupPath = await fileSystemService.saveEmergencyBackup(note)
    return { success: true, backupPath }
  } catch (error) {
    console.error('Error saving emergency backup:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Save conflict backup
ipcMain.handle(
  'fs-save-conflict-backup',
  async (_event, projectId: string, noteId: string, content: string) => {
    try {
      if (!fileSystemService) {
        throw new Error('FileSystemService not initialized')
      }
      const conflictPath = await fileSystemService.saveConflictBackup(projectId, noteId, content)
      return { success: true, conflictPath }
    } catch (error) {
      console.error('Error saving conflict backup:', error)
      return { success: false, error: (error as Error).message }
    }
  }
)

// Log error
ipcMain.handle('fs-log-error', async (_event, error: Error, context?: string) => {
  try {
    if (!fileSystemService) {
      throw new Error('FileSystemService not initialized')
    }
    await fileSystemService.logError(error, context)
    return { success: true }
  } catch (err) {
    console.error('Error logging error:', err)
    return { success: false, error: (err as Error).message }
  }
})

// HU-078: App Config Persistence
ipcMain.handle('fs-save-app-config', async (_event, config: any) => {
  try {
    if (!fileSystemService) {
      throw new Error('FileSystemService not initialized')
    }
    await fileSystemService.saveAppConfig(config)
    return { success: true }
  } catch (error) {
    console.error('Error saving app config:', error)
    return { success: false, error: (error as Error).message }
  }
})

ipcMain.handle('fs-load-app-config', async () => {
  try {
    if (!fileSystemService) {
      throw new Error('FileSystemService not initialized')
    }
    const config = await fileSystemService.loadAppConfig()
    return { success: true, config }
  } catch (error) {
    console.error('Error loading app config:', error)
    return { success: false, error: (error as Error).message }
  }
})

// HU-079: Templates Persistence
ipcMain.handle('fs-save-templates', async (_event, templates: any[]) => {
  try {
    if (!fileSystemService) {
      throw new Error('FileSystemService not initialized')
    }
    await fileSystemService.saveTemplates(templates)
    return { success: true }
  } catch (error) {
    console.error('Error saving templates:', error)
    return { success: false, error: (error as Error).message }
  }
})

ipcMain.handle('fs-load-templates', async () => {
  try {
    if (!fileSystemService) {
      throw new Error('FileSystemService not initialized')
    }
    const templates = await fileSystemService.loadTemplates()
    return { success: true, templates }
  } catch (error) {
    console.error('Error loading templates:', error)
    return { success: false, error: (error as Error).message }
  }
})

// HU-080: Version History Persistence
ipcMain.handle('fs-save-version', async (_event, projectId: string, noteId: string, version: any) => {
  try {
    if (!fileSystemService) {
      throw new Error('FileSystemService not initialized')
    }
    await fileSystemService.saveVersion(projectId, noteId, version)
    return { success: true }
  } catch (error) {
    console.error('Error saving version:', error)
    return { success: false, error: (error as Error).message }
  }
})

ipcMain.handle('fs-load-versions', async (_event, projectId: string, noteId: string) => {
  try {
    if (!fileSystemService) {
      throw new Error('FileSystemService not initialized')
    }
    const versions = await fileSystemService.loadVersions(projectId, noteId)
    return { success: true, versions }
  } catch (error) {
    console.error('Error loading versions:', error)
    return { success: false, error: (error as Error).message }
  }
})

ipcMain.handle('fs-delete-old-versions', async (_event, projectId: string, noteId: string, keepLast?: number) => {
  try {
    if (!fileSystemService) {
      throw new Error('FileSystemService not initialized')
    }
    await fileSystemService.deleteOldVersions(projectId, noteId, keepLast)
    return { success: true }
  } catch (error) {
    console.error('Error deleting old versions:', error)
    return { success: false, error: (error as Error).message }
  }
})

ipcMain.handle('fs-delete-all-versions', async (_event, projectId: string, noteId: string) => {
  try {
    if (!fileSystemService) {
      throw new Error('FileSystemService not initialized')
    }
    await fileSystemService.deleteAllVersions(projectId, noteId)
    return { success: true }
  } catch (error) {
    console.error('Error deleting all versions:', error)
    return { success: false, error: (error as Error).message }
  }
})

// HU-064: File Explorer Integration

// Reveal file/folder in native file explorer
ipcMain.handle('shell-show-item-in-folder', async (_event, filePath: string) => {
  try {
    shell.showItemInFolder(filePath)
    return { success: true }
  } catch (error) {
    console.error('Error showing item in folder:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Open path in native file explorer
ipcMain.handle('shell-open-path', async (_event, folderPath: string) => {
  try {
    await shell.openPath(folderPath)
    return { success: true }
  } catch (error) {
    console.error('Error opening path:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Copy text to clipboard
ipcMain.handle('clipboard-write-text', async (_event, text: string) => {
  try {
    clipboard.writeText(text)
    return { success: true }
  } catch (error) {
    console.error('Error writing to clipboard:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Open terminal at path
ipcMain.handle('shell-open-terminal', async (_event, dirPath: string) => {
  try {
    const platform = process.platform

    if (platform === 'darwin') {
      // macOS - Open Terminal.app
      exec(`open -a Terminal "${dirPath}"`)
    } else if (platform === 'win32') {
      // Windows - Open Command Prompt
      exec(`start cmd /K cd /d "${dirPath}"`)
    } else {
      // Linux - Try common terminals
      exec(`x-terminal-emulator --working-directory="${dirPath}" || gnome-terminal --working-directory="${dirPath}" || konsole --workdir "${dirPath}" || xterm -e "cd '${dirPath}' && bash"`)
    }

    return { success: true }
  } catch (error) {
    console.error('Error opening terminal:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Get project path
ipcMain.handle('fs-get-project-path', (_event, projectId: string) => {
  try {
    if (!fileSystemService) {
      throw new Error('FileSystemService not initialized')
    }
    const projectPath = path.join(fileSystemService.getWorkspacePath(), 'Proyectos', projectId)
    return { success: true, path: projectPath }
  } catch (error) {
    console.error('Error getting project path:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Get note file path
ipcMain.handle('fs-get-note-path', async (_event, projectId: string, noteId: string) => {
  try {
    if (!fileSystemService) {
      throw new Error('FileSystemService not initialized')
    }

    // Load metadata to get the filename
    const projectPath = path.join(fileSystemService.getWorkspacePath(), 'Proyectos', projectId)
    const metadataPath = path.join(projectPath, '.metadata.json')

    if (!(await require('fs-extra').pathExists(metadataPath))) {
      throw new Error('Metadata file not found')
    }

    const metadata = await require('fs-extra').readJSON(metadataPath)
    const fileName = metadata[noteId]

    if (!fileName) {
      throw new Error('Note not found in metadata')
    }

    const notePath = path.join(projectPath, 'Páginas', fileName)
    return { success: true, path: notePath }
  } catch (error) {
    console.error('Error getting note path:', error)
    return { success: false, error: (error as Error).message }
  }
})

// HU-065: Asset Management

// Copy asset to workspace
ipcMain.handle('asset-copy-to-workspace', async (_event, sourcePath: string, projectId: string, mimeType: string, options?: any) => {
  try {
    if (!assetManager) {
      throw new Error('AssetManager not initialized')
    }
    const asset = await assetManager.copyToWorkspace(sourcePath, projectId, mimeType, options)
    return { success: true, asset }
  } catch (error) {
    console.error('Error copying asset:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Find orphaned assets
ipcMain.handle('asset-find-orphaned', async (_event, projectId: string) => {
  try {
    if (!assetManager) {
      throw new Error('AssetManager not initialized')
    }
    const orphanedAssets = await assetManager.findOrphanedAssets(projectId)
    return { success: true, assets: orphanedAssets }
  } catch (error) {
    console.error('Error finding orphaned assets:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Delete assets
ipcMain.handle('asset-delete', async (_event, assetPaths: string[]) => {
  try {
    if (!assetManager) {
      throw new Error('AssetManager not initialized')
    }
    await assetManager.deleteAssets(assetPaths)
    return { success: true }
  } catch (error) {
    console.error('Error deleting assets:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Archive assets
ipcMain.handle('asset-archive', async (_event, projectId: string, assetPaths: string[]) => {
  try {
    if (!assetManager) {
      throw new Error('AssetManager not initialized')
    }
    await assetManager.archiveAssets(projectId, assetPaths)
    return { success: true }
  } catch (error) {
    console.error('Error archiving assets:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Get project assets size
ipcMain.handle('asset-get-project-size', async (_event, projectId: string) => {
  try {
    // Lazy initialization: crear AssetManager si no está inicializado
    if (!assetManager) {
      // Asegurar que FileSystemService existe para obtener workspace path
      if (!fileSystemService) {
        fileSystemService = new FileSystemService()
      }
      const workspacePath = fileSystemService.getWorkspacePath()
      assetManager = new AssetManager(workspacePath)
    }

    const size = await assetManager.getProjectAssetsSize(projectId)
    return { success: true, size }
  } catch (error) {
    console.error('Error getting assets size:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Select file dialog (for asset upload)
ipcMain.handle('dialog-select-file', async (_event, options?: any) => {
  const result = await dialog.showOpenDialog({
    properties: ['openFile'],
    filters: options?.filters || [
      { name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'gif', 'svg', 'webp'] },
      { name: 'Videos', extensions: ['mp4', 'webm', 'ogg', 'mov'] },
      { name: 'All Files', extensions: ['*'] }
    ],
    ...options
  })

  if (result.canceled || result.filePaths.length === 0) {
    return null
  }

  return result.filePaths[0]
})

// HU-066: Git Integration

// Check if directory is a git repository
ipcMain.handle('git-is-repo', async (_event, dirPath: string) => {
  try {
    const isRepo = await gitService.isGitRepo(dirPath)
    return { success: true, isRepo }
  } catch (error) {
    console.error('Error checking git repo:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Initialize git repository
ipcMain.handle('git-initialize', async (_event, projectPath: string, userName?: string, userEmail?: string) => {
  try {
    const result = await gitService.initialize(projectPath, userName, userEmail)
    return result
  } catch (error) {
    console.error('Error initializing git:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Get git configuration
ipcMain.handle('git-get-config', async (_event, projectPath: string) => {
  try {
    const config = await gitService.getConfig(projectPath)
    return { success: true, config }
  } catch (error) {
    console.error('Error getting git config:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Get git status
ipcMain.handle('git-get-status', async (_event, projectPath: string) => {
  try {
    const status = await gitService.getStatus(projectPath)
    return { success: true, status }
  } catch (error) {
    console.error('Error getting git status:', error)
    return { success: false, error: (error as Error).message }
  }
})

// HU-073: Get file statuses for visual indicators
ipcMain.handle('git-get-file-statuses', async (_event, projectPath: string) => {
  try {
    const fileStatuses = await gitService.getFileStatuses(projectPath)
    return { success: true, data: fileStatuses }
  } catch (error) {
    console.error('Error getting file statuses:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Get git commits
ipcMain.handle('git-get-commits', async (_event, projectPath: string, limit?: number) => {
  try {
    const commits = await gitService.getCommits(projectPath, limit)
    return { success: true, commits }
  } catch (error) {
    console.error('Error getting git commits:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Create git commit
ipcMain.handle('git-commit', async (_event, projectPath: string, message: string) => {
  try {
    const result = await gitService.commit(projectPath, message)
    return result
  } catch (error) {
    console.error('Error creating commit:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Add remote repository
ipcMain.handle('git-add-remote', async (_event, projectPath: string, remoteName: string, remoteUrl: string) => {
  try {
    const result = await gitService.addRemote(projectPath, remoteName, remoteUrl)
    return result
  } catch (error) {
    console.error('Error adding remote:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Get global git configuration
ipcMain.handle('git-get-global-config', async () => {
  try {
    const config = await gitService.getGlobalConfig()
    return { success: true, config }
  } catch (error) {
    console.error('Error getting global git config:', error)
    return { success: false, error: (error as Error).message }
  }
})

// HU-068: Enhanced commit history handlers

// Get commit details
ipcMain.handle('git-get-commit-details', async (_event, projectPath: string, hash: string) => {
  try {
    const details = await gitService.getCommitDetails(projectPath, hash)
    return { success: true, details }
  } catch (error) {
    console.error('Error getting commit details:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Search commits
ipcMain.handle('git-search-commits', async (_event, projectPath: string, query: string, options?: any) => {
  try {
    const commits = await gitService.searchCommits(projectPath, query, options)
    return { success: true, commits }
  } catch (error) {
    console.error('Error searching commits:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Get commit diff
ipcMain.handle('git-get-commit-diff', async (_event, projectPath: string, hash: string) => {
  try {
    const diff = await gitService.getCommitDiff(projectPath, hash)
    return { success: true, diff }
  } catch (error) {
    console.error('Error getting commit diff:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Checkout commit
ipcMain.handle('git-checkout-commit', async (_event, projectPath: string, hash: string) => {
  try {
    const result = await gitService.checkoutCommit(projectPath, hash)
    return result
  } catch (error) {
    console.error('Error checking out commit:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Revert commit
ipcMain.handle('git-revert-commit', async (_event, projectPath: string, hash: string) => {
  try {
    const result = await gitService.revertCommit(projectPath, hash)
    return result
  } catch (error) {
    console.error('Error reverting commit:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Cherry-pick commit
ipcMain.handle('git-cherry-pick', async (_event, projectPath: string, hash: string) => {
  try {
    const result = await gitService.cherryPickCommit(projectPath, hash)
    return result
  } catch (error) {
    console.error('Error cherry-picking commit:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Get commit statistics
ipcMain.handle('git-get-commit-stats', async (_event, projectPath: string) => {
  try {
    const stats = await gitService.getCommitStats(projectPath)
    return { success: true, stats }
  } catch (error) {
    console.error('Error getting commit stats:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Create branch from commit
ipcMain.handle('git-create-branch-from-commit', async (_event, projectPath: string, branchName: string, hash: string) => {
  try {
    const result = await gitService.createBranchFromCommit(projectPath, branchName, hash)
    return result
  } catch (error) {
    console.error('Error creating branch from commit:', error)
    return { success: false, error: (error as Error).message }
  }
})

// ============================================================================
// HU-069: Branch Management IPC Handlers
// ============================================================================

// Validate branch name
ipcMain.handle('git-validate-branch-name', async (_event, name: string) => {
  try {
    const result = gitService.validateBranchName(name)
    return { success: true, data: result }
  } catch (error) {
    console.error('Error validating branch name:', error)
    return { success: false, error: (error as Error).message }
  }
})

// List branches
ipcMain.handle('git-list-branches', async (_event, projectPath: string, includeRemote: boolean = true) => {
  try {
    const result = await gitService.listBranches(projectPath, includeRemote)
    return result
  } catch (error) {
    console.error('Error listing branches:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Create branch
ipcMain.handle('git-create-branch', async (_event, projectPath: string, options: any) => {
  try {
    const result = await gitService.createBranch(projectPath, options)
    return result
  } catch (error) {
    console.error('Error creating branch:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Switch branch
ipcMain.handle('git-switch-branch', async (_event, projectPath: string, options: any) => {
  try {
    const result = await gitService.switchBranch(projectPath, options)
    return result
  } catch (error) {
    console.error('Error switching branch:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Delete branch
ipcMain.handle('git-delete-branch', async (_event, projectPath: string, options: any) => {
  try {
    const result = await gitService.deleteBranch(projectPath, options)
    return result
  } catch (error) {
    console.error('Error deleting branch:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Merge branch
ipcMain.handle('git-merge-branch', async (_event, projectPath: string, options: any) => {
  try {
    const result = await gitService.mergeBranch(projectPath, options)
    return result
  } catch (error) {
    console.error('Error merging branch:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Check uncommitted changes
ipcMain.handle('git-has-uncommitted-changes', async (_event, projectPath: string) => {
  try {
    const result = await gitService.hasUncommittedChanges(projectPath)
    return result
  } catch (error) {
    console.error('Error checking uncommitted changes:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Stash changes
ipcMain.handle('git-stash-changes', async (_event, projectPath: string, message?: string) => {
  try {
    const result = await gitService.stashChanges(projectPath, message)
    return result
  } catch (error) {
    console.error('Error stashing changes:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Apply stash
ipcMain.handle('git-apply-stash', async (_event, projectPath: string) => {
  try {
    const result = await gitService.applyStash(projectPath)
    return result
  } catch (error) {
    console.error('Error applying stash:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Compare branches
ipcMain.handle('git-compare-branches', async (_event, projectPath: string, branch1: string, branch2: string) => {
  try {
    const result = await gitService.compareBranches(projectPath, branch1, branch2)
    return result
  } catch (error) {
    console.error('Error comparing branches:', error)
    return { success: false, error: (error as Error).message }
  }
})

// ========================================
// HU-070: Merge Conflict Resolution
// ========================================

// Check if merge is in progress
ipcMain.handle('git-is-merge-in-progress', async (_event, projectPath: string) => {
  try {
    const result = await gitService.isMergeInProgress(projectPath)
    return { success: true, data: result }
  } catch (error) {
    console.error('Error checking merge status:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Get merge status with conflict details
ipcMain.handle('git-get-merge-status', async (_event, projectPath: string) => {
  try {
    const result = await gitService.getMergeStatus(projectPath)
    return result
  } catch (error) {
    console.error('Error getting merge status:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Resolve a conflict
ipcMain.handle('git-resolve-conflict', async (_event, projectPath: string, options: any) => {
  try {
    const result = await gitService.resolveConflict(projectPath, options)
    return result
  } catch (error) {
    console.error('Error resolving conflict:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Mark conflict as resolved
ipcMain.handle('git-mark-conflict-resolved', async (_event, projectPath: string, filePath: string) => {
  try {
    const result = await gitService.markConflictResolved(projectPath, filePath)
    return result
  } catch (error) {
    console.error('Error marking conflict as resolved:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Complete merge
ipcMain.handle('git-complete-merge', async (_event, projectPath: string, message?: string) => {
  try {
    const result = await gitService.completeMerge(projectPath, message)
    return result
  } catch (error) {
    console.error('Error completing merge:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Abort merge
ipcMain.handle('git-abort-merge', async (_event, projectPath: string) => {
  try {
    const result = await gitService.abortMerge(projectPath)
    return result
  } catch (error) {
    console.error('Error aborting merge:', error)
    return { success: false, error: (error as Error).message }
  }
})

// ========================================
// HU-071: Remote Repository Synchronization
// ========================================

// Get remotes
ipcMain.handle('git-get-remotes', async (_event, projectPath: string) => {
  try {
    const result = await gitService.getRemotes(projectPath)
    return result
  } catch (error) {
    console.error('Error getting remotes:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Add remote
ipcMain.handle('git-add-remote-full', async (_event, projectPath: string, name: string, url: string, auth?: any) => {
  try {
    const result = await gitService.addRemote(projectPath, name, url, auth)
    return result
  } catch (error) {
    console.error('Error adding remote:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Remove remote
ipcMain.handle('git-remove-remote', async (_event, projectPath: string, name: string) => {
  try {
    const result = await gitService.removeRemote(projectPath, name)
    return result
  } catch (error) {
    console.error('Error removing remote:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Fetch from remote
ipcMain.handle('git-fetch', async (_event, projectPath: string, remote: string = 'origin') => {
  try {
    const result = await gitService.fetch(projectPath, remote)
    return result
  } catch (error) {
    console.error('Error fetching from remote:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Get sync status
ipcMain.handle('git-get-sync-status', async (_event, projectPath: string, remote: string = 'origin') => {
  try {
    const result = await gitService.getSyncStatus(projectPath, remote)
    return result
  } catch (error) {
    console.error('Error getting sync status:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Push to remote
ipcMain.handle('git-push', async (_event, projectPath: string, options: any = {}) => {
  try {
    const result = await gitService.push(projectPath, options)
    return result
  } catch (error) {
    console.error('Error pushing to remote:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Pull from remote
ipcMain.handle('git-pull', async (_event, projectPath: string, options: any = {}) => {
  try {
    const result = await gitService.pull(projectPath, options)
    return result
  } catch (error) {
    console.error('Error pulling from remote:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Sync with remote
ipcMain.handle('git-sync', async (_event, projectPath: string, options: any = {}) => {
  try {
    const result = await gitService.sync(projectPath, options)
    return result
  } catch (error) {
    console.error('Error syncing with remote:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Get stashes
ipcMain.handle('git-get-stashes', async (_event, projectPath: string) => {
  try {
    const result = await gitService.getStashes(projectPath)
    return result
  } catch (error) {
    console.error('Error getting stashes:', error)
    return { success: false, error: (error as Error).message }
  }
})

// HU-072: Git Project Configuration handlers
// Set user identity
ipcMain.handle('git-set-user-identity', async (_event, projectPath: string, name: string, email: string, useGlobal?: boolean) => {
  try {
    const result = await gitService.setUserIdentity(projectPath, name, email, useGlobal)
    return result
  } catch (error) {
    console.error('Error setting user identity:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Get user identity
ipcMain.handle('git-get-user-identity', async (_event, projectPath: string) => {
  try {
    const result = await gitService.getUserIdentity(projectPath)
    return result
  } catch (error) {
    console.error('Error getting user identity:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Write .gitignore
ipcMain.handle('git-write-gitignore', async (_event, projectPath: string, patterns: string[]) => {
  try {
    const result = await gitService.writeGitignore(projectPath, patterns)
    return result
  } catch (error) {
    console.error('Error writing .gitignore:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Read .gitignore
ipcMain.handle('git-read-gitignore', async (_event, projectPath: string) => {
  try {
    const result = await gitService.readGitignore(projectPath)
    return result
  } catch (error) {
    console.error('Error reading .gitignore:', error)
    return { success: false, error: (error as Error).message }
  }
})

// ========================================
// HU-091: Discard Changes
// ========================================

// Discard changes
ipcMain.handle('git-discard-changes', async (_event, projectPath: string, files?: string[]) => {
  try {
    const result = await gitService.discardChanges(projectPath, files)
    return result
  } catch (error) {
    console.error('Error discarding changes:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Get changed files
ipcMain.handle('git-get-changed-files', async (_event, projectPath: string) => {
  try {
    const result = await gitService.getChangedFiles(projectPath)
    return result
  } catch (error) {
    console.error('Error getting changed files:', error)
    return { success: false, error: (error as Error).message }
  }
})

// ========================================
// HU-094: Branch Comparison (Enhanced)
// ========================================

// Compare branches with detailed diff
ipcMain.handle('git-compare-branches-detailed', async (_event, projectPath: string, base: string, compare: string) => {
  try {
    const result = await gitService.compareBranchesDetailed(projectPath, base, compare)
    return result
  } catch (error) {
    console.error('Error comparing branches:', error)
    return { success: false, error: (error as Error).message }
  }
})

// ========================================
// HU-095: Stash Management
// ========================================

// Apply stash by index
ipcMain.handle('git-apply-stash-by-index', async (_event, projectPath: string, index: number, pop: boolean = false) => {
  try {
    const result = await gitService.applyStashByIndex(projectPath, index, pop)
    return result
  } catch (error) {
    console.error('Error applying stash:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Drop stash
ipcMain.handle('git-drop-stash', async (_event, projectPath: string, index: number) => {
  try {
    const result = await gitService.dropStash(projectPath, index)
    return result
  } catch (error) {
    console.error('Error dropping stash:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Create stash
ipcMain.handle('git-create-stash', async (_event, projectPath: string, message: string) => {
  try {
    const result = await gitService.createStash(projectPath, message)
    return result
  } catch (error) {
    console.error('Error creating stash:', error)
    return { success: false, error: (error as Error).message }
  }
})

// ============================================================================
// HU-081, HU-082, HU-083, HU-084: Backup System IPC Handlers
// ============================================================================

// Create backup
ipcMain.handle('backup:create', async (_event, options?: any) => {
  try {
    if (!backupService) {
      throw new Error('BackupService not initialized')
    }
    const backupPath = await backupService.createBackup(options)
    return { success: true, backupPath }
  } catch (error) {
    console.error('Error creating backup:', error)
    return { success: false, error: (error as Error).message }
  }
})

// List backups
ipcMain.handle('backup:list', async () => {
  try {
    if (!backupService) {
      throw new Error('BackupService not initialized')
    }
    const backups = await backupService.listBackups()
    return { success: true, backups }
  } catch (error) {
    console.error('Error listing backups:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Restore backup
ipcMain.handle('backup:restore', async (_event, backupName: string, options?: any) => {
  try {
    if (!backupService) {
      throw new Error('BackupService not initialized')
    }
    await backupService.restoreBackup(backupName, options)
    return { success: true }
  } catch (error) {
    console.error('Error restoring backup:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Schedule automatic backups
ipcMain.handle('backup:schedule', async (_event, frequency: 'daily' | 'weekly' | 'monthly') => {
  try {
    if (!backupService) {
      throw new Error('BackupService not initialized')
    }
    await backupService.scheduleBackups(frequency)
    return { success: true }
  } catch (error) {
    console.error('Error scheduling backups:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Stop automatic backups
ipcMain.handle('backup:stop-schedule', async () => {
  try {
    if (!backupService) {
      throw new Error('BackupService not initialized')
    }
    backupService.stopScheduledBackups()
    return { success: true }
  } catch (error) {
    console.error('Error stopping scheduled backups:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Export workspace
ipcMain.handle('backup:export-workspace', async (_event, destination?: string) => {
  try {
    if (!backupService) {
      throw new Error('BackupService not initialized')
    }

    // Show save dialog if no destination provided
    let exportPath = destination
    if (!exportPath) {
      const result = await dialog.showSaveDialog({
        title: 'Export Workspace',
        defaultPath: `workspace-${new Date().toISOString().split('T')[0]}.zip`,
        filters: [{ name: 'ZIP Files', extensions: ['zip'] }],
      })

      if (result.canceled || !result.filePath) {
        return { success: false, error: 'Export cancelled' }
      }

      exportPath = result.filePath
    }

    const zipPath = await backupService.exportWorkspace(exportPath)
    return { success: true, zipPath }
  } catch (error) {
    console.error('Error exporting workspace:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Import workspace
ipcMain.handle('backup:import-workspace', async (_event, sourcePath?: string) => {
  try {
    if (!backupService) {
      throw new Error('BackupService not initialized')
    }

    // Show open dialog if no source provided
    let importPath = sourcePath
    if (!importPath) {
      const result = await dialog.showOpenDialog({
        title: 'Import Workspace',
        filters: [{ name: 'ZIP Files', extensions: ['zip'] }],
        properties: ['openFile'],
      })

      if (result.canceled || result.filePaths.length === 0) {
        return { success: false, error: 'Import cancelled' }
      }

      importPath = result.filePaths[0]
    }

    await backupService.importWorkspace(importPath)
    return { success: true }
  } catch (error) {
    console.error('Error importing workspace:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Save emergency backup
ipcMain.handle('backup:emergency-save', async (_event, note: any) => {
  try {
    if (!backupService) {
      throw new Error('BackupService not initialized')
    }
    const path = await backupService.saveEmergencyBackup(note)
    return { success: true, path }
  } catch (error) {
    console.error('Error saving emergency backup:', error)
    return { success: false, error: (error as Error).message }
  }
})

// List emergency saves
ipcMain.handle('backup:list-emergency-saves', async () => {
  try {
    if (!backupService) {
      throw new Error('BackupService not initialized')
    }
    const saves = await backupService.listEmergencySaves()
    return { success: true, saves }
  } catch (error) {
    console.error('Error listing emergency saves:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Delete emergency save
ipcMain.handle('backup:delete-emergency-save', async (_event, filePath: string) => {
  try {
    if (!backupService) {
      throw new Error('BackupService not initialized')
    }
    await backupService.deleteEmergencySave(filePath)
    return { success: true }
  } catch (error) {
    console.error('Error deleting emergency save:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Clear all emergency saves
ipcMain.handle('backup:clear-emergency-saves', async () => {
  try {
    if (!backupService) {
      throw new Error('BackupService not initialized')
    }
    await backupService.clearEmergencySaves()
    return { success: true }
  } catch (error) {
    console.error('Error clearing emergency saves:', error)
    return { success: false, error: (error as Error).message }
  }
})

// ============================================================================
// Analytics IPC Handlers (HU-102, HU-103, HU-104)
// ============================================================================

// Load analytics data
ipcMain.handle('analytics:load', async () => {
  try {
    const data = await AnalyticsService.loadAnalytics()
    return { success: true, data }
  } catch (error) {
    console.error('Error loading analytics:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Save analytics data
ipcMain.handle('analytics:save', async (_event, data) => {
  try {
    await AnalyticsService.saveAnalytics(data)
    return { success: true }
  } catch (error) {
    console.error('Error saving analytics:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Load analytics settings
ipcMain.handle('analytics:load-settings', async () => {
  try {
    const settings = await AnalyticsService.loadSettings()
    return { success: true, settings }
  } catch (error) {
    console.error('Error loading analytics settings:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Save analytics settings
ipcMain.handle('analytics:save-settings', async (_event, settings) => {
  try {
    await AnalyticsService.saveSettings(settings)
    return { success: true }
  } catch (error) {
    console.error('Error saving analytics settings:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Track page edit
ipcMain.handle('analytics:track-page-edit', async (_event, projectId, noteId, wordsAdded, wordsDeleted) => {
  try {
    await AnalyticsService.trackPageEdit(projectId, noteId, wordsAdded, wordsDeleted)
    return { success: true }
  } catch (error) {
    console.error('Error tracking page edit:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Track page created
ipcMain.handle('analytics:track-page-created', async (_event, projectId, noteId) => {
  try {
    await AnalyticsService.trackPageCreated(projectId, noteId)
    return { success: true }
  } catch (error) {
    console.error('Error tracking page created:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Track search
ipcMain.handle('analytics:track-search', async (_event, query, resultsCount, projectId, noteId) => {
  try {
    await AnalyticsService.trackSearch(query, resultsCount, projectId, noteId)
    return { success: true }
  } catch (error) {
    console.error('Error tracking search:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Track feature usage
ipcMain.handle('analytics:track-feature', async (_event, feature) => {
  try {
    await AnalyticsService.trackFeatureUsage(feature)
    return { success: true }
  } catch (error) {
    console.error('Error tracking feature:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Track block usage
ipcMain.handle('analytics:track-block', async (_event, blockType) => {
  try {
    await AnalyticsService.trackBlockUsage(blockType)
    return { success: true }
  } catch (error) {
    console.error('Error tracking block:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Track tag usage
ipcMain.handle('analytics:track-tag', async (_event, tag) => {
  try {
    await AnalyticsService.trackTag(tag)
    return { success: true }
  } catch (error) {
    console.error('Error tracking tag:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Update page stats
ipcMain.handle('analytics:update-page-stats', async (_event, projectId, noteId, wordCount, characterCount) => {
  try {
    await AnalyticsService.updatePageStats(projectId, noteId, wordCount, characterCount)
    return { success: true }
  } catch (error) {
    console.error('Error updating page stats:', error)
    return { success: false, error: (error as Error).message }
  }
})

// Export analytics to CSV
ipcMain.handle('analytics:export-csv', async () => {
  try {
    const csv = await AnalyticsService.exportToCSV()
    return { success: true, csv }
  } catch (error) {
    console.error('Error exporting analytics:', error)
    return { success: false, error: (error as Error).message }
  }
})

// ============================================================================
// Emergency Auto-Save on Crashes (HU-084)
// ============================================================================

// Handle uncaught exceptions
process.on('uncaughtException', async (error) => {
  console.error('[CRITICAL] Uncaught exception:', error)

  // Try to save current note if possible
  try {
    if (mainWindow && backupService) {
      // Send message to renderer to get current note
      mainWindow.webContents.send('app-crash-imminent')

      // Wait a bit for emergency save to complete
      await new Promise(resolve => setTimeout(resolve, 1000))
    }
  } catch (saveError) {
    console.error('Failed to save emergency backup during crash:', saveError)
  }

  // Log the error
  if (fileSystemService) {
    try {
      await fileSystemService.logError(error, 'uncaughtException')
    } catch (logError) {
      console.error('Failed to log error:', logError)
    }
  }
})

// Handle unhandled promise rejections
process.on('unhandledRejection', async (reason, promise) => {
  console.error('[CRITICAL] Unhandled promise rejection:', reason)

  const error = new Error(`Unhandled promise rejection: ${reason}`)

  if (fileSystemService) {
    try {
      await fileSystemService.logError(error, 'unhandledRejection')
    } catch (logError) {
      console.error('Failed to log error:', logError)
    }
  }
})

// Check for emergency saves on startup
app.on('ready', async () => {
  // Wait a bit for window to be ready
  setTimeout(async () => {
    if (mainWindow && backupService) {
      try {
        const emergencySaves = await backupService.listEmergencySaves()
        if (emergencySaves.length > 0) {
          // Notify renderer about emergency saves
          mainWindow.webContents.send('emergency-saves-found', emergencySaves)
        }
      } catch (error) {
        console.error('Error checking for emergency saves:', error)
      }
    }
  }, 2000)
})

// Evitar que la aplicación se ejecute múltiples veces
const gotTheLock = app.requestSingleInstanceLock()

if (!gotTheLock) {
  app.quit()
} else {
  app.on('second-instance', () => {
    // Alguien intentó ejecutar una segunda instancia, enfocamos nuestra ventana
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore()
      mainWindow.focus()
    }
  })
}
