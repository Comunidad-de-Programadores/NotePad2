/**
 * HU-072: Git Project Configuration Utilities
 * Utilities for managing Git project-specific configuration
 */

import type { GitProjectConfig, GitIgnoreTemplate, GitIgnoreTemplateContent } from '@/types/git';

/**
 * Default Git project configuration
 */
export const DEFAULT_GIT_CONFIG: GitProjectConfig = {
  userIdentity: {
    name: '',
    email: '',
    useGlobal: true,
  },
  autoCommit: {
    enabled: false,
    triggers: {
      afterSave: false,
      interval: undefined,
      onClose: false,
    },
    messageTemplate: 'Auto-save: {timestamp}',
  },
  ignorePatterns: [],
  hooks: {
    preCommit: [],
    postCommit: [],
  },
  protectedBranches: [],
};

/**
 * .gitignore templates for different use cases
 */
export const GITIGNORE_TEMPLATES: GitIgnoreTemplateContent[] = [
  {
    name: 'Bloc de Notas Default',
    content: `# Bloc de Notas Default
# System files
.DS_Store
Thumbs.db
desktop.ini

# Temporary files
*.tmp
*.temp
~$*

# Editor files
.vscode/
.idea/
*.swp
*.swo

# Node modules (if any)
node_modules/

# Build outputs
dist/
build/
`,
  },
  {
    name: 'Obsidian Compatible',
    content: `# Obsidian Compatible
# System files
.DS_Store
Thumbs.db

# Obsidian workspace
.obsidian/workspace
.obsidian/workspace.json
.obsidian/cache

# Trash
.trash/

# Plugins (keep config)
.obsidian/plugins/*/data.json

# Temporary files
*.tmp
`,
  },
  {
    name: 'Notion Export',
    content: `# Notion Export
# System files
.DS_Store
Thumbs.db

# Notion export artifacts
*.csv
*.zip

# Image exports (optional)
# Uncomment if you want to ignore images
# **/*.png
# **/*.jpg
# **/*.jpeg

# Temporary files
*.tmp
`,
  },
  {
    name: 'Media Heavy',
    content: `# Media Heavy (Ignores large media files)
# System files
.DS_Store
Thumbs.db

# Video files
*.mp4
*.mov
*.avi
*.mkv
*.webm

# Audio files
*.mp3
*.wav
*.flac

# Large images
*.psd
*.ai

# Asset folders
Assets/videos/
Assets/large-images/

# Temporary files
*.tmp
`,
  },
  {
    name: 'Custom',
    content: `# Custom .gitignore
# Add your custom patterns here

`,
  },
];

/**
 * Get .gitignore template content by name
 */
export function getGitIgnoreTemplate(templateName: GitIgnoreTemplate): string {
  const template = GITIGNORE_TEMPLATES.find((t) => t.name === templateName);
  return template?.content || '';
}

/**
 * Validate branch name format
 */
export function isValidBranchName(name: string): boolean {
  // Git branch name rules:
  // - Cannot start or end with a slash
  // - Cannot contain consecutive slashes
  // - Cannot contain special characters like ~, ^, :, ?, *, [, \
  // - Cannot be empty
  const invalidChars = /[~^:?*[\\\s]/;
  const consecutiveSlashes = /\/\//;
  const startsOrEndsWithSlash = /^\/|\/$/;

  if (!name || name.length === 0) return false;
  if (invalidChars.test(name)) return false;
  if (consecutiveSlashes.test(name)) return false;
  if (startsOrEndsWithSlash.test(name)) return false;

  return true;
}

/**
 * Format auto-commit message template with timestamp
 */
export function formatAutoCommitMessage(template: string): string {
  const timestamp = new Date().toISOString();
  const dateStr = new Date().toLocaleString();

  return template
    .replace('{timestamp}', dateStr)
    .replace('{iso}', timestamp)
    .replace('{date}', new Date().toLocaleDateString())
    .replace('{time}', new Date().toLocaleTimeString());
}

/**
 * Validate email format
 */
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Export Git configuration as JSON
 */
export function exportGitConfig(config: GitProjectConfig): string {
  const exportData = {
    version: '1.0.0',
    config,
    exportedAt: new Date().toISOString(),
  };
  return JSON.stringify(exportData, null, 2);
}

/**
 * Import Git configuration from JSON
 */
export function importGitConfig(jsonString: string): GitProjectConfig | null {
  try {
    const data = JSON.parse(jsonString);
    if (!data.config) return null;

    // Validate structure
    const config = data.config as GitProjectConfig;
    if (!config.userIdentity || !config.autoCommit) return null;

    return config;
  } catch (error) {
    console.error('Failed to import Git config:', error);
    return null;
  }
}

/**
 * Merge partial config with defaults
 */
export function mergeWithDefaults(
  partial: Partial<GitProjectConfig>
): GitProjectConfig {
  return {
    userIdentity: {
      ...DEFAULT_GIT_CONFIG.userIdentity,
      ...partial.userIdentity,
    },
    autoCommit: {
      ...DEFAULT_GIT_CONFIG.autoCommit,
      ...partial.autoCommit,
      triggers: {
        ...DEFAULT_GIT_CONFIG.autoCommit.triggers,
        ...partial.autoCommit?.triggers,
      },
    },
    ignorePatterns: partial.ignorePatterns || DEFAULT_GIT_CONFIG.ignorePatterns,
    hooks: {
      ...DEFAULT_GIT_CONFIG.hooks,
      ...partial.hooks,
    },
    protectedBranches: partial.protectedBranches || DEFAULT_GIT_CONFIG.protectedBranches,
  };
}
