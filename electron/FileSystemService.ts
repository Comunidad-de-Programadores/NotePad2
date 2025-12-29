import fs from 'fs-extra';
import path from 'path';
import { app } from 'electron';
import matter from 'gray-matter';
import chokidar, { FSWatcher } from 'chokidar';
import { htmlToMarkdown, markdownToHtml } from './markdownConverter';

export interface Note {
  id: string;
  title: string;
  content: string; // HTML content from TipTap editor
  projectId: string;
  parentId: string | null;
  order: number;
  createdAt: string;
  updatedAt: string;
  tags: string[];
  isFavorite: boolean;
  isArchived: boolean;
  isBookmarked?: boolean;
  icon: string;
  relatedLinks: string[];
  customProperties?: any[];
  variables?: any[];
  versions?: any[];
  tocSettings?: any;
  comments?: any[];
}

export interface Project {
  id: string;
  name: string;
  description: string;
  color: string;
  icon: string;
  order: number;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
  noteCount: number;
}

export interface WorkspaceConfig {
  version: string;
  workspacePath: string;
  createdAt: string;
  lastModified: string;
}

export class FileSystemService {
  private workspacePath: string;
  private watchers: Map<string, FSWatcher> = new Map();
  private fileChangeCallbacks: Map<string, (event: string, filePath: string) => void> = new Map();

  constructor(customPath?: string) {
    this.workspacePath = customPath || this.getDefaultWorkspacePath();
  }

  /**
   * Get default workspace path based on OS
   */
  private getDefaultWorkspacePath(): string {
    const documentsPath = app.getPath('documents');
    return path.join(documentsPath, 'Bloc de Notas 2');
  }

  /**
   * Get current workspace path
   */
  getWorkspacePath(): string {
    return this.workspacePath;
  }

  /**
   * Set workspace path
   */
  setWorkspacePath(customPath: string): void {
    this.workspacePath = customPath;
  }

  /**
   * Initialize workspace with folder structure
   */
  async initializeWorkspace(customPath?: string): Promise<void> {
    if (customPath) {
      this.workspacePath = customPath;
    }

    // Create folder structure
    await fs.ensureDir(path.join(this.workspacePath, 'Proyectos'));
    await fs.ensureDir(path.join(this.workspacePath, 'Templates'));
    await fs.ensureDir(path.join(this.workspacePath, 'Archivados'));
    await fs.ensureDir(path.join(this.workspacePath, '.bloc')); // Hidden config folder
    await fs.ensureDir(path.join(this.workspacePath, '.bloc', 'cache'));
    await fs.ensureDir(path.join(this.workspacePath, '.bloc', 'cache', 'emergency-save'));
    await fs.ensureDir(path.join(this.workspacePath, '.bloc', 'backups'));
    await fs.ensureDir(path.join(this.workspacePath, '.bloc', 'logs'));

    // Create config.json if it doesn't exist
    const configPath = path.join(this.workspacePath, '.bloc', 'config.json');
    if (!(await fs.pathExists(configPath))) {
      await this.createDefaultConfig();
    }

    // Create README.md if it doesn't exist
    const readmePath = path.join(this.workspacePath, 'README.md');
    if (!(await fs.pathExists(readmePath))) {
      await this.createWorkspaceReadme();
    }
  }

  /**
   * Check if workspace exists
   */
  async workspaceExists(workspacePath?: string): Promise<boolean> {
    const pathToCheck = workspacePath || this.workspacePath;
    const configPath = path.join(pathToCheck, '.bloc', 'config.json');
    return fs.pathExists(configPath);
  }

  /**
   * Create default workspace configuration
   */
  private async createDefaultConfig(): Promise<void> {
    const config: WorkspaceConfig = {
      version: '1.0.0',
      workspacePath: this.workspacePath,
      createdAt: new Date().toISOString(),
      lastModified: new Date().toISOString(),
    };

    const configPath = path.join(this.workspacePath, '.bloc', 'config.json');
    await fs.writeJson(configPath, config, { spaces: 2 });
  }

