import fs from 'fs-extra';
import path from 'path';
import crypto from 'crypto';
import sharp from 'sharp';

export interface Asset {
  id: string;
  originalName: string;
  storedName: string;
  path: string;
  relativePath: string;
  type: 'image' | 'video' | 'audio' | 'file';
  size: number;
  mimeType: string;
  addedAt: Date;
  usedIn: string[]; // noteIds that reference this asset
}

export interface CopyAssetOptions {
  shouldCompress?: boolean;
  compressionQuality?: 'high' | 'medium' | 'low';
}

export class AssetManager {
  private workspacePath: string;

  constructor(workspacePath: string) {
    this.workspacePath = workspacePath;
  }

  /**
   * Sanitize filename to remove special characters
   */
  private sanitizeFileName(fileName: string): string {
    return fileName
      .replace(/[^a-zA-Z0-9._-]/g, '-') // Replace special chars with dash
      .replace(/--+/g, '-') // Replace multiple dashes with single dash
      .replace(/^-+|-+$/g, ''); // Remove leading/trailing dashes
  }

  /**
   * Generate timestamp-based filename
   * Format: YYYYMMDD-HHMMSS-original-name.ext
   */
  private generateTimestampedName(originalName: string): string {
    const now = new Date();
    const timestamp = now.toISOString()
      .replace(/[-:]/g, '')
      .replace(/T/, '-')
      .replace(/\..+/, '')
      .slice(0, 15); // YYYYMMDDHHMMSS

    const ext = path.extname(originalName);
    const baseName = path.basename(originalName, ext);
    const sanitizedBase = this.sanitizeFileName(baseName);

    return `${timestamp}-${sanitizedBase}${ext}`;
  }

  /**
   * Ensure unique filename by adding suffix if file exists
   */
  private async ensureUniqueFileName(targetPath: string, fileName: string): Promise<string> {
    const ext = path.extname(fileName);
    const baseName = path.basename(fileName, ext);
    let uniqueName = fileName;
    let counter = 2;

    while (await fs.pathExists(path.join(targetPath, uniqueName))) {
      uniqueName = `${baseName}-${counter}${ext}`;
      counter++;
    }

    return uniqueName;
  }

  /**
   * Determine asset type based on mime type
   */
  private getAssetType(mimeType: string): 'image' | 'video' | 'audio' | 'file' {
    if (mimeType.startsWith('image/')) return 'image';
    if (mimeType.startsWith('video/')) return 'video';
    if (mimeType.startsWith('audio/')) return 'audio';
    return 'file';
  }

  /**
   * Get asset folder based on type
   */
  private getAssetFolder(type: 'image' | 'video' | 'audio' | 'file'): string {
    switch (type) {
      case 'image':
        return 'images';
      case 'video':
        return 'videos';
      case 'audio':
      case 'file':
        return 'files';
    }
  }

  /**
   * Copy asset to workspace
   * HU-065: Copy file with timestamp naming
   */
  async copyToWorkspace(
    sourcePath: string,
    projectId: string,
    mimeType: string,
    options: CopyAssetOptions = {}
  ): Promise<Asset> {
    const type = this.getAssetType(mimeType);
    const assetFolder = this.getAssetFolder(type);

    const projectPath = path.join(this.workspacePath, 'Proyectos', projectId);
    const assetsPath = path.join(projectPath, 'Assets', assetFolder);

    // Ensure assets directory exists
    await fs.ensureDir(assetsPath);

    // Get file stats
    const stats = await fs.stat(sourcePath);
    const originalName = path.basename(sourcePath);

    // Generate timestamped name
    const timestampedName = this.generateTimestampedName(originalName);
    const uniqueName = await this.ensureUniqueFileName(assetsPath, timestampedName);
    const targetPath = path.join(assetsPath, uniqueName);

    // Copy file
    await fs.copyFile(sourcePath, targetPath);

    // HU-099: Implement image compression if needed
    if (type === 'image' && options.shouldCompress) {
      const qualityMap = { high: 85, medium: 70, low: 50 };
      const quality = qualityMap[options.compressionQuality || 'high'];
      await this.compressImage(targetPath, quality, true);
    }

    // Create relative path for markdown
    const relativePath = `../Assets/${assetFolder}/${uniqueName}`;

    const asset: Asset = {
      id: crypto.randomUUID(),
      originalName,
      storedName: uniqueName,
      path: targetPath,
      relativePath,
      type,
      size: stats.size,
      mimeType,
      addedAt: new Date(),
      usedIn: []
    };

    return asset;
  }

