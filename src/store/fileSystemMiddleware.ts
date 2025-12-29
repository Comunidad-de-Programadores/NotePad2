/**
 * HU-075: FileSystem Synchronization Middleware
 * Automatically syncs store mutations to file system via Electron APIs
 */

import type { StateCreator } from 'zustand'
import type { Note, Project } from '@/types/note'

// Sync status tracking
interface SyncStatus {
  lastSyncTime: number | null
  pendingOperations: number
  lastError: string | null
}

let syncStatus: SyncStatus = {
  lastSyncTime: null,
  pendingOperations: 0,
  lastError: null,
}

// Flag to disable sync during bulk imports (HU-076)
let syncEnabled = true

/**
 * Temporarily disable sync (for imports)
 */
export function disableSync(): void {
  syncEnabled = false
}

/**
 * Re-enable sync
 */
export function enableSync(): void {
  syncEnabled = true
}

// Get current sync status
export function getSyncStatus(): SyncStatus {
  return { ...syncStatus }
}

/**
 * Check if file system is available
 */
function isFileSystemEnabled(): boolean {
  return typeof window !== 'undefined' && window.electronAPI?.fileSystem !== undefined
}

/**
 * Detect changes between old and new state
 */
function detectChanges(oldState: any, newState: any) {
  const changes: {
    addedProjects: Project[]
    updatedProjects: Project[]
    deletedProjects: Project[]
    addedNotes: Note[]
    updatedNotes: Note[]
    deletedNotes: Note[]
  } = {
    addedProjects: [],
    updatedProjects: [],
    deletedProjects: [],
    addedNotes: [],
    updatedNotes: [],
    deletedNotes: [],
  }

  if (!oldState || !newState) {
    return changes
  }

  // Detect project changes
  const oldProjects = new Map(oldState.projects?.map((p: Project) => [p.id, p]) || [])
  const newProjects = new Map(newState.projects?.map((p: Project) => [p.id, p]) || [])

  // Added projects
  for (const [id, project] of newProjects) {
    if (!oldProjects.has(id)) {
      changes.addedProjects.push(project as Project)
    } else {
      // Updated projects (check if updatedAt changed)
      const oldProject = oldProjects.get(id)!
      if (JSON.stringify(oldProject) !== JSON.stringify(project)) {
        changes.updatedProjects.push(project as Project)
      }
    }
  }

  // Deleted projects
  for (const [id, project] of oldProjects) {
    if (!newProjects.has(id)) {
      changes.deletedProjects.push(project as Project)
    }
  }

  // Detect note changes
  const oldNotes = new Map(oldState.notes?.map((n: Note) => [n.id, n]) || [])
  const newNotes = new Map(newState.notes?.map((n: Note) => [n.id, n]) || [])

  // Added notes
  for (const [id, note] of newNotes) {
    if (!oldNotes.has(id)) {
      changes.addedNotes.push(note as Note)
    } else {
      // Updated notes (check if content or metadata changed)
      const oldNote = oldNotes.get(id)!
      // Compare everything except updatedAt to avoid infinite loops
      const oldNoteWithoutDate = { ...(oldNote as Note) }
      const newNoteWithoutDate = { ...(note as Note) }
      delete (oldNoteWithoutDate as any).updatedAt
      delete (newNoteWithoutDate as any).updatedAt

      if (JSON.stringify(oldNoteWithoutDate) !== JSON.stringify(newNoteWithoutDate)) {
        changes.updatedNotes.push(note as Note)
      }
    }
  }

  // Deleted notes
  for (const [id, note] of oldNotes) {
    if (!newNotes.has(id)) {
      changes.deletedNotes.push(note as Note)
    }
  }

  return changes
}

/**
 * Sync changes to file system
 */
