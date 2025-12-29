import type { Note, Project } from '../types/note';

/**
 * Utility functions to sync Zustand store with file system
 */

/**
 * Load all projects from file system
 */
export async function loadProjectsFromFileSystem(): Promise<Project[]> {
  if (!window.electronAPI?.fileSystem) {
    return [];
  }

  try {
    const result = await window.electronAPI.fileSystem.listProjects();
    if (result.success && result.projects) {
      return result.projects;
    }
    return [];
  } catch (error) {
    console.error('Error loading projects from file system:', error);
    return [];
  }
}

/**
 * Load all notes from a project in file system
 */
export async function loadNotesFromFileSystem(projectId: string): Promise<Note[]> {
  if (!window.electronAPI?.fileSystem) {
    return [];
  }

  try {
    const result = await window.electronAPI.fileSystem.listNotes(projectId);
    if (result.success && result.notes) {
      return result.notes;
    }
    return [];
  } catch (error) {
    console.error('Error loading notes from file system:', error);
    return [];
  }
}

/**
 * Save a note to file system
 */
export async function saveNoteToFileSystem(note: Note): Promise<boolean> {
  if (!window.electronAPI?.fileSystem) {
    return false;
  }

  try {
    const result = await window.electronAPI.fileSystem.saveNote(note);
    return result.success;
  } catch (error) {
    console.error('Error saving note to file system:', error);
    return false;
  }
}

/**
 * Save a project to file system
 */
export async function saveProjectToFileSystem(project: Project): Promise<boolean> {
  if (!window.electronAPI?.fileSystem) {
    return false;
  }

  try {
    const result = await window.electronAPI.fileSystem.saveProject(project);
    return result.success;
  } catch (error) {
    console.error('Error saving project to file system:', error);
    return false;
  }
}

/**
 * Delete a note from file system
 */
export async function deleteNoteFromFileSystem(projectId: string, noteId: string): Promise<boolean> {
  if (!window.electronAPI?.fileSystem) {
    return false;
  }

  try {
    const result = await window.electronAPI.fileSystem.deleteNote(projectId, noteId);
    return result.success;
  } catch (error) {
    console.error('Error deleting note from file system:', error);
    return false;
  }
}

/**
 * Delete a project from file system
 */
export async function deleteProjectFromFileSystem(projectId: string): Promise<boolean> {
  if (!window.electronAPI?.fileSystem) {
    return false;
  }

  try {
    const result = await window.electronAPI.fileSystem.deleteProject(projectId);
    return result.success;
  } catch (error) {
    console.error('Error deleting project from file system:', error);
    return false;
  }
}

/**
 * Check if file system is enabled
 */
export function isFileSystemEnabled(): boolean {
  return window.electronAPI?.fileSystem !== undefined;
}

/**
 * Sync all data from localStorage to file system (migration helper)
 */
export async function migrateToFileSystem(projects: Project[], notes: Note[]): Promise<boolean> {
  if (!isFileSystemEnabled()) {
    return false;
  }

  try {
    // Save all projects
    for (const project of projects) {
      await saveProjectToFileSystem(project);
    }

    // Save all notes
    for (const note of notes) {
      await saveNoteToFileSystem(note);
    }

    return true;
  } catch (error) {
    console.error('Error migrating to file system:', error);
    return false;
  }
}

/**
 * Load all data from file system to memory (for initialization)
 */
export async function loadAllFromFileSystem(): Promise<{
  projects: Project[];
  notes: Note[];
}> {
  if (!isFileSystemEnabled()) {
    return { projects: [], notes: [] };
  }

  try {
    const projects = await loadProjectsFromFileSystem();
    const allNotes: Note[] = [];

    // Load notes for each project
    for (const project of projects) {
      const notes = await loadNotesFromFileSystem(project.id);
      allNotes.push(...notes);
    }

    return { projects, notes: allNotes };
  } catch (error) {
    console.error('Error loading all from file system:', error);
    return { projects: [], notes: [] };
  }
}
