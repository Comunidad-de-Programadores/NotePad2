// Settings type definitions for HU-035 to HU-038

export type Theme = 'light' | 'dark' | 'system'
export type AccentColor =
  | 'blue'
  | 'purple'
  | 'green'
  | 'orange'
  | 'pink'
  | 'red'
  | 'teal'
  | 'yellow'
export type EditorFont = 'sans' | 'serif' | 'mono'
export type FontSize = 14 | 16 | 18 | 20
export type PageWidth = 'normal' | 'wide' | 'full'
export type LineHeight = 'compact' | 'normal' | 'relaxed'

// Keyboard shortcut definition
export interface KeyboardShortcut {
  id: string
  category: 'navigation' | 'editing' | 'formatting' | 'blocks' | 'variables'
  action: string
  key: string
  modifiers: ('ctrl' | 'cmd' | 'shift' | 'alt')[]
  isCustomizable: boolean
  description: string
}

// Appearance settings (HU-036)
export interface AppearanceSettings {
  theme: Theme
  accentColor: AccentColor
  editorFont: EditorFont
  fontSize: FontSize
  pageWidth: PageWidth
  lineHeight: LineHeight
  showLineNumbers: boolean
}

// Backup settings (HU-038)
export interface BackupSettings {
  autoBackup: boolean
  backupFrequency: 'daily' | 'weekly' | 'monthly'
  backupLocation: string
  lastBackupDate: Date | null
}

// Data statistics (HU-038)
export interface DataStatistics {
  projectCount: number
  pageCount: number
  blockCount: number
  imageCount: number
  videoCount: number
  variableCount: number
  storageUsedMB: number
}

// Donation settings (HU-039, HU-040)
export interface DonationSettings {
  showDonationButton: boolean
  neverShowDonationModal: boolean
  lastDonationPromptDate: Date | null
}

// Asset management settings (HU-099)
export interface AssetSettings {
  compressImagesAutomatically: boolean
  compressionQuality: number // 50-100, default 85
  resizeLargeImages: boolean // >2000px
}

// Complete settings state
export interface Settings {
  appearance: AppearanceSettings
  language: string
  region: string
  keyboardShortcuts: Record<string, KeyboardShortcut>
  backup: BackupSettings
  donation: DonationSettings
  assets: AssetSettings
}

// Default settings
export const DEFAULT_APPEARANCE_SETTINGS: AppearanceSettings = {
  theme: 'system',
  accentColor: 'blue',
  editorFont: 'sans',
  fontSize: 16,
  pageWidth: 'normal',
  lineHeight: 'normal',
  showLineNumbers: false,
}

export const DEFAULT_BACKUP_SETTINGS: BackupSettings = {
  autoBackup: false,
  backupFrequency: 'weekly',
  backupLocation: './backups',
  lastBackupDate: null,
}

export const DEFAULT_DONATION_SETTINGS: DonationSettings = {
  showDonationButton: true,
  neverShowDonationModal: false,
  lastDonationPromptDate: null,
}

export const DEFAULT_ASSET_SETTINGS: AssetSettings = {
  compressImagesAutomatically: true,
  compressionQuality: 85,
  resizeLargeImages: true,
}

