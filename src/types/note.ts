export interface CustomProperty {
  id: string
  name: string
  type: 'text' | 'number' | 'date' | 'select'
  value: string | number | Date | null
  visible: boolean
  options?: string[] // For select type
}

// HU-041: Table of Contents types
export interface HeadingEntry {
  id: string
  level: 1 | 2 | 3 | 4 | 5 | 6
  text: string
  anchor: string
}

export interface TocSettings {
  enabled: boolean
  maxLevel: 1 | 2 | 3 // 1 = only H1, 2 = H1-H2, 3 = H1-H3
  style: 'list' | 'numbered' | 'minimal'
  position: 'top' | 'sidebar'
}

// HU-042: Version History types
export interface PageVersion {
  id: string
  content: string
  timestamp: number
  changeType: 'auto' | 'manual' | 'before-destructive'
  changeDescription?: string
}

export interface ContentDiff {
  type: 'added' | 'removed' | 'unchanged'
  value: string
}

// HU-047: Comments and Annotations types
export interface Comment {
  id: string
  content: string // Rich text content of the comment
  quotedText: string // The text that was selected when creating the comment
  from: number // Position in the document (start)
  to: number // Position in the document (end)
  createdAt: number // Timestamp
  updatedAt?: number // Timestamp
  resolved: boolean // Whether the comment is resolved
  author?: string // For future multi-user support
}

export interface Note {
  id: string
  title: string
  content: string
  projectId: string
  parentId: string | null // For hierarchical pages (null = root level)
  order: number // For ordering pages within a parent/project
  createdAt: Date
  updatedAt: Date
  tags: string[]
  isFavorite: boolean
  isArchived: boolean
  isBookmarked?: boolean // Bookmark flag for HU-049
  icon: string // Emoji icon for the page
  relatedLinks: string[] // Array of note IDs that are related
  customProperties: CustomProperty[] // Extensible metadata
  variables?: import('./variable').Variable[] // Variables for HU-028 to HU-031
  versions?: PageVersion[] // Version history for HU-042
  tocSettings?: TocSettings // Table of Contents settings for HU-041
  comments?: Comment[] // Comments and annotations for HU-047
}

export interface Project {
  id: string
  name: string
  description: string
  color: string
  icon: string
  order: number // For ordering projects in sidebar
  isArchived: boolean // For archiving projects
  createdAt: Date
  updatedAt: Date
  noteCount: number
  gitConfig?: import('./git').GitProjectConfig // HU-072: Git project configuration
  storageSize?: number // HU-098: Storage size in bytes (calculated on demand)
  variables?: import('./variable').Variable[] // HU-101: Global variables for the project
}

export interface Tag {
  id: string
  name: string
  color: string
}

export type SortOption = 'createdAt' | 'updatedAt' | 'title'
export type ViewMode = 'grid' | 'list'

export type PageTemplate = 'blank' | 'table-of-contents' | 'meeting' | 'tasks' | 'daily-journal' | 'project-plan' | 'documentation' | 'bug-report'

// HU-045: Custom Page Templates
export interface CustomPageTemplate {
  id: string
  name: string
  description: string
  icon: string
  content: string
  isBuiltIn: boolean // Built-in templates cannot be deleted
  category?: 'general' | 'meeting' | 'planning' | 'documentation' | 'development'
  customProperties?: CustomProperty[] // Default properties for this template
  createdAt: Date
  updatedAt: Date
}

// Template export format for sharing
export interface TemplateExport {
  version: string
  exportedAt: number
  templates: CustomPageTemplate[]
}
