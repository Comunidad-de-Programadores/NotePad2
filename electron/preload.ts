import { contextBridge, ipcRenderer } from 'electron'

// Exponer APIs seguras al renderer process
contextBridge.exposeInMainWorld('electronAPI', {
  // Test API - Simple echo to verify IPC works
  test: {
    echo: async (message: string) => {
      console.log('[Preload] Test echo sending:', message);
      const result = await ipcRenderer.invoke('test-echo', message);
      console.log('[Preload] Test echo received:', result);
      return result;
    },
  },

  // Store API
  store: {
    get: (key: string) => ipcRenderer.invoke('store-get', key),
    set: (key: string, value: unknown) => ipcRenderer.invoke('store-set', key, value),
    delete: (key: string) => ipcRenderer.invoke('store-delete', key),
    clear: () => ipcRenderer.invoke('store-clear'),
  },

  // FileSystem API
  fileSystem: {
    ping: async () => {
      console.log('[Preload] Invoking fs-ping');
      try {
        const result = await ipcRenderer.invoke('fs-ping');
        console.log('[Preload] fs-ping result:', result);
        return result;
      } catch (error) {
        console.error('[Preload] fs-ping error:', error);
        throw error;
      }
    },
    initializeWorkspace: (customPath?: string) => ipcRenderer.invoke('fs-initialize-workspace', customPath),
    getWorkspacePath: async () => {
      console.log('[Preload] Invoking fs-get-workspace-path');
      try {
        const result = await ipcRenderer.invoke('fs-get-workspace-path');
        console.log('[Preload] fs-get-workspace-path result:', result);
        return result;
      } catch (error) {
        console.error('[Preload] fs-get-workspace-path error:', error);
        throw error;
      }
    },
    workspaceExists: (workspacePath?: string) => ipcRenderer.invoke('fs-workspace-exists', workspacePath),
    selectWorkspaceFolder: () => ipcRenderer.invoke('fs-select-workspace-folder'),

    saveNote: (note: any) => ipcRenderer.invoke('fs-save-note', note),
    loadNote: (projectId: string, noteId: string) => ipcRenderer.invoke('fs-load-note', projectId, noteId),
    deleteNote: (projectId: string, noteId: string) => ipcRenderer.invoke('fs-delete-note', projectId, noteId),
    listNotes: (projectId: string) => ipcRenderer.invoke('fs-list-notes', projectId),

    saveProject: (project: any) => ipcRenderer.invoke('fs-save-project', project),
    loadProject: (projectId: string) => ipcRenderer.invoke('fs-load-project', projectId),
    listProjects: () => ipcRenderer.invoke('fs-list-projects'),
    deleteProject: (projectId: string) => ipcRenderer.invoke('fs-delete-project', projectId),
    createExampleProject: () => ipcRenderer.invoke('fs-create-example-project'),

    watchFile: (filePath: string) => ipcRenderer.invoke('fs-watch-file', filePath),
    unwatchFile: (filePath: string) => ipcRenderer.invoke('fs-unwatch-file', filePath),

    loadConfig: () => ipcRenderer.invoke('fs-load-config'),
    saveConfig: (config: any) => ipcRenderer.invoke('fs-save-config', config),

    validateWorkspacePath: (pathToCheck: string) => ipcRenderer.invoke('fs-validate-workspace-path', pathToCheck),
    openInExplorer: () => ipcRenderer.invoke('fs-open-in-explorer'),
    saveEmergencyBackup: (note: any) => ipcRenderer.invoke('fs-save-emergency-backup', note),
    saveConflictBackup: (projectId: string, noteId: string, content: string) =>
      ipcRenderer.invoke('fs-save-conflict-backup', projectId, noteId, content),
    logError: (error: Error, context?: string) => ipcRenderer.invoke('fs-log-error', error, context),

    // HU-078: App Config Persistence
    saveAppConfig: (config: any) => ipcRenderer.invoke('fs-save-app-config', config),
    loadAppConfig: () => ipcRenderer.invoke('fs-load-app-config'),

    // HU-079: Templates Persistence
    saveTemplates: (templates: any[]) => ipcRenderer.invoke('fs-save-templates', templates),
    loadTemplates: () => ipcRenderer.invoke('fs-load-templates'),

    // HU-080: Version History Persistence
    saveVersion: (projectId: string, noteId: string, version: any) =>
      ipcRenderer.invoke('fs-save-version', projectId, noteId, version),
    loadVersions: (projectId: string, noteId: string) =>
      ipcRenderer.invoke('fs-load-versions', projectId, noteId),
    deleteOldVersions: (projectId: string, noteId: string, keepLast?: number) =>
      ipcRenderer.invoke('fs-delete-old-versions', projectId, noteId, keepLast),
    deleteAllVersions: (projectId: string, noteId: string) =>
      ipcRenderer.invoke('fs-delete-all-versions', projectId, noteId),

    // HU-064: File Explorer Integration
    getProjectPath: (projectId: string) => ipcRenderer.invoke('fs-get-project-path', projectId),
    getNotePath: (projectId: string, noteId: string) => ipcRenderer.invoke('fs-get-note-path', projectId, noteId),

    // Listen for file change events from main process
    onFileChanged: (callback: (data: { event: string; path: string }) => void) => {
      ipcRenderer.on('fs-file-changed', (_event, data) => callback(data))
    },

    // Remove file change listener
    removeFileChangedListener: () => {
      ipcRenderer.removeAllListeners('fs-file-changed')
    },
  },

  // HU-064: Shell API for File Explorer Integration
  shell: {
    showItemInFolder: (filePath: string) => ipcRenderer.invoke('shell-show-item-in-folder', filePath),
    openPath: (folderPath: string) => ipcRenderer.invoke('shell-open-path', folderPath),
    openTerminal: (dirPath: string) => ipcRenderer.invoke('shell-open-terminal', dirPath),
  },

  // HU-064: Clipboard API
  clipboard: {
    writeText: (text: string) => ipcRenderer.invoke('clipboard-write-text', text),
  },

  // HU-065: Asset Management API
  assets: {
    copyToWorkspace: (sourcePath: string, projectId: string, mimeType: string, options?: any) =>
      ipcRenderer.invoke('asset-copy-to-workspace', sourcePath, projectId, mimeType, options),
    findOrphaned: (projectId: string) => ipcRenderer.invoke('asset-find-orphaned', projectId),
    delete: (assetPaths: string[]) => ipcRenderer.invoke('asset-delete', assetPaths),
    archive: (projectId: string, assetPaths: string[]) => ipcRenderer.invoke('asset-archive', projectId, assetPaths),
    getProjectSize: (projectId: string) => ipcRenderer.invoke('asset-get-project-size', projectId),
  },

  // Dialog API
  dialog: {
    selectFile: (options?: any) => ipcRenderer.invoke('dialog-select-file', options),
  },

  // HU-066: Git Integration API
  // HU-068: Enhanced commit history API
  git: {
    isRepo: (dirPath: string) => ipcRenderer.invoke('git-is-repo', dirPath),
    initialize: (projectPath: string, userName?: string, userEmail?: string) =>
      ipcRenderer.invoke('git-initialize', projectPath, userName, userEmail),
    getConfig: (projectPath: string) => ipcRenderer.invoke('git-get-config', projectPath),
    getStatus: (projectPath: string) => ipcRenderer.invoke('git-get-status', projectPath),
    getFileStatuses: (projectPath: string) => ipcRenderer.invoke('git-get-file-statuses', projectPath), // HU-073
    getCommits: (projectPath: string, limit?: number) => ipcRenderer.invoke('git-get-commits', projectPath, limit),
    commit: (projectPath: string, message: string) => ipcRenderer.invoke('git-commit', projectPath, message),
    addRemote: (projectPath: string, remoteName: string, remoteUrl: string) =>
      ipcRenderer.invoke('git-add-remote', projectPath, remoteName, remoteUrl),
    getGlobalConfig: () => ipcRenderer.invoke('git-get-global-config'),

    // HU-068: New methods
    getCommitDetails: (projectPath: string, hash: string) =>
      ipcRenderer.invoke('git-get-commit-details', projectPath, hash),
    searchCommits: (projectPath: string, query: string, options?: any) =>
      ipcRenderer.invoke('git-search-commits', projectPath, query, options),
    getCommitDiff: (projectPath: string, hash: string) =>
      ipcRenderer.invoke('git-get-commit-diff', projectPath, hash),
    checkoutCommit: (projectPath: string, hash: string) =>
      ipcRenderer.invoke('git-checkout-commit', projectPath, hash),
    revertCommit: (projectPath: string, hash: string) =>
      ipcRenderer.invoke('git-revert-commit', projectPath, hash),
    cherryPick: (projectPath: string, hash: string) =>
      ipcRenderer.invoke('git-cherry-pick', projectPath, hash),
    getCommitStats: (projectPath: string) =>
      ipcRenderer.invoke('git-get-commit-stats', projectPath),
    createBranchFromCommit: (projectPath: string, branchName: string, hash: string) =>
      ipcRenderer.invoke('git-create-branch-from-commit', projectPath, branchName, hash),

    // HU-069: Branch management methods
    validateBranchName: (name: string) =>
      ipcRenderer.invoke('git-validate-branch-name', name),
    listBranches: (projectPath: string, includeRemote?: boolean) =>
      ipcRenderer.invoke('git-list-branches', projectPath, includeRemote),
    createBranch: (projectPath: string, options: any) =>
      ipcRenderer.invoke('git-create-branch', projectPath, options),
    switchBranch: (projectPath: string, options: any) =>
      ipcRenderer.invoke('git-switch-branch', projectPath, options),
    deleteBranch: (projectPath: string, options: any) =>
      ipcRenderer.invoke('git-delete-branch', projectPath, options),
    mergeBranch: (projectPath: string, options: any) =>
      ipcRenderer.invoke('git-merge-branch', projectPath, options),
    hasUncommittedChanges: (projectPath: string) =>
      ipcRenderer.invoke('git-has-uncommitted-changes', projectPath),
    stashChanges: (projectPath: string, message?: string) =>
      ipcRenderer.invoke('git-stash-changes', projectPath, message),
    applyStash: (projectPath: string) =>
      ipcRenderer.invoke('git-apply-stash', projectPath),
    compareBranches: (projectPath: string, branch1: string, branch2: string) =>
      ipcRenderer.invoke('git-compare-branches', projectPath, branch1, branch2),

    // HU-070: Merge Conflict Resolution methods
    isMergeInProgress: (projectPath: string) =>
      ipcRenderer.invoke('git-is-merge-in-progress', projectPath),
    getMergeStatus: (projectPath: string) =>
      ipcRenderer.invoke('git-get-merge-status', projectPath),
    resolveConflict: (projectPath: string, options: any) =>
      ipcRenderer.invoke('git-resolve-conflict', projectPath, options),
    markConflictResolved: (projectPath: string, filePath: string) =>
      ipcRenderer.invoke('git-mark-conflict-resolved', projectPath, filePath),
    completeMerge: (projectPath: string, message?: string) =>
      ipcRenderer.invoke('git-complete-merge', projectPath, message),
    abortMerge: (projectPath: string) =>
      ipcRenderer.invoke('git-abort-merge', projectPath),

    // HU-071: Remote Repository Synchronization methods
    getRemotes: (projectPath: string) =>
      ipcRenderer.invoke('git-get-remotes', projectPath),
    addRemoteFull: (projectPath: string, name: string, url: string, auth?: any) =>
      ipcRenderer.invoke('git-add-remote-full', projectPath, name, url, auth),
    removeRemote: (projectPath: string, name: string) =>
      ipcRenderer.invoke('git-remove-remote', projectPath, name),
    fetch: (projectPath: string, remote?: string) =>
      ipcRenderer.invoke('git-fetch', projectPath, remote),
    getSyncStatus: (projectPath: string, remote?: string) =>
      ipcRenderer.invoke('git-get-sync-status', projectPath, remote),
    push: (projectPath: string, options?: any) =>
      ipcRenderer.invoke('git-push', projectPath, options),
    pull: (projectPath: string, options?: any) =>
      ipcRenderer.invoke('git-pull', projectPath, options),
    sync: (projectPath: string, options?: any) =>
      ipcRenderer.invoke('git-sync', projectPath, options),
    getStashes: (projectPath: string) =>
      ipcRenderer.invoke('git-get-stashes', projectPath),

    // HU-072: Git Project Configuration methods
    setUserIdentity: (projectPath: string, name: string, email: string, useGlobal?: boolean) =>
      ipcRenderer.invoke('git-set-user-identity', projectPath, name, email, useGlobal),
    getUserIdentity: (projectPath: string) =>
      ipcRenderer.invoke('git-get-user-identity', projectPath),
    writeGitignore: (projectPath: string, patterns: string[]) =>
      ipcRenderer.invoke('git-write-gitignore', projectPath, patterns),
    readGitignore: (projectPath: string) =>
      ipcRenderer.invoke('git-read-gitignore', projectPath),

    // HU-091: Discard Changes
    discardChanges: (projectPath: string, files?: string[]) =>
      ipcRenderer.invoke('git-discard-changes', projectPath, files),
    getChangedFiles: (projectPath: string) =>
      ipcRenderer.invoke('git-get-changed-files', projectPath),

    // HU-094: Branch Comparison (Enhanced)
    compareBranchesDetailed: (projectPath: string, base: string, compare: string) =>
      ipcRenderer.invoke('git-compare-branches-detailed', projectPath, base, compare),

    // HU-095: Stash Management
    applyStashByIndex: (projectPath: string, index: number, pop?: boolean) =>
      ipcRenderer.invoke('git-apply-stash-by-index', projectPath, index, pop),
    dropStash: (projectPath: string, index: number) =>
      ipcRenderer.invoke('git-drop-stash', projectPath, index),
    createStash: (projectPath: string, message: string) =>
      ipcRenderer.invoke('git-create-stash', projectPath, message),
  },

  // HU-102, HU-103, HU-104: Analytics and Metrics API
  analytics: {
    load: () => ipcRenderer.invoke('analytics:load'),
    save: (data: any) => ipcRenderer.invoke('analytics:save', data),
    loadSettings: () => ipcRenderer.invoke('analytics:load-settings'),
    saveSettings: (settings: any) => ipcRenderer.invoke('analytics:save-settings', settings),
    trackPageEdit: (projectId: string, noteId: string, wordsAdded: number, wordsDeleted: number) =>
      ipcRenderer.invoke('analytics:track-page-edit', projectId, noteId, wordsAdded, wordsDeleted),
    trackPageCreated: (projectId: string, noteId: string) =>
      ipcRenderer.invoke('analytics:track-page-created', projectId, noteId),
    trackSearch: (query: string, resultsCount: number, projectId: string, noteId?: string) =>
      ipcRenderer.invoke('analytics:track-search', query, resultsCount, projectId, noteId),
    trackFeature: (feature: string) =>
      ipcRenderer.invoke('analytics:track-feature', feature),
    trackBlock: (blockType: string) =>
      ipcRenderer.invoke('analytics:track-block', blockType),
    trackTag: (tag: string) =>
      ipcRenderer.invoke('analytics:track-tag', tag),
    updatePageStats: (projectId: string, noteId: string, wordCount: number, characterCount: number) =>
      ipcRenderer.invoke('analytics:update-page-stats', projectId, noteId, wordCount, characterCount),
    exportCSV: () =>
      ipcRenderer.invoke('analytics:export-csv'),
  },

  // HU-081, HU-082, HU-083, HU-084: Backup System API
  backup: {
    create: (options?: any) => ipcRenderer.invoke('backup:create', options),
    list: () => ipcRenderer.invoke('backup:list'),
    restore: (backupName: string, options?: any) => ipcRenderer.invoke('backup:restore', backupName, options),
    schedule: (frequency: 'daily' | 'weekly' | 'monthly') => ipcRenderer.invoke('backup:schedule', frequency),
    stopSchedule: () => ipcRenderer.invoke('backup:stop-schedule'),
    exportWorkspace: (destination?: string) => ipcRenderer.invoke('backup:export-workspace', destination),
    importWorkspace: (sourcePath?: string) => ipcRenderer.invoke('backup:import-workspace', sourcePath),
    emergencySave: (note: any) => ipcRenderer.invoke('backup:emergency-save', note),
    listEmergencySaves: () => ipcRenderer.invoke('backup:list-emergency-saves'),
    deleteEmergencySave: (filePath: string) => ipcRenderer.invoke('backup:delete-emergency-save', filePath),
    clearEmergencySaves: () => ipcRenderer.invoke('backup:clear-emergency-saves'),

    // Listen for emergency save notifications
    onEmergencySavesFound: (callback: (saves: any[]) => void) => {
      ipcRenderer.on('emergency-saves-found', (_event, saves) => callback(saves))
    },
    onCrashImminent: (callback: () => void) => {
      ipcRenderer.on('app-crash-imminent', () => callback())
    },
    removeEmergencySavesListener: () => {
      ipcRenderer.removeAllListeners('emergency-saves-found')
    },
    removeCrashImminentListener: () => {
      ipcRenderer.removeAllListeners('app-crash-imminent')
    },
  },

  // Window control API for custom titlebar
  window: {
    minimize: () => ipcRenderer.invoke('window-minimize'),
    maximize: () => ipcRenderer.invoke('window-maximize'),
    close: () => ipcRenderer.invoke('window-close'),
    isMaximized: () => ipcRenderer.invoke('window-is-maximized'),
    onMaximizedChange: (callback: (isMaximized: boolean) => void) => {
      ipcRenderer.on('window-maximized-change', (_event, isMaximized) => callback(isMaximized))
    },
    removeMaximizedChangeListener: () => {
      ipcRenderer.removeAllListeners('window-maximized-change')
    },
  },

  // Platform info
  platform: process.platform,

  // Versión de la app
  versions: {
    node: process.versions.node,
    chrome: process.versions.chrome,
    electron: process.versions.electron,
  },
})