// Default keyboard shortcuts (HU-037)
export const DEFAULT_KEYBOARD_SHORTCUTS: Record<string, KeyboardShortcut> = {
  // Navigation
  'new-project': {
    id: 'new-project',
    category: 'navigation',
    action: 'New Project',
    key: 'N',
    modifiers: ['ctrl', 'shift'],
    isCustomizable: true,
    description: 'Create a new project',
  },
  'new-page': {
    id: 'new-page',
    category: 'navigation',
    action: 'New Page',
    key: 'N',
    modifiers: ['ctrl'],
    isCustomizable: true,
    description: 'Create a new page',
  },
  'command-palette': {
    id: 'command-palette',
    category: 'navigation',
    action: 'Command Palette',
    key: 'K',
    modifiers: ['ctrl'],
    isCustomizable: true,
    description: 'Open command palette',
  },
  search: {
    id: 'search',
    category: 'navigation',
    action: 'Search',
    key: 'F',
    modifiers: ['ctrl'],
    isCustomizable: true,
    description: 'Open search panel',
  },
  settings: {
    id: 'settings',
    category: 'navigation',
    action: 'Settings',
    key: ',',
    modifiers: ['ctrl'],
    isCustomizable: true,
    description: 'Open settings',
  },

  // Editing
  undo: {
    id: 'undo',
    category: 'editing',
    action: 'Undo',
    key: 'Z',
    modifiers: ['ctrl'],
    isCustomizable: false,
    description: 'Undo last action',
  },
  redo: {
    id: 'redo',
    category: 'editing',
    action: 'Redo',
    key: 'Y',
    modifiers: ['ctrl'],
    isCustomizable: false,
    description: 'Redo last action',
  },
  copy: {
    id: 'copy',
    category: 'editing',
    action: 'Copy',
    key: 'C',
    modifiers: ['ctrl'],
    isCustomizable: false,
    description: 'Copy selection',
  },
  cut: {
    id: 'cut',
    category: 'editing',
    action: 'Cut',
    key: 'X',
    modifiers: ['ctrl'],
    isCustomizable: false,
    description: 'Cut selection',
  },
  paste: {
    id: 'paste',
    category: 'editing',
    action: 'Paste',
    key: 'V',
    modifiers: ['ctrl'],
    isCustomizable: false,
    description: 'Paste from clipboard',
  },

  // Formatting
  bold: {
    id: 'bold',
    category: 'formatting',
    action: 'Bold',
    key: 'B',
    modifiers: ['ctrl'],
    isCustomizable: false,
    description: 'Toggle bold',
  },
  italic: {
    id: 'italic',
    category: 'formatting',
    action: 'Italic',
    key: 'I',
    modifiers: ['ctrl'],
    isCustomizable: false,
    description: 'Toggle italic',
  },
  underline: {
    id: 'underline',
    category: 'formatting',
    action: 'Underline',
    key: 'U',
    modifiers: ['ctrl'],
    isCustomizable: false,
    description: 'Toggle underline',
  },
  strikethrough: {
    id: 'strikethrough',
    category: 'formatting',
    action: 'Strikethrough',
    key: 'S',
    modifiers: ['ctrl', 'shift'],
    isCustomizable: true,
    description: 'Toggle strikethrough',
  },
  code: {
    id: 'code',
    category: 'formatting',
    action: 'Inline Code',
    key: 'E',
    modifiers: ['ctrl'],
    isCustomizable: true,
    description: 'Toggle inline code',
  },
  link: {
    id: 'link',
    category: 'formatting',
    action: 'Insert Link',
    key: 'K',
    modifiers: ['ctrl', 'shift'],
    isCustomizable: true,
    description: 'Insert or edit link',
  },

  // Blocks
  'heading-1': {
    id: 'heading-1',
    category: 'blocks',
    action: 'Heading 1',
    key: '1',
    modifiers: ['ctrl', 'alt'],
    isCustomizable: true,
    description: 'Toggle heading 1',
  },
  'heading-2': {
    id: 'heading-2',
    category: 'blocks',
    action: 'Heading 2',
    key: '2',
    modifiers: ['ctrl', 'alt'],
    isCustomizable: true,
    description: 'Toggle heading 2',
  },
  'heading-3': {
    id: 'heading-3',
    category: 'blocks',
    action: 'Heading 3',
    key: '3',
    modifiers: ['ctrl', 'alt'],
    isCustomizable: true,
    description: 'Toggle heading 3',
  },
  'ordered-list': {
    id: 'ordered-list',
    category: 'blocks',
    action: 'Ordered List',
    key: '7',
    modifiers: ['ctrl', 'shift'],
    isCustomizable: true,
    description: 'Toggle ordered list',
  },
  'bullet-list': {
    id: 'bullet-list',
    category: 'blocks',
    action: 'Bullet List',
    key: '8',
    modifiers: ['ctrl', 'shift'],
    isCustomizable: true,
    description: 'Toggle bullet list',
  },
  'task-list': {
    id: 'task-list',
    category: 'blocks',
    action: 'Task List',
    key: '9',
    modifiers: ['ctrl', 'shift'],
    isCustomizable: true,
    description: 'Toggle task list',
  },
  'code-block': {
    id: 'code-block',
    category: 'blocks',
    action: 'Code Block',
    key: 'C',
    modifiers: ['ctrl', 'shift'],
    isCustomizable: true,
    description: 'Insert code block',
  },
  'toggle-block': {
    id: 'toggle-block',
    category: 'blocks',
    action: 'Toggle Block',
    key: 'T',
    modifiers: ['ctrl', 'alt'],
    isCustomizable: true,
    description: 'Insert toggle block',
  },

  // Variables
  'variables-panel': {
    id: 'variables-panel',
    category: 'variables',
    action: 'Variables Panel',
    key: 'V',
    modifiers: ['ctrl', 'shift'],
    isCustomizable: true,
    description: 'Toggle variables panel',
  },
}

// Export format types
export type ExportFormat = 'json' | 'markdown' | 'html' | 'pdf'

// Accent color values
export const ACCENT_COLORS: Record<AccentColor, string> = {
  blue: '#3b82f6',
  purple: '#a855f7',
  green: '#22c55e',
  orange: '#f97316',
  pink: '#ec4899',
  red: '#ef4444',
  teal: '#14b8a6',
  yellow: '#eab308',
}

// Font families
export const EDITOR_FONTS: Record<EditorFont, string> = {
  sans: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  serif: 'Georgia, "Times New Roman", serif',
  mono: '"JetBrains Mono", Consolas, "Courier New", monospace',
}

// Page width values
export const PAGE_WIDTHS: Record<PageWidth, number> = {
  normal: 680,
  wide: 980,
  full: 0, // 0 means 100%
}

// Line height values
export const LINE_HEIGHTS: Record<LineHeight, number> = {
  compact: 1.4,
  normal: 1.6,
  relaxed: 1.8,
}
