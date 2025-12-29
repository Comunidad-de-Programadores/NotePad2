/**
 * Analytics Store
 * Manages analytics data and settings state
 * Module 23: Analytics and Metrics
 */

import { create } from 'zustand'
import type { AnalyticsData, AnalyticsSettings } from '../types/analytics'
import { defaultAnalyticsData, defaultAnalyticsSettings } from '../types/analytics'

interface AnalyticsStore {
  // Data
  analyticsData: AnalyticsData
  analyticsSettings: AnalyticsSettings
  isLoading: boolean
  error: string | null

  // Current session tracking
  currentSessionId: string | null
  sessionStartTime: number | null
  lastWordCount: number

  // Actions
  loadAnalytics: () => Promise<void>
  saveAnalytics: () => Promise<void>
  loadSettings: () => Promise<void>
  saveSettings: (settings: AnalyticsSettings) => Promise<void>

  // Tracking actions
  trackPageEdit: (projectId: string, noteId: string, wordCount: number) => Promise<void>
  trackPageCreated: (projectId: string, noteId: string) => Promise<void>
  trackSearch: (query: string, resultsCount: number, projectId: string, noteId?: string) => Promise<void>
  trackFeature: (feature: string) => Promise<void>
  trackBlock: (blockType: string) => Promise<void>
  trackTag: (tag: string) => Promise<void>
  updatePageStats: (projectId: string, noteId: string, wordCount: number, characterCount: number) => Promise<void>

  // Session management
  startSession: (projectId: string, noteId?: string) => void
  endSession: () => Promise<void>

  // Export
  exportToCSV: () => Promise<string | null>

  // Reset
  resetAnalytics: () => void
}