// TypeScript types para window.electronAPI
export interface ElectronAPI {
  test: {
    echo: (message: string) => Promise<string>
  }
  store: {
    get: (key: string) => Promise<unknown>
    set: (key: string, value: unknown) => Promise<void>
    delete: (key: string) => Promise<void>
    clear: () => Promise<void>
  }
  fileSystem: {
    ping: () => Promise<string>
    initializeWorkspace: (customPath?: string) => Promise<{ success: boolean; workspacePath?: string; error?: string }>
    getWorkspacePath: () => Promise<string>
    workspaceExists: (workspacePath?: string) => Promise<boolean>
    selectWorkspaceFolder: () => Promise<string | null>

    saveNote: (note: any) => Promise<{ success: boolean; error?: string }>
    loadNote: (projectId: string, noteId: string) => Promise<{ success: boolean; note?: any; error?: string }>
    deleteNote: (projectId: string, noteId: string) => Promise<{ success: boolean; error?: string }>
    listNotes: (projectId: string) => Promise<{ success: boolean; notes?: any[]; error?: string }>

    saveProject: (project: any) => Promise<{ success: boolean; error?: string }>
    loadProject: (projectId: string) => Promise<{ success: boolean; project?: any; error?: string }>
    listProjects: () => Promise<{ success: boolean; projects?: any[]; error?: string }>
    deleteProject: (projectId: string) => Promise<{ success: boolean; error?: string }>

    watchFile: (filePath: string) => Promise<{ success: boolean; error?: string }>
    unwatchFile: (filePath: string) => Promise<{ success: boolean; error?: string }>

    loadConfig: () => Promise<{ success: boolean; config?: any; error?: string }>
    saveConfig: (config: any) => Promise<{ success: boolean; error?: string }>

    validateWorkspacePath: (pathToCheck: string) => Promise<{ success: boolean; valid?: boolean; error?: string }>
    openInExplorer: () => Promise<{ success: boolean; error?: string }>
    saveEmergencyBackup: (note: any) => Promise<{ success: boolean; backupPath?: string; error?: string }>
    saveConflictBackup: (projectId: string, noteId: string, content: string) =>
      Promise<{ success: boolean; conflictPath?: string; error?: string }>
    logError: (error: Error, context?: string) => Promise<{ success: boolean; error?: string }>

    // HU-078: App Config Persistence
    saveAppConfig: (config: any) => Promise<{ success: boolean; error?: string }>
    loadAppConfig: () => Promise<{ success: boolean; config?: any; error?: string }>

    // HU-079: Templates Persistence
    saveTemplates: (templates: any[]) => Promise<{ success: boolean; error?: string }>
    loadTemplates: () => Promise<{ success: boolean; templates?: any[]; error?: string }>

    // HU-080: Version History Persistence
    saveVersion: (projectId: string, noteId: string, version: any) => Promise<{ success: boolean; error?: string }>
    loadVersions: (projectId: string, noteId: string) => Promise<{ success: boolean; versions?: any[]; error?: string }>
    deleteOldVersions: (projectId: string, noteId: string, keepLast?: number) => Promise<{ success: boolean; error?: string }>
    deleteAllVersions: (projectId: string, noteId: string) => Promise<{ success: boolean; error?: string }>

    // HU-064: File Explorer Integration
    getProjectPath: (projectId: string) => Promise<{ success: boolean; path?: string; error?: string }>
    getNotePath: (projectId: string, noteId: string) => Promise<{ success: boolean; path?: string; error?: string }>

    onFileChanged: (callback: (data: { event: string; path: string }) => void) => void
    removeFileChangedListener: () => void
  }
  // HU-064: Shell API
  shell: {
    showItemInFolder: (filePath: string) => Promise<{ success: boolean; error?: string }>
    openPath: (folderPath: string) => Promise<{ success: boolean; error?: string }>
    openTerminal: (dirPath: string) => Promise<{ success: boolean; error?: string }>
  }
  // HU-064: Clipboard API
  clipboard: {
    writeText: (text: string) => Promise<{ success: boolean; error?: string }>
  }
  // HU-065: Asset Management API
  assets: {
    copyToWorkspace: (sourcePath: string, projectId: string, mimeType: string, options?: any) =>
      Promise<{ success: boolean; asset?: any; error?: string }>
    findOrphaned: (projectId: string) => Promise<{ success: boolean; assets?: any[]; error?: string }>
    delete: (assetPaths: string[]) => Promise<{ success: boolean; error?: string }>
    archive: (projectId: string, assetPaths: string[]) => Promise<{ success: boolean; error?: string }>
    getProjectSize: (projectId: string) => Promise<{ success: boolean; size?: number; error?: string }>
  }
  // Dialog API
  dialog: {
    selectFile: (options?: any) => Promise<string | null>
  }
  // HU-066/067/068/069/070/071: Git Integration API
  git: {
    isRepo: (dirPath: string) => Promise<{ success: boolean; isRepo?: boolean; error?: string }>
    initialize: (projectPath: string, userName?: string, userEmail?: string) =>
      Promise<{ success: boolean; error?: string }>
    getConfig: (projectPath: string) => Promise<{ success: boolean; config?: any; error?: string }>
    getStatus: (projectPath: string) => Promise<{ success: boolean; status?: any; error?: string }>
    getFileStatuses: (projectPath: string) => Promise<{ success: boolean; data?: any[]; error?: string }> // HU-073
    getCommits: (projectPath: string, limit?: number) => Promise<{ success: boolean; commits?: any[]; error?: string }>
    commit: (projectPath: string, message: string) => Promise<{ success: boolean; error?: string }>
    addRemote: (projectPath: string, remoteName: string, remoteUrl: string) =>
      Promise<{ success: boolean; error?: string }>
    getGlobalConfig: () => Promise<{ success: boolean; config?: any; error?: string }>

    // HU-068: Enhanced commit history
    getCommitDetails: (projectPath: string, hash: string) => Promise<{ success: boolean; data?: any; error?: string }>
    searchCommits: (projectPath: string, query: string, options?: any) =>
      Promise<{ success: boolean; data?: any; error?: string }>
    getCommitDiff: (projectPath: string, hash: string) => Promise<{ success: boolean; data?: any; error?: string }>
    checkoutCommit: (projectPath: string, hash: string) => Promise<{ success: boolean; error?: string }>
    revertCommit: (projectPath: string, hash: string) => Promise<{ success: boolean; error?: string }>
    cherryPick: (projectPath: string, hash: string) => Promise<{ success: boolean; error?: string }>
    getCommitStats: (projectPath: string) => Promise<{ success: boolean; data?: any; error?: string }>
    createBranchFromCommit: (projectPath: string, branchName: string, hash: string) =>
      Promise<{ success: boolean; error?: string }>

    // HU-069: Branch management
    validateBranchName: (name: string) => Promise<{ success: boolean; data?: any; error?: string }>
    listBranches: (projectPath: string, includeRemote?: boolean) =>
      Promise<{ success: boolean; data?: any[]; error?: string }>
    createBranch: (projectPath: string, options: any) => Promise<{ success: boolean; error?: string }>
    switchBranch: (projectPath: string, options: any) => Promise<{ success: boolean; error?: string }>
    deleteBranch: (projectPath: string, options: any) => Promise<{ success: boolean; error?: string }>
    mergeBranch: (projectPath: string, options: any) => Promise<{ success: boolean; data?: any; error?: string }>
    hasUncommittedChanges: (projectPath: string) => Promise<{ success: boolean; data?: boolean; error?: string }>
    stashChanges: (projectPath: string, message?: string) => Promise<{ success: boolean; error?: string }>
    applyStash: (projectPath: string) => Promise<{ success: boolean; error?: string }>
    compareBranches: (projectPath: string, branch1: string, branch2: string) =>
      Promise<{ success: boolean; data?: any; error?: string }>

    // HU-070: Merge Conflict Resolution
    isMergeInProgress: (projectPath: string) => Promise<{ success: boolean; data?: boolean; error?: string }>
    getMergeStatus: (projectPath: string) => Promise<{ success: boolean; data?: any; error?: string }>
    resolveConflict: (projectPath: string, options: any) => Promise<{ success: boolean; error?: string }>
    markConflictResolved: (projectPath: string, filePath: string) => Promise<{ success: boolean; error?: string }>
    completeMerge: (projectPath: string, message?: string) => Promise<{ success: boolean; error?: string }>
    abortMerge: (projectPath: string) => Promise<{ success: boolean; error?: string }>

    // HU-071: Remote Repository Synchronization
    getRemotes: (projectPath: string) => Promise<{ success: boolean; data?: any[]; error?: string }>
    addRemoteFull: (projectPath: string, name: string, url: string, auth?: any) =>
      Promise<{ success: boolean; error?: string }>
    removeRemote: (projectPath: string, name: string) => Promise<{ success: boolean; error?: string }>
    fetch: (projectPath: string, remote?: string) => Promise<{ success: boolean; error?: string }>
    getSyncStatus: (projectPath: string, remote?: string) => Promise<{ success: boolean; data?: any; error?: string }>
    push: (projectPath: string, options?: any) => Promise<{ success: boolean; data?: any; error?: string }>
    pull: (projectPath: string, options?: any) => Promise<{ success: boolean; data?: any; error?: string }>
    sync: (projectPath: string, options?: any) => Promise<{ success: boolean; data?: any; error?: string }>
    getStashes: (projectPath: string) => Promise<{ success: boolean; data?: any[]; error?: string }>

    // HU-072: Git Project Configuration
    setUserIdentity: (projectPath: string, name: string, email: string, useGlobal?: boolean) =>
      Promise<{ success: boolean; error?: string }>
    getUserIdentity: (projectPath: string) => Promise<{ success: boolean; data?: any; error?: string }>
    writeGitignore: (projectPath: string, patterns: string[]) => Promise<{ success: boolean; error?: string }>
    readGitignore: (projectPath: string) => Promise<{ success: boolean; data?: string[]; error?: string }>

    // HU-091: Discard Changes
    discardChanges: (projectPath: string, files?: string[]) => Promise<{ success: boolean; error?: string }>
    getChangedFiles: (projectPath: string) => Promise<{ success: boolean; data?: any[]; error?: string }>

    // HU-094: Branch Comparison (Enhanced)
    compareBranchesDetailed: (projectPath: string, base: string, compare: string) =>
      Promise<{ success: boolean; data?: any; error?: string }>

    // HU-095: Stash Management
    applyStashByIndex: (projectPath: string, index: number, pop?: boolean) =>
      Promise<{ success: boolean; error?: string }>
    dropStash: (projectPath: string, index: number) =>
      Promise<{ success: boolean; error?: string }>
    createStash: (projectPath: string, message: string) =>
      Promise<{ success: boolean; error?: string }>
  }
  // HU-102, HU-103, HU-104: Analytics and Metrics API
  analytics: {
    load: () => Promise<{ success: boolean; data?: any; error?: string }>
    save: (data: any) => Promise<{ success: boolean; error?: string }>
    loadSettings: () => Promise<{ success: boolean; settings?: any; error?: string }>
    saveSettings: (settings: any) => Promise<{ success: boolean; error?: string }>
    trackPageEdit: (projectId: string, noteId: string, wordsAdded: number, wordsDeleted: number) => Promise<{ success: boolean; error?: string }>
    trackPageCreated: (projectId: string, noteId: string) => Promise<{ success: boolean; error?: string }>
    trackSearch: (query: string, resultsCount: number, projectId: string, noteId?: string) => Promise<{ success: boolean; error?: string }>
    trackFeature: (feature: string) => Promise<{ success: boolean; error?: string }>
    trackBlock: (blockType: string) => Promise<{ success: boolean; error?: string }>
    trackTag: (tag: string) => Promise<{ success: boolean; error?: string }>
    updatePageStats: (projectId: string, noteId: string, wordCount: number, characterCount: number) => Promise<{ success: boolean; error?: string }>
    exportCSV: () => Promise<{ success: boolean; csv?: string; error?: string }>
  }
  // HU-081, HU-082, HU-083, HU-084: Backup System API
  backup: {
    create: (options?: any) => Promise<{ success: boolean; backupPath?: string; error?: string }>
    list: () => Promise<{ success: boolean; backups?: any[]; error?: string }>
    restore: (backupName: string, options?: any) => Promise<{ success: boolean; error?: string }>
    schedule: (frequency: 'daily' | 'weekly' | 'monthly') => Promise<{ success: boolean; error?: string }>
    stopSchedule: () => Promise<{ success: boolean; error?: string }>
    exportWorkspace: (destination?: string) => Promise<{ success: boolean; zipPath?: string; error?: string }>
    importWorkspace: (sourcePath?: string) => Promise<{ success: boolean; error?: string }>
    emergencySave: (note: any) => Promise<{ success: boolean; path?: string; error?: string }>
    listEmergencySaves: () => Promise<{ success: boolean; saves?: any[]; error?: string }>
    deleteEmergencySave: (filePath: string) => Promise<{ success: boolean; error?: string }>
    clearEmergencySaves: () => Promise<{ success: boolean; error?: string }>
    onEmergencySavesFound: (callback: (saves: any[]) => void) => void
    onCrashImminent: (callback: () => void) => void
    removeEmergencySavesListener: () => void
    removeCrashImminentListener: () => void
  }
  // Window control API for custom titlebar
  window: {
    minimize: () => Promise<void>
    maximize: () => Promise<void>
    close: () => Promise<void>
    isMaximized: () => Promise<boolean>
    onMaximizedChange: (callback: (isMaximized: boolean) => void) => void
    removeMaximizedChangeListener: () => void
  }
  platform: string
  versions: {
    node: string
    chrome: string
    electron: string
  }
}
