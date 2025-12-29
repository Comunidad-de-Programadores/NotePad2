/**
 * Analytics Service - Main Process
 * Handles analytics data persistence and retrieval
 * Module 23: Analytics and Metrics
 */

import fs from 'fs-extra'
import path from 'path'

export interface AnalyticsData {
  totalWords: number
  totalPagesCreated: number
  currentStreak: number
  longestStreak: number
  lastWritingDate: string
  dailyStats: Record<string, any>
  sessions: any[]
  pageStats: Record<string, any>
  searchHistory: any[]
  topSearchTerms: Record<string, number>
  featureUsage: Record<string, any>
  mostEditedPages: Array<{ noteId: string; projectId: string; editCount: number }>
  mostUsedTags: Record<string, number>
  blockUsage: Record<string, number>
}

export interface AnalyticsSettings {
  enabled: boolean
  trackSearches: boolean
  trackFeatureUsage: boolean
  trackWritingTime: boolean
  showPageAnalytics: boolean
  retentionDays: number
}

class AnalyticsService {
  private workspacePath: string | null = null
  private analyticsPath: string | null = null
  private settingsPath: string | null = null

  setWorkspacePath(workspacePath: string) {
    this.workspacePath = workspacePath
    this.analyticsPath = path.join(workspacePath, '.bloc', 'analytics.json')
    this.settingsPath = path.join(workspacePath, '.bloc', 'analytics-settings.json')
  }

