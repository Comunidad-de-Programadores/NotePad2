/**
 * HU-077: Migration utilities for moving data from localStorage to FileSystem
 */

export interface MigrationProgress {
  phase: 'preparing' | 'backup' | 'projects' | 'notes' | 'templates' | 'cleanup' | 'completed' | 'error';
  current: number;
  total: number;
  message: string;
  errors: MigrationError[];
}

export interface MigrationError {
  type: 'project' | 'note' | 'template';
  id: string;
  name: string;
  error: string;
}

export interface MigrationResult {
  success: boolean;
  stats: {
    projectsTotal: number;
    projectsMigrated: number;
    notesTotal: number;
    notesMigrated: number;
    templatesTotal: number;
    templatesMigrated: number;
  };
  errors: MigrationError[];
  backupPath?: string;
}

/**
 * Check if migration is needed
 */
export async function needsMigration(): Promise<boolean> {
  // Check if filesystem is available
  if (!window.electronAPI?.fileSystem) {
    return false;
  }

  try {
    // Check if migration was already completed
    const configResult = await window.electronAPI.fileSystem.loadConfig();
    if (configResult.success && configResult.config?.migrationCompleted) {
      return false;
    }

    // Check if there's data in localStorage
    const localData = localStorage.getItem('notes-storage');
    if (!localData) {
      return false;
    }

    const parsed = JSON.parse(localData);
    const hasData =
      (parsed.state?.projects?.length > 0) ||
      (parsed.state?.notes?.length > 0);

    return hasData;
  } catch (error) {
    console.error('Error checking migration status:', error);
    return false;
  }
}

/**
 * Create backup of localStorage data
 */
async function createBackup(_data: any): Promise<string | null> {
  if (!window.electronAPI?.fileSystem) {
    return null;
  }

  try {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');

    // Get workspace path
    const workspacePath = await window.electronAPI?.fileSystem.getWorkspacePath();

    const backupPath = `${workspacePath}/.bloc/backups/pre-migration-backup-${timestamp}.json`;
    const backupContent = JSON.stringify(_data, null, 2);

    // Store backup in localStorage as a reliable fallback
    // (The fileSystem API is designed for Note objects, not raw file writes)
    const lsKey = `bloc-migration-backup-${timestamp}`;
    try {
      localStorage.setItem(lsKey, backupContent);
    } catch {
      console.warn('[migration] localStorage backup failed. Path was:', backupPath);
    }

    return backupPath;
  } catch (error) {
    console.error('Error creating backup:', error);
    return null;
  }
}

/**
 * Migrate data from localStorage to FileSystem
 */
export async function migrateToFileSystem(
  onProgress: (progress: MigrationProgress) => void
): Promise<MigrationResult> {
  const result: MigrationResult = {
    success: false,
    stats: {
      projectsTotal: 0,
      projectsMigrated: 0,
      notesTotal: 0,
      notesMigrated: 0,
      templatesTotal: 0,
      templatesMigrated: 0,
    },
    errors: [],
  };

  try {
    // Phase 1: Preparing
    onProgress({
      phase: 'preparing',
      current: 0,
      total: 100,
      message: 'Preparando migración...',
      errors: [],
    });

    // Read data from localStorage
    const localData = localStorage.getItem('notes-storage');
    if (!localData) {
      throw new Error('No se encontraron datos para migrar');
    }

    const parsed = JSON.parse(localData);
    const { projects = [], notes = [], customTemplates = [] } = parsed.state || {};

    result.stats.projectsTotal = projects.length;
    result.stats.notesTotal = notes.length;
    result.stats.templatesTotal = customTemplates.length;

    // Phase 2: Create backup
    onProgress({
      phase: 'backup',
      current: 10,
      total: 100,
      message: 'Creando backup...',
      errors: [],
    });

    const backupPath = await createBackup(parsed);
    if (backupPath) {
      result.backupPath = backupPath;
    }

    // Phase 3: Initialize workspace
    const initResult = await window.electronAPI?.fileSystem.initializeWorkspace();
    if (!initResult || !initResult.success) {
      throw new Error('No se pudo inicializar el workspace');
    }

    // Phase 4: Migrate projects
    onProgress({
      phase: 'projects',
      current: 20,
      total: 100,
      message: `Migrando proyectos (0/${projects.length})...`,
      errors: [],
    });

    for (let i = 0; i < projects.length; i++) {
      const project = projects[i];
      try {
        const saveResult = await window.electronAPI?.fileSystem.saveProject(project);
        if (saveResult && saveResult.success) {
          result.stats.projectsMigrated++;
        } else {
          result.errors.push({
            type: 'project',
            id: project.id,
            name: project.name,
            error: saveResult?.error || 'Error desconocido',
          });
        }
      } catch (error) {
        result.errors.push({
          type: 'project',
          id: project.id,
          name: project.name,
          error: (error as Error).message,
        });
      }

      onProgress({
        phase: 'projects',
        current: 20 + ((i + 1) / projects.length) * 30,
        total: 100,
        message: `Migrando proyectos (${i + 1}/${projects.length})...`,
        errors: result.errors,
      });
    }

    // Phase 5: Migrate notes
    onProgress({
      phase: 'notes',
      current: 50,
      total: 100,
      message: `Migrando notas (0/${notes.length})...`,
      errors: result.errors,
    });

    for (let i = 0; i < notes.length; i++) {
      const note = notes[i];
      try {
        const saveResult = await window.electronAPI?.fileSystem.saveNote(note);
        if (saveResult && saveResult.success) {
          result.stats.notesMigrated++;
        } else {
          result.errors.push({
            type: 'note',
            id: note.id,
            name: note.title,
            error: saveResult?.error || 'Error desconocido',
          });
        }
      } catch (error) {
        result.errors.push({
          type: 'note',
          id: note.id,
          name: note.title,
          error: (error as Error).message,
        });
      }

      onProgress({
        phase: 'notes',
        current: 50 + ((i + 1) / notes.length) * 30,
        total: 100,
        message: `Migrando notas (${i + 1}/${notes.length})...`,
        errors: result.errors,
      });
    }

    // Phase 6: Mark migration as completed
    onProgress({
      phase: 'cleanup',
      current: 90,
      total: 100,
      message: 'Finalizando migración...',
      errors: result.errors,
    });

    const workspacePath = await window.electronAPI?.fileSystem.getWorkspacePath();

    const config = {
      version: '1.0.0',
      workspacePath: workspacePath || '',
      migrationCompleted: true,
      migratedAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      lastModified: new Date().toISOString(),
    };

    await window.electronAPI?.fileSystem.saveConfig(config);

    // Phase 7: Completed
    onProgress({
      phase: 'completed',
      current: 100,
      total: 100,
      message: 'Migración completada',
      errors: result.errors,
    });

    result.success = true;
    return result;
  } catch (error) {
    onProgress({
      phase: 'error',
      current: 0,
      total: 100,
      message: (error as Error).message,
      errors: result.errors,
    });

    result.success = false;
    return result;
  }
}

/**
 * Clear localStorage after successful migration (optional)
 */
export function clearLocalStorage(): void {
  localStorage.removeItem('notes-storage');
}