  /**
   * Create README.md explaining the workspace
   */
  private async createWorkspaceReadme(): Promise<void> {
    const readme = `# Bloc de Notas 2 - Workspace

Este es tu workspace de Bloc de Notas 2. Aquí se almacenan todos tus proyectos y notas en formato Markdown.

## Estructura de Carpetas

- **Proyectos/** - Contiene todos tus proyectos. Cada proyecto tiene su propia carpeta.
- **Templates/** - Plantillas personalizadas para crear nuevas páginas.
- **Archivados/** - Proyectos y notas archivadas.
- **.bloc/** - Carpeta de configuración y caché (oculta por defecto).
  - **config.json** - Configuración del workspace
  - **cache/** - Archivos de caché temporales
  - **backups/** - Respaldos automáticos
  - **logs/** - Registros de errores y eventos

## Compatibilidad

Tus notas están en formato Markdown estándar con frontmatter YAML, lo que significa que puedes:

- ✅ Editarlas con cualquier editor de texto
- ✅ Usar herramientas como Obsidian, VSCode, Typora
- ✅ Versionarlas con Git
- ✅ Sincronizarlas con servicios en la nube (Dropbox, Google Drive, etc.)

## Formato de las Notas

Cada nota tiene:
- **Frontmatter YAML** con metadatos (título, tags, fechas, etc.)
- **Contenido Markdown** compatible con CommonMark

## Respaldos

La aplicación crea respaldos automáticos en la carpeta \`.bloc/backups/\`.
Se recomienda también respaldar esta carpeta completa regularmente.

---

**¡Disfruta tomando notas!** 📝
`;

    const readmePath = path.join(this.workspacePath, 'README.md');
    await fs.writeFile(readmePath, readme, 'utf-8');
  }

  /**
   * Load workspace configuration
   */
  async loadConfig(): Promise<WorkspaceConfig | null> {
    const configPath = path.join(this.workspacePath, '.bloc', 'config.json');
    if (await fs.pathExists(configPath)) {
      return fs.readJson(configPath);
    }
    return null;
  }

  /**
   * Save workspace configuration
   */
  async saveConfig(config: WorkspaceConfig): Promise<void> {
    const configPath = path.join(this.workspacePath, '.bloc', 'config.json');
    config.lastModified = new Date().toISOString();
    await fs.writeJson(configPath, config, { spaces: 2 });
  }

  /**
   * Validate workspace path (permissions and space)
   */
  async validateWorkspacePath(pathToCheck: string): Promise<{ valid: boolean; error?: string }> {
    try {
      // Check if path is valid
      if (!path.isAbsolute(pathToCheck)) {
        return { valid: false, error: 'La ruta debe ser absoluta' };
      }

      // Try to create directory if it doesn't exist
      await fs.ensureDir(pathToCheck);

      // Check write permissions
      const testFile = path.join(pathToCheck, '.write-test');
      try {
        await fs.writeFile(testFile, 'test', 'utf-8');
        await fs.remove(testFile);
      } catch {
        return { valid: false, error: 'No tienes permisos de escritura en esta ubicación' };
      }

      // Check available space (minimum 100MB)
      // Note: fs-extra doesn't have direct disk space check, so we skip this for now
      // In production, you might want to use a library like 'check-disk-space'

      return { valid: true };
    } catch (error) {
      return { valid: false, error: (error as Error).message };
    }
  }

  /**
   * Open workspace folder in system explorer
   */
  async openInExplorer(): Promise<void> {
    const { shell } = require('electron');
    await shell.openPath(this.workspacePath);
  }

  /**
   * Save emergency backup of note
   */
  async saveEmergencyBackup(note: Note): Promise<string> {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const fileName = `${this.sanitizeFileName(note.title)}_${timestamp}.md`;
    const backupPath = path.join(
      this.workspacePath,
      '.bloc',
      'cache',
      'emergency-save',
      fileName
    );

    const markdown = htmlToMarkdown(note.content);
    const frontmatter = {
      id: note.id,
      title: note.title,
      projectId: note.projectId,
      created: note.createdAt,
      modified: new Date().toISOString(),
    };

    const fileContent = matter.stringify(markdown, frontmatter);
    await fs.writeFile(backupPath, fileContent, 'utf-8');

    return backupPath;
  }

  /**
   * Save conflict backup
   */
  async saveConflictBackup(
    projectId: string,
    noteId: string,
    content: string
  ): Promise<string> {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const fileName = await this.getNoteFileName(projectId, noteId);
    const baseName = fileName ? fileName.replace('.md', '') : noteId;
    const conflictFileName = `${baseName}.conflict.${timestamp}.md`;

    const conflictPath = path.join(
      this.workspacePath,
      'Proyectos',
      projectId,
      'Páginas',
      conflictFileName
    );

    await fs.writeFile(conflictPath, content, 'utf-8');
    return conflictPath;
  }