  async initializeAnalytics(): Promise<void> {
    if (!this.analyticsPath) {
      throw new Error('Workspace path not set')
    }

    const defaultData: AnalyticsData = {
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

    const defaultSettings: AnalyticsSettings = {
      enabled: true,
      trackSearches: true,
      trackFeatureUsage: true,
      trackWritingTime: true,
      showPageAnalytics: true,
      retentionDays: 365,
    }

    // Create analytics file if it doesn't exist
    if (!(await fs.pathExists(this.analyticsPath))) {
      await fs.writeJson(this.analyticsPath, defaultData, { spaces: 2 })
    }

    // Create settings file if it doesn't exist
    if (this.settingsPath && !(await fs.pathExists(this.settingsPath))) {
      await fs.writeJson(this.settingsPath, defaultSettings, { spaces: 2 })
    }
  }

  async loadAnalytics(): Promise<AnalyticsData> {
    if (!this.analyticsPath) {
      throw new Error('Workspace path not set')
    }

    try {
      const data = await fs.readJson(this.analyticsPath)
      return data
    } catch (error) {
      console.error('Error loading analytics:', error)
      // Return default data if file doesn't exist or is corrupted
      const defaultData: AnalyticsData = {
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
      return defaultData
    }
  }

  async saveAnalytics(data: AnalyticsData): Promise<void> {
    if (!this.analyticsPath) {
      throw new Error('Workspace path not set')
    }

    try {
      await fs.writeJson(this.analyticsPath, data, { spaces: 2 })
    } catch (error) {
      console.error('Error saving analytics:', error)
      throw error
    }
  }

  async loadSettings(): Promise<AnalyticsSettings> {
    if (!this.settingsPath) {
      throw new Error('Workspace path not set')
    }

    try {
      const settings = await fs.readJson(this.settingsPath)
      return settings
    } catch (error) {
      // Return default settings if file doesn't exist
      const defaultSettings: AnalyticsSettings = {
        enabled: true,
        trackSearches: true,
        trackFeatureUsage: true,
        trackWritingTime: true,
        showPageAnalytics: true,
        retentionDays: 365,
      }
      return defaultSettings
    }
  }

  async saveSettings(settings: AnalyticsSettings): Promise<void> {
    if (!this.settingsPath) {
      throw new Error('Workspace path not set')
    }

    try {
      await fs.writeJson(this.settingsPath, settings, { spaces: 2 })
    } catch (error) {
      console.error('Error saving analytics settings:', error)
      throw error
    }
  }

  // Helper methods for analytics operations

  async trackPageEdit(
    projectId: string,
    noteId: string,
    wordsAdded: number,
    wordsDeleted: number,
  ): Promise<void> {
    // Skip if workspace is not set
    if (!this.workspacePath || !this.analyticsPath) {
      return
    }

    const data = await this.loadAnalytics()
    const today = new Date().toISOString().split('T')[0]

    // Update daily stats
    if (!data.dailyStats[today]) {
      data.dailyStats[today] = {
        date: today,
        wordsWritten: 0,
        pagesCreated: 0,
        pagesEdited: 0,
        sessionsCount: 0,
        totalTime: 0,
      }
    }
    data.dailyStats[today].wordsWritten += wordsAdded
    data.dailyStats[today].pagesEdited += 1

    // Update total words
    data.totalWords += wordsAdded

    // Update page stats
    const pageKey = `${projectId}:${noteId}`
    if (!data.pageStats[pageKey]) {
      data.pageStats[pageKey] = {
        noteId,
        projectId,
        wordCount: 0,
        characterCount: 0,
        readingTime: 0,
        editCount: 0,
        lastEdited: new Date().toISOString(),
        createdAt: new Date().toISOString(),
      }
    }
    data.pageStats[pageKey].editCount += 1
    data.pageStats[pageKey].lastEdited = new Date().toISOString()

    // Update last writing date and streaks
    data.lastWritingDate = today
    this.updateStreak(data, today)

    // Update most edited pages
    this.updateMostEditedPages(data, projectId, noteId)

    await this.saveAnalytics(data)
  }

  async trackPageCreated(projectId: string, noteId: string): Promise<void> {
    // Skip if workspace is not set
    if (!this.workspacePath || !this.analyticsPath) {
      return
    }

    const data = await this.loadAnalytics()
    const today = new Date().toISOString().split('T')[0]

    // Update daily stats
    if (!data.dailyStats[today]) {
      data.dailyStats[today] = {
        date: today,
        wordsWritten: 0,
        pagesCreated: 0,
        pagesEdited: 0,
        sessionsCount: 0,
        totalTime: 0,
      }
    }
    data.dailyStats[today].pagesCreated += 1

    // Update total pages created
    data.totalPagesCreated += 1

    // Create page stats entry
    const pageKey = `${projectId}:${noteId}`
    data.pageStats[pageKey] = {
      noteId,
      projectId,
      wordCount: 0,
      characterCount: 0,
      readingTime: 0,
      editCount: 0,
      lastEdited: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    }

    await this.saveAnalytics(data)
  }

  async trackSearch(query: string, resultsCount: number, projectId: string, noteId?: string): Promise<void> {
    // Skip if workspace is not set
    if (!this.workspacePath || !this.analyticsPath) {
      return
    }

    const data = await this.loadAnalytics()

    // Add to search history
    data.searchHistory.push({
      query,
      timestamp: new Date().toISOString(),
      resultsCount,
      projectId,
      noteId,
      options: {
        caseSensitive: false,
        wholeWord: false,
        useRegex: false,
      },
    })

    // Keep only last 1000 searches
    if (data.searchHistory.length > 1000) {
      data.searchHistory = data.searchHistory.slice(-1000)
    }

    // Update top search terms
    const normalizedQuery = query.toLowerCase().trim()
    if (normalizedQuery) {
      data.topSearchTerms[normalizedQuery] = (data.topSearchTerms[normalizedQuery] || 0) + 1
    }

    await this.saveAnalytics(data)
  }

  async trackFeatureUsage(feature: string): Promise<void> {
    // Skip if workspace is not set
    if (!this.workspacePath || !this.analyticsPath) {
      return
    }

    const data = await this.loadAnalytics()

    if (!data.featureUsage[feature]) {
      data.featureUsage[feature] = {
        feature,
        count: 0,
        lastUsed: new Date().toISOString(),
      }
    }

    data.featureUsage[feature].count += 1
    data.featureUsage[feature].lastUsed = new Date().toISOString()

    await this.saveAnalytics(data)
  }

  async trackBlockUsage(blockType: string): Promise<void> {
    // Skip if workspace is not set
    if (!this.workspacePath || !this.analyticsPath) {
      return
    }

    const data = await this.loadAnalytics()
    data.blockUsage[blockType] = (data.blockUsage[blockType] || 0) + 1
    await this.saveAnalytics(data)
  }

  async trackTag(tag: string): Promise<void> {
    // Skip if workspace is not set
    if (!this.workspacePath || !this.analyticsPath) {
      return
    }

    const data = await this.loadAnalytics()
    data.mostUsedTags[tag] = (data.mostUsedTags[tag] || 0) + 1
    await this.saveAnalytics(data)
  }

  async updatePageStats(projectId: string, noteId: string, wordCount: number, characterCount: number): Promise<void> {
    // Skip if workspace is not set
    if (!this.workspacePath || !this.analyticsPath) {
      return
    }

    const data = await this.loadAnalytics()
    const pageKey = `${projectId}:${noteId}`

    if (!data.pageStats[pageKey]) {
      data.pageStats[pageKey] = {
        noteId,
        projectId,
        wordCount: 0,
        characterCount: 0,
        readingTime: 0,
        editCount: 0,
        lastEdited: new Date().toISOString(),
        createdAt: new Date().toISOString(),
      }
    }

    data.pageStats[pageKey].wordCount = wordCount
    data.pageStats[pageKey].characterCount = characterCount
    data.pageStats[pageKey].readingTime = Math.ceil(wordCount / 200) // 200 words per minute
    data.pageStats[pageKey].lastEdited = new Date().toISOString()

    await this.saveAnalytics(data)
  }

  async exportToCSV(): Promise<string> {
    const data = await this.loadAnalytics()

    // Convert daily stats to CSV
    let csv = 'Date,Words Written,Pages Created,Pages Edited,Sessions,Total Time (minutes)\n'

    Object.values(data.dailyStats).forEach((day: any) => {
      const timeMinutes = Math.round(day.totalTime / 60000)
      csv += `${day.date},${day.wordsWritten},${day.pagesCreated},${day.pagesEdited},${day.sessionsCount},${timeMinutes}\n`
    })

    return csv
  }

  // Private helper methods

  private updateStreak(data: AnalyticsData, today: string): void {
    const todayDate = new Date(today)
    const lastDate = data.lastWritingDate ? new Date(data.lastWritingDate) : null

    if (!lastDate) {
      data.currentStreak = 1
    } else {
      const diffTime = todayDate.getTime() - lastDate.getTime()
      const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24))

      if (diffDays === 0) {
        // Same day, streak continues
      } else if (diffDays === 1) {
        // Consecutive day
        data.currentStreak += 1
      } else {
        // Streak broken
        data.currentStreak = 1
      }
    }

    // Update longest streak
    if (data.currentStreak > data.longestStreak) {
      data.longestStreak = data.currentStreak
    }
  }

  private updateMostEditedPages(data: AnalyticsData, projectId: string, noteId: string): void {
    const pageKey = `${projectId}:${noteId}`
    const editCount = data.pageStats[pageKey]?.editCount || 0

    // Remove old entry if exists
    data.mostEditedPages = data.mostEditedPages.filter(
      (p) => !(p.projectId === projectId && p.noteId === noteId)
    )

    // Add new entry
    data.mostEditedPages.push({ noteId, projectId, editCount })

    // Sort by edit count descending and keep top 10
    data.mostEditedPages.sort((a, b) => b.editCount - a.editCount)
    data.mostEditedPages = data.mostEditedPages.slice(0, 10)
  }
}

export default new AnalyticsService()