async function syncChanges(changes: ReturnType<typeof detectChanges>): Promise<void> {
  if (!syncEnabled) {
    console.log('[FileSystemMiddleware] Sync disabled, skipping')
    return
  }

  if (!isFileSystemEnabled()) {
    console.warn('[FileSystemMiddleware] Electron API not available, skipping sync')
    return
  }

  const operations: Promise<any>[] = []

  // Sync added projects
  for (const project of changes.addedProjects) {
    operations.push(
      (window.electronAPI?.fileSystem
        .saveProject(project)
        .then((result) => {
          if (result && !result.success) {
            console.error(`[FileSystemMiddleware] Failed to save project ${project.id}:`, result.error)
            syncStatus.lastError = `Failed to save project: ${result.error}`
          }
        })
        .catch((error) => {
          console.error(`[FileSystemMiddleware] Error saving project ${project.id}:`, error)
          syncStatus.lastError = `Error saving project: ${error.message}`
        }) || Promise.resolve())
    )
  }

  // Sync updated projects
  for (const project of changes.updatedProjects) {
    operations.push(
      (window.electronAPI?.fileSystem
        .saveProject(project)
        .then((result) => {
          if (result && !result.success) {
            console.error(`[FileSystemMiddleware] Failed to update project ${project.id}:`, result.error)
            syncStatus.lastError = `Failed to update project: ${result.error}`
          }
        })
        .catch((error) => {
          console.error(`[FileSystemMiddleware] Error updating project ${project.id}:`, error)
          syncStatus.lastError = `Error updating project: ${error.message}`
        }) || Promise.resolve())
    )
  }

  // Sync deleted projects
  for (const project of changes.deletedProjects) {
    operations.push(
      (window.electronAPI?.fileSystem
        .deleteProject(project.id)
        .then((result) => {
          if (result && !result.success) {
            console.error(`[FileSystemMiddleware] Failed to delete project ${project.id}:`, result.error)
            syncStatus.lastError = `Failed to delete project: ${result.error}`
          }
        })
        .catch((error) => {
          console.error(`[FileSystemMiddleware] Error deleting project ${project.id}:`, error)
          syncStatus.lastError = `Error deleting project: ${error.message}`
        }) || Promise.resolve())
    )
  }

  // Sync added notes
  for (const note of changes.addedNotes) {
    operations.push(
      (window.electronAPI?.fileSystem
        .saveNote(note)
        .then((result) => {
          if (result && !result.success) {
            console.error(`[FileSystemMiddleware] Failed to save note ${note.id}:`, result.error)
            syncStatus.lastError = `Failed to save note: ${result.error}`
            // Try emergency backup
            return window.electronAPI?.fileSystem.saveEmergencyBackup(note)
          }
        })
        .catch((error) => {
          console.error(`[FileSystemMiddleware] Error saving note ${note.id}:`, error)
          syncStatus.lastError = `Error saving note: ${error.message}`
          // Try emergency backup
          return window.electronAPI?.fileSystem.saveEmergencyBackup(note).catch((backupError) => {
            console.error(`[FileSystemMiddleware] Emergency backup also failed:`, backupError)
          })
        }) || Promise.resolve())
    )
  }

  // Sync updated notes
  for (const note of changes.updatedNotes) {
    operations.push(
      (window.electronAPI?.fileSystem
        .saveNote(note)
        .then((result) => {
          if (result && !result.success) {
            console.error(`[FileSystemMiddleware] Failed to update note ${note.id}:`, result.error)
            syncStatus.lastError = `Failed to update note: ${result.error}`
            // Try emergency backup
            return window.electronAPI?.fileSystem.saveEmergencyBackup(note)
          }
        })
        .catch((error) => {
          console.error(`[FileSystemMiddleware] Error updating note ${note.id}:`, error)
          syncStatus.lastError = `Error updating note: ${error.message}`
          // Try emergency backup
          return window.electronAPI?.fileSystem.saveEmergencyBackup(note).catch((backupError) => {
            console.error(`[FileSystemMiddleware] Emergency backup also failed:`, backupError)
          })
        }) || Promise.resolve())
    )
  }

  // Sync deleted notes
  for (const note of changes.deletedNotes) {
    operations.push(
      (window.electronAPI?.fileSystem
        .deleteNote(note.projectId, note.id)
        .then((result) => {
          if (result && !result.success) {
            console.error(`[FileSystemMiddleware] Failed to delete note ${note.id}:`, result.error)
            syncStatus.lastError = `Failed to delete note: ${result.error}`
          }
        })
        .catch((error) => {
          console.error(`[FileSystemMiddleware] Error deleting note ${note.id}:`, error)
          syncStatus.lastError = `Error deleting note: ${error.message}`
        }) || Promise.resolve())
    )
  }

  // Wait for all operations to complete
  syncStatus.pendingOperations += operations.length

  try {
    await Promise.allSettled(operations)
    syncStatus.lastSyncTime = Date.now()
  } finally {
    syncStatus.pendingOperations -= operations.length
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

// Debounced sync function (500ms delay to batch multiple rapid changes)
const debouncedSync = debounce(syncChanges, 500)

/**
 * FileSystem Synchronization Middleware
 *
 * This middleware intercepts all state mutations and automatically
 * syncs changes to the file system via Electron APIs.
 *
 * Features:
 * - Automatic detection of added/updated/deleted projects and notes
 * - Debounced sync to batch rapid changes
 * - Error handling with emergency backups
 * - Non-blocking (runs in background)
 * - Sync status tracking
 */
export const fileSystemMiddleware = <T,>(
  config: StateCreator<T, [], []>
): StateCreator<T, [], []> => {
  return (set, get, api) => {
    const wrappedSet = ((args: any) => {
      // Store old state before mutation
      const oldState = get()

      // Apply mutation
      set(args)

      // Get new state after mutation
      const newState = get()

      // Detect changes
      const changes = detectChanges(oldState, newState)

      // Check if there are any changes to sync
      const hasChanges =
        changes.addedProjects.length > 0 ||
        changes.updatedProjects.length > 0 ||
        changes.deletedProjects.length > 0 ||
        changes.addedNotes.length > 0 ||
        changes.updatedNotes.length > 0 ||
        changes.deletedNotes.length > 0

      // Sync changes in background (debounced)
      if (hasChanges) {
        debouncedSync(changes)
      }
    }) as typeof set

    return config(wrappedSet, get, api)
  }
}