  /**
   * Log error to file
   */
  async logError(error: Error, context?: string): Promise<void> {
    const timestamp = new Date().toISOString();
    const logEntry = `[${timestamp}] ${context ? `[${context}] ` : ''}${error.message}\n${error.stack}\n\n`;
    const logPath = path.join(this.workspacePath, '.bloc', 'logs', 'errors.log');

    await fs.appendFile(logPath, logEntry, 'utf-8');
  }

  /**
   * Save a note as a Markdown file
   */
  async saveNote(note: Note, retryCount: number = 0): Promise<void> {
    const projectPath = path.join(this.workspacePath, 'Proyectos', note.projectId);
    await fs.ensureDir(path.join(projectPath, 'Páginas'));

    // Convert HTML content to Markdown
    const markdown = htmlToMarkdown(note.content);

    // Create frontmatter
    const frontmatter = {
      id: note.id,
      title: note.title,
      projectId: note.projectId,
      parentId: note.parentId,
      order: note.order,
      created: note.createdAt,
      modified: new Date().toISOString(),
      tags: note.tags || [],
      favorito: note.isFavorite || false,
      archivado: note.isArchived || false,
      marcador: note.isBookmarked || false,
      icon: note.icon || '',
      relatedLinks: note.relatedLinks || [],
      customProperties: note.customProperties || [],
      variables: note.variables || [],
      tocSettings: note.tocSettings || null,
    };

    // Create file content with frontmatter
    const fileContent = matter.stringify(markdown, frontmatter);

    // Get existing filename or generate new one
    const existingFileName = await this.getNoteFileName(note.projectId, note.id);
    let fileName: string;

    if (existingFileName) {
      // Use existing filename
      fileName = existingFileName;
    } else {
      // Generate new filename with suffix if needed
      fileName = await this.getUniqueFileName(projectPath, note.title);
    }

    const filePath = path.join(projectPath, 'Páginas', fileName);

    try {
      // Atomic write to prevent corruption
      await this.atomicWrite(filePath, fileContent);

      // Save metadata for quick lookup (id -> filename mapping)
      await this.saveNoteMetadata(note.projectId, note.id, fileName);
    } catch (error) {
      // Retry with exponential backoff (max 3 retries)
      if (retryCount < 3) {
        const delay = Math.pow(2, retryCount) * 1000; // 1s, 2s, 4s
        await new Promise((resolve) => setTimeout(resolve, delay));
        return this.saveNote(note, retryCount + 1);
      } else {
        // After 3 failed attempts, save emergency backup
        await this.saveEmergencyBackup(note);
        throw error;
      }
    }
  }

  /**
   * Get unique filename with suffix if needed
   */
  private async getUniqueFileName(projectPath: string, title: string): Promise<string> {
    const baseName = this.sanitizeFileName(title);
    const pagesPath = path.join(projectPath, 'Páginas');
    let fileName = `${baseName}.md`;
    let counter = 2;

    // Check if file exists and add suffix if needed
    while (await fs.pathExists(path.join(pagesPath, fileName))) {
      fileName = `${baseName} (${counter}).md`;
      counter++;
    }

    return fileName;
  }

  /**
   * Load a note from a Markdown file
   */
  async loadNote(projectId: string, noteId: string): Promise<Note | null> {
    // Get filename from metadata
    const fileName = await this.getNoteFileName(projectId, noteId);
    if (!fileName) {
      return null;
    }

    const filePath = path.join(
      this.workspacePath,
      'Proyectos',
      projectId,
      'Páginas',
      fileName
    );

    if (!(await fs.pathExists(filePath))) {
      return null;
    }

    const fileContent = await fs.readFile(filePath, 'utf-8');
    const { data, content } = matter(fileContent);

    // Convert Markdown to HTML for TipTap editor
    const htmlContent = markdownToHtml(content);

    return {
      id: data.id,
      title: data.title,
      content: htmlContent,
      projectId: data.projectId,
      parentId: data.parentId,
      order: data.order,
      createdAt: data.created,
      updatedAt: data.modified,
      tags: data.tags || [],
      isFavorite: data.favorito || false,
      isArchived: data.archivado || false,
      isBookmarked: data.marcador || false,
      icon: data.icon || '',
      relatedLinks: data.relatedLinks || [],
      customProperties: data.customProperties || [],
      variables: data.variables || [],
      tocSettings: data.tocSettings || null,
      comments: [],
    };
  }

