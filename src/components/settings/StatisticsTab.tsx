/**
 * Statistics Tab Component
 * HU-102: Writing Statistics Dashboard
 * Module 23: Analytics and Metrics
 */

import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAnalyticsStore } from '@/store/useAnalyticsStore'
import { useNotesStore } from '@/store/useNotesStore'
import { XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts'
import { Download, TrendingUp, FileText, Flame, Clock, Hash, Edit3, Search } from 'lucide-react'
import { Button } from '@/components/ui/Button'

export function StatisticsTab() {
  const { t } = useTranslation()
  const { analyticsData, analyticsSettings, loadAnalytics, exportToCSV } = useAnalyticsStore()
  const { projects, notes } = useNotesStore()
  const [isExporting, setIsExporting] = useState(false)

  useEffect(() => {
    // Load analytics data when component mounts
    loadAnalytics()
  }, [loadAnalytics])

  // Prepare chart data for last 30 days
  const chartData = (() => {
    const last30Days: { date: string; words: number; pages: number }[] = []
    const today = new Date()

    for (let i = 29; i >= 0; i--) {
      const date = new Date(today)
      date.setDate(date.getDate() - i)
      const dateStr = date.toISOString().split('T')[0]

      const dayStats = analyticsData.dailyStats[dateStr]
      last30Days.push({
        date: dateStr.slice(5), // MM-DD format
        words: dayStats?.wordsWritten || 0,
        pages: dayStats?.pagesEdited || 0,
      })
    }

    return last30Days
  })()

  // Calculate average time per session
  const avgSessionTime = (() => {
    if (analyticsData.sessions.length === 0) return 0
    const totalTime = analyticsData.sessions.reduce((acc, session) => acc + session.duration, 0)
    return Math.round(totalTime / analyticsData.sessions.length / 60000) // Convert to minutes
  })()

  // Get most edited pages with project and note names
  const mostEditedPages = analyticsData.mostEditedPages.map((page) => {
    const project = projects.find((p) => p.id === page.projectId)
    const note = notes.find((n) => n.id === page.noteId)
    return {
      ...page,
      projectName: project?.name || 'Unknown Project',
      noteName: note?.title || 'Unknown Page',
    }
  }).slice(0, 5) // Top 5

  // Get most used tags
  const mostUsedTagsList = Object.entries(analyticsData.mostUsedTags)
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10) // Top 10

  // HU-104: Get top search terms
  const topSearchTerms = Object.entries(analyticsData.topSearchTerms)
    .map(([query, count]) => ({ query, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10) // Top 10

  // HU-104: Get searches with no results
  const searchesWithNoResults = analyticsData.searchHistory
    .filter((search) => search.resultsCount === 0)
    .reduce((acc, search) => {
      const existing = acc.find((s) => s.query.toLowerCase() === search.query.toLowerCase())
      if (existing) {
        existing.count += 1
      } else {
        acc.push({ query: search.query, count: 1 })
      }
      return acc
    }, [] as { query: string; count: number }[])
    .sort((a, b) => b.count - a.count)
    .slice(0, 5) // Top 5

  const handleExportCSV = async () => {
    setIsExporting(true)
    try {
      const csv = await exportToCSV()
      if (csv) {
        // Create download link
        const blob = new Blob([csv], { type: 'text/csv' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `writing-statistics-${new Date().toISOString().split('T')[0]}.csv`
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        URL.revokeObjectURL(url)
      }
    } catch (error) {
      console.error('Error exporting CSV:', error)
    } finally {
      setIsExporting(false)
    }
  }

  if (!analyticsSettings.enabled) {
    return (
      <div className="text-center py-12">
        <p className="text-text-secondary mb-4">Analytics are disabled</p>
        <p className="text-sm text-text-tertiary">Enable analytics in settings to track your writing statistics</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-text-primary">{t('settings.statistics.title', 'Writing Statistics')}</h3>
          <p className="text-sm text-text-secondary">{t('settings.statistics.description', 'Track your writing productivity')}</p>
        </div>
        <Button
          onClick={handleExportCSV}
          disabled={isExporting}
          className="flex items-center gap-2"
        >
          <Download className="w-4 h-4" />
          {isExporting ? 'Exporting...' : 'Export CSV'}
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Words */}
        <div className="bg-surface rounded-lg p-4 border border-border">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-blue-500" />
            </div>
            <div className="flex-1">
              <p className="text-sm text-text-secondary">Total Words</p>
              <p className="text-2xl font-bold text-text-primary">{analyticsData.totalWords.toLocaleString()}</p>
            </div>
          </div>
        </div>

        {/* Total Pages */}
        <div className="bg-surface rounded-lg p-4 border border-border">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-lg bg-green-500/10 flex items-center justify-center">
              <FileText className="w-5 h-5 text-green-500" />
            </div>
            <div className="flex-1">
              <p className="text-sm text-text-secondary">Pages Created</p>
              <p className="text-2xl font-bold text-text-primary">{analyticsData.totalPagesCreated.toLocaleString()}</p>
            </div>
          </div>
        </div>

        {/* Current Streak */}
        <div className="bg-surface rounded-lg p-4 border border-border">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-lg bg-orange-500/10 flex items-center justify-center">
              <Flame className="w-5 h-5 text-orange-500" />
            </div>
            <div className="flex-1">
              <p className="text-sm text-text-secondary">Current Streak</p>
              <p className="text-2xl font-bold text-text-primary">{analyticsData.currentStreak} {analyticsData.currentStreak === 1 ? 'day' : 'days'}</p>
            </div>
          </div>
        </div>

        {/* Avg Session Time */}
        <div className="bg-surface rounded-lg p-4 border border-border">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-lg bg-purple-500/10 flex items-center justify-center">
              <Clock className="w-5 h-5 text-purple-500" />
            </div>
            <div className="flex-1">
              <p className="text-sm text-text-secondary">Avg Session Time</p>
              <p className="text-2xl font-bold text-text-primary">{avgSessionTime} min</p>
            </div>
          </div>
        </div>
      </div>

      {/* Words per Day Chart */}
      <div className="bg-surface rounded-lg p-6 border border-border">
        <h4 className="text-base font-semibold text-text-primary mb-4">Words per Day (Last 30 Days)</h4>
        <ResponsiveContainer width="100%" height={250}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="date" stroke="hsl(var(--text-secondary))" style={{ fontSize: '12px' }} />
            <YAxis stroke="hsl(var(--text-secondary))" style={{ fontSize: '12px' }} />
            <Tooltip
              contentStyle={{
                backgroundColor: 'hsl(var(--surface))',
                border: '1px solid hsl(var(--border))',
                borderRadius: '0.5rem',
                color: 'hsl(var(--text-primary))',
              }}
            />
            <Line type="monotone" dataKey="words" stroke="hsl(var(--accent))" strokeWidth={2} dot={{ r: 3 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Two Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Most Edited Pages */}
        <div className="bg-surface rounded-lg p-6 border border-border">
          <div className="flex items-center gap-2 mb-4">
            <Edit3 className="w-5 h-5 text-accent" />
            <h4 className="text-base font-semibold text-text-primary">Most Edited Pages</h4>
          </div>
          <div className="space-y-3">
            {mostEditedPages.length > 0 ? (
              mostEditedPages.map((page) => (
                <div key={`${page.projectId}:${page.noteId}`} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-text-primary truncate">{page.noteName}</p>
                    <p className="text-xs text-text-tertiary truncate">{page.projectName}</p>
                  </div>
                  <span className="text-sm font-semibold text-accent ml-2">{page.editCount} edits</span>
                </div>
              ))
            ) : (
              <p className="text-sm text-text-tertiary text-center py-4">No pages edited yet</p>
            )}
          </div>
        </div>

        {/* Most Used Tags */}
        <div className="bg-surface rounded-lg p-6 border border-border">
          <div className="flex items-center gap-2 mb-4">
            <Hash className="w-5 h-5 text-accent" />
            <h4 className="text-base font-semibold text-text-primary">Most Used Tags</h4>
          </div>
          <div className="space-y-2">
            {mostUsedTagsList.length > 0 ? (
              mostUsedTagsList.map((item) => (
                <div key={item.tag} className="flex items-center justify-between py-2">
                  <span className="text-sm text-text-primary">#{item.tag}</span>
                  <div className="flex items-center gap-2">
                    <div className="w-24 h-2 bg-surface-dark rounded-full overflow-hidden">
                      <div
                        className="h-full bg-accent rounded-full"
                        style={{
                          width: `${(item.count / mostUsedTagsList[0].count) * 100}%`,
                        }}
                      />
                    </div>
                    <span className="text-sm font-medium text-text-secondary w-8 text-right">{item.count}</span>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-text-tertiary text-center py-4">No tags used yet</p>
            )}
          </div>
        </div>
      </div>

      {/* HU-104: Search Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Search Terms */}
        <div className="bg-surface rounded-lg p-6 border border-border">
          <div className="flex items-center gap-2 mb-4">
            <Search className="w-5 h-5 text-accent" />
            <h4 className="text-base font-semibold text-text-primary">Top Search Terms</h4>
          </div>
          <div className="space-y-2">
            {topSearchTerms.length > 0 ? (
              topSearchTerms.map((item) => (
                <div key={item.query} className="flex items-center justify-between py-2">
                  <span className="text-sm text-text-primary truncate flex-1">{item.query}</span>
                  <div className="flex items-center gap-2">
                    <div className="w-24 h-2 bg-surface-dark rounded-full overflow-hidden">
                      <div
                        className="h-full bg-accent rounded-full"
                        style={{
                          width: `${(item.count / topSearchTerms[0].count) * 100}%`,
                        }}
                      />
                    </div>
                    <span className="text-sm font-medium text-text-secondary w-8 text-right">{item.count}</span>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-text-tertiary text-center py-4">No searches yet</p>
            )}
          </div>
        </div>

        {/* Searches with No Results */}
        <div className="bg-surface rounded-lg p-6 border border-border">
          <div className="flex items-center gap-2 mb-4">
            <Search className="w-5 h-5 text-orange-500" />
            <h4 className="text-base font-semibold text-text-primary">Searches with No Results</h4>
          </div>
          <div className="space-y-2">
            {searchesWithNoResults.length > 0 ? (
              searchesWithNoResults.map((item) => (
                <div key={item.query} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                  <span className="text-sm text-text-primary truncate flex-1">{item.query}</span>
                  <span className="text-sm text-text-secondary ml-2">{item.count} {item.count === 1 ? 'time' : 'times'}</span>
                </div>
              ))
            ) : (
              <p className="text-sm text-text-tertiary text-center py-4">All searches found results</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