  /**
   * Find orphaned assets (assets not referenced in any note)
   * HU-065: Cleanup of unused assets
   */
  async findOrphanedAssets(projectId: string): Promise<Asset[]> {
    const projectPath = path.join(this.workspacePath, 'Proyectos', projectId);
    const assetsPath = path.join(projectPath, 'Assets');

    if (!await fs.pathExists(assetsPath)) {
      return [];
    }

    // Get all asset files
    const allAssets: Asset[] = [];
    for (const folder of ['images', 'videos', 'files']) {
      const folderPath = path.join(assetsPath, folder);
      if (await fs.pathExists(folderPath)) {
        const files = await fs.readdir(folderPath);
        for (const file of files) {
          const filePath = path.join(folderPath, file);
          const stats = await fs.stat(filePath);

          if (stats.isFile()) {
            const type = folder === 'images' ? 'image' : folder === 'videos' ? 'video' : 'file';
            allAssets.push({
              id: crypto.randomUUID(),
              originalName: file,
              storedName: file,
              path: filePath,
              relativePath: `../Assets/${folder}/${file}`,
              type,
              size: stats.size,
              mimeType: '', // We don't have mime type from file system
              addedAt: stats.birthtime,
              usedIn: []
            });
          }
        }
      }
    }

    // Get all markdown files and scan for asset references
    const pagesPath = path.join(projectPath, 'Páginas');
    if (!await fs.pathExists(pagesPath)) {
      return allAssets; // All assets are orphaned if no pages exist
    }

    const markdownFiles = await fs.readdir(pagesPath);
    const referencedAssets = new Set<string>();

    for (const file of markdownFiles) {
      if (file.endsWith('.md')) {
        const content = await fs.readFile(path.join(pagesPath, file), 'utf-8');

        // Find all asset references in markdown
        // Matches: ![alt](../Assets/images/file.png) and <img src="../Assets/...">
        const imageRegex = /!\[.*?\]\((\.\.\/Assets\/[^)]+)\)|<img[^>]+src="(\.\.\/Assets\/[^"]+)"/g;
        const videoRegex = /<video[^>]+src="(\.\.\/Assets\/[^"]+)"/g;

        let match;
        while ((match = imageRegex.exec(content)) !== null) {
          const assetPath = match[1] || match[2];
          if (assetPath) {
            const fileName = path.basename(assetPath);
            referencedAssets.add(fileName);
          }
        }

        while ((match = videoRegex.exec(content)) !== null) {
          const assetPath = match[1];
          if (assetPath) {
            const fileName = path.basename(assetPath);
            referencedAssets.add(fileName);
          }
        }
      }
    }

    // Filter orphaned assets
    return allAssets.filter(asset => !referencedAssets.has(asset.storedName));
  }

  /**
   * Delete assets
   */
  async deleteAssets(assetPaths: string[]): Promise<void> {
    for (const assetPath of assetPaths) {
      if (await fs.pathExists(assetPath)) {
        await fs.remove(assetPath);
      }
    }
  }

  /**
   * Move assets to archived folder instead of deleting
   */
  async archiveAssets(projectId: string, assetPaths: string[]): Promise<void> {
    const projectPath = path.join(this.workspacePath, 'Proyectos', projectId);
    const archivedPath = path.join(projectPath, 'Assets', 'Archivados');
    await fs.ensureDir(archivedPath);

    for (const assetPath of assetPaths) {
      if (await fs.pathExists(assetPath)) {
        const fileName = path.basename(assetPath);
        const targetPath = path.join(archivedPath, fileName);
        await fs.move(assetPath, targetPath, { overwrite: true });
      }
    }
  }

  /**
   * Get total size of assets in a project
   */
  async getProjectAssetsSize(projectId: string): Promise<number> {
    const projectPath = path.join(this.workspacePath, 'Proyectos', projectId);
    const assetsPath = path.join(projectPath, 'Assets');

    if (!await fs.pathExists(assetsPath)) {
      return 0;
    }

    let totalSize = 0;

    const calculateDirSize = async (dirPath: string): Promise<number> => {
      let size = 0;
      const items = await fs.readdir(dirPath);

      for (const item of items) {
        const itemPath = path.join(dirPath, item);
        const stats = await fs.stat(itemPath);

        if (stats.isDirectory()) {
          size += await calculateDirSize(itemPath);
        } else {
          size += stats.size;
        }
      }

      return size;
    };

    totalSize = await calculateDirSize(assetsPath);
    return totalSize;
  }

  /**
   * HU-099: Compress image using sharp library
   */
  async compressImage(
    imagePath: string,
    quality: number = 85,
    resizeLargeImages: boolean = true
  ): Promise<void> {
    try {
      const image = sharp(imagePath);
      const metadata = await image.metadata();

      // Resize if image is too large (max 2000px)
      if (resizeLargeImages && (metadata.width && metadata.width > 2000 || metadata.height && metadata.height > 2000)) {
        image.resize(2000, 2000, { fit: 'inside', withoutEnlargement: true });
      }

      // Create temporary output path
      const tempPath = imagePath + '.tmp';

      // Compress based on format
      if (metadata.format === 'jpeg' || metadata.format === 'jpg') {
        await image.jpeg({ quality }).toFile(tempPath);
      } else if (metadata.format === 'png') {
        await image.png({ compressionLevel: Math.floor((100 - quality) / 12.5) }).toFile(tempPath);
      } else if (metadata.format === 'webp') {
        await image.webp({ quality }).toFile(tempPath);
      } else {
        // Format not supported for compression, return without compressing
        return;
      }

      // Replace original with compressed version
      await fs.move(tempPath, imagePath, { overwrite: true });
    } catch (error) {
      console.error('Error compressing image:', error);
      // If compression fails, continue without it
    }
  }
}