  /**
   * Delete a note file
   */
  async deleteNote(projectId: string, noteId: string): Promise<void> {
    const fileName = await this.getNoteFileName(projectId, noteId);
    if (!fileName) {
      return;
    }

    const filePath = path.join(
      this.workspacePath,
      'Proyectos',
      projectId,
      'Páginas',
      fileName
    );

    if (await fs.pathExists(filePath)) {
      await fs.remove(filePath);
    }

    // Remove from metadata
    await this.removeNoteMetadata(projectId, noteId);
  }

  /**
   * Save project configuration
   */
  async saveProject(project: Project): Promise<void> {
    const projectPath = path.join(this.workspacePath, 'Proyectos', project.id);
    await fs.ensureDir(projectPath);

    // HU-065: Create Assets folder structure
    await fs.ensureDir(path.join(projectPath, 'Assets', 'images'));
    await fs.ensureDir(path.join(projectPath, 'Assets', 'videos'));
    await fs.ensureDir(path.join(projectPath, 'Assets', 'files'));

    const projectConfig = {
      ...project,
      updatedAt: new Date().toISOString(),
    };

    const configPath = path.join(projectPath, 'project.json');
    await fs.writeJson(configPath, projectConfig, { spaces: 2 });
  }

  /**
   * Load project configuration
   */
  async loadProject(projectId: string): Promise<Project | null> {
    const configPath = path.join(this.workspacePath, 'Proyectos', projectId, 'project.json');

    if (await fs.pathExists(configPath)) {
      return fs.readJson(configPath);
    }
    return null;
  }

  /**
   * List all projects
   */
  async listProjects(): Promise<Project[]> {
    const projectsPath = path.join(this.workspacePath, 'Proyectos');
    await fs.ensureDir(projectsPath);

    const projectDirs = await fs.readdir(projectsPath);
    const projects: Project[] = [];

    for (const dir of projectDirs) {
      const configPath = path.join(projectsPath, dir, 'project.json');
      if (await fs.pathExists(configPath)) {
        const project = await fs.readJson(configPath);
        projects.push(project);
      }
    }

    return projects.sort((a, b) => a.order - b.order);
  }

  /**
   * Delete a project
   */
  async deleteProject(projectId: string): Promise<void> {
    const projectPath = path.join(this.workspacePath, 'Proyectos', projectId);
    if (await fs.pathExists(projectPath)) {
      await fs.remove(projectPath);
    }
  }

  /**
   * List all notes in a project
   */
  async listNotes(projectId: string): Promise<Note[]> {
    const pagesPath = path.join(this.workspacePath, 'Proyectos', projectId, 'Páginas');

    if (!(await fs.pathExists(pagesPath))) {
      return [];
    }

    const files = await fs.readdir(pagesPath);
    const notes: Note[] = [];

    for (const file of files) {
      if (file.endsWith('.md')) {
        const filePath = path.join(pagesPath, file);
        const fileContent = await fs.readFile(filePath, 'utf-8');
        const { data } = matter(fileContent);

        if (data.id) {
          // Load full note
          const note = await this.loadNote(projectId, data.id);
          if (note) {
            notes.push(note);
          }
        }
      }
    }

    return notes.sort((a, b) => a.order - b.order);
  }

  /**
   * Watch a file for external changes
   */
  watchFile(filePath: string, callback: (event: string, path: string) => void): void {
    // Stop watching if already watching
    this.unwatchFile(filePath);

    const watcher = chokidar.watch(filePath, {
      persistent: true,
      ignoreInitial: true,
    });

    watcher.on('change', (changedPath) => {
      callback('change', changedPath);
    });

    watcher.on('unlink', (unlinkedPath) => {
      callback('unlink', unlinkedPath);
    });

    this.watchers.set(filePath, watcher);
    this.fileChangeCallbacks.set(filePath, callback);
  }

  /**
   * Stop watching a file
   */
  unwatchFile(filePath: string): void {
    const watcher = this.watchers.get(filePath);
    if (watcher) {
      watcher.close();
      this.watchers.delete(filePath);
      this.fileChangeCallbacks.delete(filePath);
    }
  }

  /**
   * Stop watching all files
   */
  unwatchAll(): void {
    for (const [filePath, watcher] of this.watchers.entries()) {
      watcher.close();
    }
    this.watchers.clear();
    this.fileChangeCallbacks.clear();
  }

  /**
   * Atomic write to prevent file corruption
   */
  private async atomicWrite(filePath: string, content: string): Promise<void> {
    const tempPath = `${filePath}.tmp`;
    await fs.writeFile(tempPath, content, 'utf-8');
    await fs.rename(tempPath, filePath);
  }