export const useAnalyticsStore = create<AnalyticsStore>((set, get) => ({
  // Initial state
  analyticsData: defaultAnalyticsData,
  analyticsSettings: defaultAnalyticsSettings,
  isLoading: false,
  error: null,
  currentSessionId: null,
  sessionStartTime: null,
  lastWordCount: 0,

  // Load analytics data from filesystem
  loadAnalytics: async () => {
    set({ isLoading: true, error: null })
    try {
      const result = await window.electronAPI?.analytics.load()
      if (result && result.success && result.data) {
        set({ analyticsData: result.data, isLoading: false })
      } else {
        set({ error: result?.error || 'Failed to load analytics', isLoading: false })
      }
    } catch (error) {
      console.error('Error loading analytics:', error)
      set({ error: (error as Error).message, isLoading: false })
    }
  },

  // Save analytics data to filesystem
  saveAnalytics: async () => {
    const { analyticsData } = get()
    try {
      const result = await window.electronAPI?.analytics.save(analyticsData)
      if (result && !result.success) {
        console.error('Failed to save analytics:', result.error)
      }
    } catch (error) {
      console.error('Error saving analytics:', error)
    }
  },

  // Load analytics settings
  loadSettings: async () => {
    try {
      const result = await window.electronAPI?.analytics.loadSettings()
      if (result && result.success && result.settings) {
        set({ analyticsSettings: result.settings })
      }
    } catch (error) {
      console.error('Error loading analytics settings:', error)
    }
  },

  // Save analytics settings
  saveSettings: async (settings: AnalyticsSettings) => {
    try {
      const result = await window.electronAPI?.analytics.saveSettings(settings)
      if (result && result.success) {
        set({ analyticsSettings: settings })
      } else {
        console.error('Failed to save analytics settings:', result?.error)
      }
    } catch (error) {
      console.error('Error saving analytics settings:', error)
    }
  },

  // Track page edit
  trackPageEdit: async (projectId: string, noteId: string, wordCount: number) => {
    const { analyticsSettings, lastWordCount } = get()
    if (!analyticsSettings.enabled) return

    const wordsAdded = Math.max(0, wordCount - lastWordCount)
    const wordsDeleted = Math.max(0, lastWordCount - wordCount)

    try {
      await window.electronAPI?.analytics.trackPageEdit(projectId, noteId, wordsAdded, wordsDeleted)
      set({ lastWordCount: wordCount })
      // Reload analytics data to get updated stats
      await get().loadAnalytics()
    } catch (error) {
      console.error('Error tracking page edit:', error)
    }
  },

  // Track page created
  trackPageCreated: async (projectId: string, noteId: string) => {
    const { analyticsSettings } = get()
    if (!analyticsSettings.enabled) return

    try {
      await window.electronAPI?.analytics.trackPageCreated(projectId, noteId)
      await get().loadAnalytics()
    } catch (error) {
      console.error('Error tracking page created:', error)
    }
  },

  // Track search
  trackSearch: async (query: string, resultsCount: number, projectId: string, noteId?: string) => {
    const { analyticsSettings } = get()
    if (!analyticsSettings.enabled || !analyticsSettings.trackSearches) return

    try {
      await window.electronAPI?.analytics.trackSearch(query, resultsCount, projectId, noteId)
      await get().loadAnalytics()
    } catch (error) {
      console.error('Error tracking search:', error)
    }
  },

  // Track feature usage
  trackFeature: async (feature: string) => {
    const { analyticsSettings } = get()
    if (!analyticsSettings.enabled || !analyticsSettings.trackFeatureUsage) return

    try {
      await window.electronAPI?.analytics.trackFeature(feature)
      await get().loadAnalytics()
    } catch (error) {
      console.error('Error tracking feature:', error)
    }
  },

  // Track block usage
  trackBlock: async (blockType: string) => {
    const { analyticsSettings } = get()
    if (!analyticsSettings.enabled || !analyticsSettings.trackFeatureUsage) return

    try {
      await window.electronAPI?.analytics.trackBlock(blockType)
      await get().loadAnalytics()
    } catch (error) {
      console.error('Error tracking block:', error)
    }
  },

  // Track tag usage
  trackTag: async (tag: string) => {
    const { analyticsSettings } = get()
    if (!analyticsSettings.enabled) return

    try {
      await window.electronAPI?.analytics.trackTag(tag)
      await get().loadAnalytics()
    } catch (error) {
      console.error('Error tracking tag:', error)
    }
  },

  // Update page stats (word count, character count, reading time)
  updatePageStats: async (projectId: string, noteId: string, wordCount: number, characterCount: number) => {
    const { analyticsSettings } = get()
    if (!analyticsSettings.enabled || !analyticsSettings.showPageAnalytics) return

    try {
      await window.electronAPI?.analytics.updatePageStats(projectId, noteId, wordCount, characterCount)
      set({ lastWordCount: wordCount })
    } catch (error) {
      console.error('Error updating page stats:', error)
    }
  },

  // Start writing session
  startSession: () => {
    const { analyticsSettings } = get()
    if (!analyticsSettings.enabled || !analyticsSettings.trackWritingTime) return

    const sessionId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
    set({
      currentSessionId: sessionId,
      sessionStartTime: Date.now(),
    })
  },

  // End writing session
  endSession: async () => {
    const { currentSessionId, sessionStartTime, analyticsSettings } = get()
    if (!currentSessionId || !sessionStartTime || !analyticsSettings.trackWritingTime) return
    set({
      currentSessionId: null,
      sessionStartTime: null,
    })
  },

  // Export analytics to CSV
  exportToCSV: async () => {
    try {
      const result = await window.electronAPI?.analytics.exportCSV()
      if (result && result.success && result.csv) {
        return result.csv
      } else {
        console.error('Failed to export analytics:', result?.error)
        return null
      }
    } catch (error) {
      console.error('Error exporting analytics:', error)
      return null
    }
  },

  // Reset analytics
  resetAnalytics: () => {
    set({
      analyticsData: defaultAnalyticsData,
      isLoading: false,
      error: null,
      currentSessionId: null,
      sessionStartTime: null,
      lastWordCount: 0,
    })
  },
}))
