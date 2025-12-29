/**
 * Analytics types for BlocNotas2
 * Module 23: Analytics and Metrics
 */

export interface WritingSession {
  id: string
  startTime: string
  endTime?: string
  duration: number // milliseconds
  wordsAdded: number
  wordsDeleted: number
  editsCount: number
  projectId: string
  noteId?: string
}

export interface DailyStats {
  date: string // YYYY-MM-DD
  wordsWritten: number
  pagesCreated: number
  pagesEdited: number
  sessionsCount: number
  totalTime: number // milliseconds
}

export interface PageStats {
  noteId: string
  projectId: string
  wordCount: number
  characterCount: number
  readingTime: number // minutes
  editCount: number
  lastEdited: string
  createdAt: string
}

export interface SearchQuery {
  query: string
  timestamp: string
  resultsCount: number
  projectId: string
  noteId?: string
  options: {
    caseSensitive: boolean
    wholeWord: boolean
    useRegex: boolean
  }
}

export interface FeatureUsage {
  feature: string
  count: number
  lastUsed: string
}

export interface AnalyticsData {
  // Writing statistics
  totalWords: number
  totalPagesCreated: number
  currentStreak: number
  longestStreak: number
  lastWritingDate: string

  // Time-based data
  dailyStats: Record<string, DailyStats> // key: YYYY-MM-DD
  sessions: WritingSession[]

  // Page analytics
  pageStats: Record<string, PageStats> // key: noteId

  // Search analytics
  searchHistory: SearchQuery[]
  topSearchTerms: Record<string, number>

  // Feature usage
  featureUsage: Record<string, FeatureUsage>
  mostEditedPages: Array<{ noteId: string; projectId: string; editCount: number }>
  mostUsedTags: Record<string, number>

  // Block usage
  blockUsage: Record<string, number>
}

export interface AnalyticsSettings {
  enabled: boolean
  trackSearches: boolean
  trackFeatureUsage: boolean
  trackWritingTime: boolean
  showPageAnalytics: boolean
  retentionDays: number // How long to keep analytics data
}

export const defaultAnalyticsSettings: AnalyticsSettings = {
  enabled: true,
  trackSearches: true,
  trackFeatureUsage: true,
  trackWritingTime: true,
  showPageAnalytics: true,
  retentionDays: 365,
}

export const defaultAnalyticsData: AnalyticsData = {
  totalWords: 0,
  totalPagesCreated: 0,
  currentStreak: 0,
  longestStreak: 0,
  lastWritingDate: '',
  dailyStats: {},
  sessions: [],
  pageStats: {},
  searchHistory: [],
  topSearchTerms: {},
  featureUsage: {},
  mostEditedPages: [],
  mostUsedTags: {},
  blockUsage: {},
}

// Event types for tracking
export type AnalyticsEvent =
  | { type: 'page_created'; projectId: string; noteId: string }
  | { type: 'page_edited'; projectId: string; noteId: string; wordsAdded: number; wordsDeleted: number }
  | { type: 'page_deleted'; projectId: string; noteId: string }
  | { type: 'search_performed'; query: string; resultsCount: number; projectId: string; noteId?: string; options: any }
  | { type: 'feature_used'; feature: string }
  | { type: 'block_inserted'; blockType: string }
  | { type: 'session_started'; sessionId: string; projectId: string; noteId?: string }
  | { type: 'session_ended'; sessionId: string; duration: number; wordsAdded: number }
  | { type: 'tag_used'; tag: string }