  /**
   * Sanitize filename to be safe for all operating systems
   */
  private sanitizeFileName(name: string): string {
    return name
      .replace(/[<>:"/\\|?*]/g, '') // Remove invalid characters
      .replace(/\s+/g, ' ') // Multiple spaces to single space
      .trim()
      .substring(0, 200); // Limit length
  }

  /**
   * Save note metadata (id -> filename mapping)
   */
  private async saveNoteMetadata(projectId: string, noteId: string, fileName: string): Promise<void> {
    const metadataPath = path.join(
      this.workspacePath,
      'Proyectos',
      projectId,
      '.metadata.json'
    );

    let metadata: Record<string, string> = {};
    if (await fs.pathExists(metadataPath)) {
      metadata = await fs.readJson(metadataPath);
    }

    metadata[noteId] = fileName;
    await fs.writeJson(metadataPath, metadata, { spaces: 2 });
  }

  /**
   * Get note filename from metadata
   */
  private async getNoteFileName(projectId: string, noteId: string): Promise<string | null> {
    const metadataPath = path.join(
      this.workspacePath,
      'Proyectos',
      projectId,
      '.metadata.json'
    );

    if (await fs.pathExists(metadataPath)) {
      const metadata = await fs.readJson(metadataPath);
      return metadata[noteId] || null;
    }

    return null;
  }

  /**
   * Remove note from metadata
   */
  private async removeNoteMetadata(projectId: string, noteId: string): Promise<void> {
    const metadataPath = path.join(
      this.workspacePath,
      'Proyectos',
      projectId,
      '.metadata.json'
    );

    if (await fs.pathExists(metadataPath)) {
      const metadata = await fs.readJson(metadataPath);
      delete metadata[noteId];
      await fs.writeJson(metadataPath, metadata, { spaces: 2 });
    }
  }

  /**
   * HU-078: Save application configuration to .bloc/app-config.json
   */
  async saveAppConfig(config: any): Promise<void> {
    const configPath = path.join(this.workspacePath, '.bloc', 'app-config.json');
    // Ensure .bloc directory exists before writing
    await fs.ensureDir(path.join(this.workspacePath, '.bloc'));
    await fs.writeJson(configPath, { ...config, lastModified: new Date().toISOString() }, { spaces: 2 });
  }

  /**
   * HU-078: Load application configuration from .bloc/app-config.json
   */
  async loadAppConfig(): Promise<any | null> {
    const configPath = path.join(this.workspacePath, '.bloc', 'app-config.json');
    if (await fs.pathExists(configPath)) {
      return fs.readJson(configPath);
    }
    return null;
  }

  /**
   * HU-079: Save custom templates to Templates/custom-templates.json
   */
  async saveTemplates(templates: any[]): Promise<void> {
    const templatesPath = path.join(this.workspacePath, 'Templates', 'custom-templates.json');
    await fs.ensureDir(path.join(this.workspacePath, 'Templates'));
    await fs.writeJson(
      templatesPath,
      {
        version: '1.0',
        lastModified: new Date().toISOString(),
        templates,
      },
      { spaces: 2 }
    );
  }

  /**
   * HU-079: Load custom templates from Templates/custom-templates.json
   */
  async loadTemplates(): Promise<any[]> {
    const templatesPath = path.join(this.workspacePath, 'Templates', 'custom-templates.json');
    if (await fs.pathExists(templatesPath)) {
      const data = await fs.readJson(templatesPath);
      return data.templates || [];
    }
    return [];
  }

  /**
   * HU-080: Save a page version to .versions/{noteId}/
   */
  async saveVersion(
    projectId: string,
    noteId: string,
    version: { id: string; content: string; timestamp: number; changeType: string; changeDescription?: string }
  ): Promise<void> {
    const versionsDir = path.join(
      this.workspacePath,
      'Proyectos',
      projectId,
      '.versions',
      noteId
    );
    await fs.ensureDir(versionsDir);

    // Save content to .md file
    const versionFile = path.join(versionsDir, `v${version.id}.md`);
    await fs.writeFile(versionFile, version.content, 'utf-8');

    // Save or update metadata
    const metadataFile = path.join(versionsDir, 'versions.json');
    let metadata: any[] = [];
    if (await fs.pathExists(metadataFile)) {
      const data = await fs.readJson(metadataFile);
      metadata = data.versions || [];
    }

    // Add new version metadata
    metadata.push({
      id: version.id,
      timestamp: version.timestamp,
      changeType: version.changeType,
      changeDescription: version.changeDescription,
      fileName: `v${version.id}.md`,
    });

    // Save metadata
    await fs.writeJson(
      metadataFile,
      {
        version: '1.0',
        noteId,
        projectId,
        versions: metadata,
      },
      { spaces: 2 }
    );
  }

  /**
   * HU-080: Load versions for a specific note
   */
  async loadVersions(projectId: string, noteId: string): Promise<any[]> {
    const versionsDir = path.join(
      this.workspacePath,
      'Proyectos',
      projectId,
      '.versions',
      noteId
    );

    if (!(await fs.pathExists(versionsDir))) {
      return [];
    }

    const metadataFile = path.join(versionsDir, 'versions.json');
    if (!(await fs.pathExists(metadataFile))) {
      return [];
    }

    const data = await fs.readJson(metadataFile);
    const metadata = data.versions || [];
    const versions: any[] = [];

    // Load content for each version
    for (const meta of metadata) {
      const versionFile = path.join(versionsDir, meta.fileName);
      if (await fs.pathExists(versionFile)) {
        const content = await fs.readFile(versionFile, 'utf-8');
        versions.push({
          id: meta.id,
          content,
          timestamp: meta.timestamp,
          changeType: meta.changeType,
          changeDescription: meta.changeDescription,
        });
      }
    }

    return versions;
  }

  /**
   * HU-080: Delete old versions, keeping only the last N versions
   */
  async deleteOldVersions(
    projectId: string,
    noteId: string,
    keepLast: number = 10
  ): Promise<void> {
    const versionsDir = path.join(
      this.workspacePath,
      'Proyectos',
      projectId,
      '.versions',
      noteId
    );

    if (!(await fs.pathExists(versionsDir))) {
      return;
    }

    const metadataFile = path.join(versionsDir, 'versions.json');
    if (!(await fs.pathExists(metadataFile))) {
      return;
    }

    const data = await fs.readJson(metadataFile);
    const metadata = data.versions || [];

    if (metadata.length <= keepLast) {
      return;
    }

    // Sort by timestamp (newest first)
    metadata.sort((a: any, b: any) => b.timestamp - a.timestamp);

    // Get versions to delete (oldest ones)
    const toDelete = metadata.slice(keepLast);

    // Delete version files
    for (const meta of toDelete) {
      const versionFile = path.join(versionsDir, meta.fileName);
      if (await fs.pathExists(versionFile)) {
        await fs.remove(versionFile);
      }
    }

    // Keep only the last N versions in metadata
    const keptVersions = metadata.slice(0, keepLast);

    // Update metadata file
    await fs.writeJson(
      metadataFile,
      {
        version: '1.0',
        noteId,
        projectId,
        versions: keptVersions,
      },
      { spaces: 2 }
    );
  }

  /**
   * HU-080: Delete all versions for a note (when note is deleted)
   */
  async deleteAllVersions(projectId: string, noteId: string): Promise<void> {
    const versionsDir = path.join(
      this.workspacePath,
      'Proyectos',
      projectId,
      '.versions',
      noteId
    );

    if (await fs.pathExists(versionsDir)) {
      await fs.remove(versionsDir);
    }
  }

  /**
   * HU-105: Create example project with sample pages
   */
  async createExampleProject(): Promise<void> {
    try {
      // Load example project template
      const templatePath = path.join(__dirname, 'templates', 'exampleProject.json');
      const template = await fs.readJson(templatePath);

      // Generate project ID
      const projectId = Date.now().toString();

      // Create project
      const project: Project = {
        id: projectId,
        name: template.project.name,
        description: template.project.description,
        color: '#6366f1',
        icon: '📚',
        order: 0,
        isArchived: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        noteCount: template.notes.length,
      };

      await this.saveProject(project);

      // Create notes
      for (let i = 0; i < template.notes.length; i++) {
        const noteTemplate = template.notes[i];
        const noteId = `${Date.now()}-${i}`;

        const note: Note = {
          id: noteId,
          title: noteTemplate.title,
          content: noteTemplate.content,
          projectId: projectId,
          parentId: null,
          order: i,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          tags: noteTemplate.tags || [],
          isFavorite: false,
          isArchived: false,
          isBookmarked: false,
          icon: '📄',
          relatedLinks: [],
        };

        await this.saveNote(note);

        // Small delay to ensure unique IDs
        await new Promise(resolve => setTimeout(resolve, 10));
      }

      console.log('Example project created successfully');
    } catch (error) {
      console.error('Error creating example project:', error);
      throw error;
    }
  }
}
