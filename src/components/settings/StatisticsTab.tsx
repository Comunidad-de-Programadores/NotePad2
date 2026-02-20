/**
 * Statistics Tab Component
 * HU-102: Writing Statistics Dashboard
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
    loadAnalytics()
  }, [loadAnalytics])

  // Últimos 30 días
  const chartData = (() => {
    const last30Days: { date: string; words: number; pages: number }[] = []
    const today = new Date()
    for (let i = 29; i >= 0; i--) {
      const date = new Date(today)
      date.setDate(date.getDate() - i)
      const dateStr = date.toISOString().split('T')[0]
      const dayStats = analyticsData.dailyStats[dateStr]
      last30Days.push({
        date: dateStr.slice(5),
        words: dayStats?.wordsWritten || 0,
        pages: dayStats?.pagesEdited || 0,
      })
    }
    return last30Days
  })()

  const avgSessionTime = (() => {
    if (analyticsData.sessions.length === 0) return 0
    const totalTime = analyticsData.sessions.reduce((acc, session) => acc + session.duration, 0)
    return Math.round(totalTime / analyticsData.sessions.length / 60000)
  })()

  const mostEditedPages = analyticsData.mostEditedPages
    .map((page) => {
      const project = projects.find((p) => p.id === page.projectId)
      const note = notes.find((n) => n.id === page.noteId)
      return {
        ...page,
        projectName: project?.name || t('settings.statistics.unknownProject'),
        noteName: note?.title || t('settings.statistics.unknownPage'),
      }
    })
    .slice(0, 5)

  const mostUsedTagsList = Object.entries(analyticsData.mostUsedTags)
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10)

  const topSearchTerms = Object.entries(analyticsData.topSearchTerms)
    .map(([query, count]) => ({ query, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10)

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
    .slice(0, 5)

  const handleExportCSV = async () => {
    setIsExporting(true)
    try {
      const csv = await exportToCSV()
      if (csv) {
        const blob = new Blob([csv], { type: 'text/csv' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `estadisticas-${new Date().toISOString().split('T')[0]}.csv`
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        URL.revokeObjectURL(url)
      }
    } catch (error) {
      console.error('Error al exportar CSV:', error)
    } finally {
      setIsExporting(false)
    }
  }

  if (!analyticsSettings.enabled) {
    return (
      <div className="text-center py-16">
        <div
          className="w-16 h-16 rounded-2xl mx-auto mb-4 flex items-center justify-center"
          style={{ backgroundColor: 'var(--color-surface)' }}
        >
          <TrendingUp className="w-8 h-8" style={{ color: 'var(--color-text-secondary)' }} />
        </div>
        <p className="font-medium mb-1" style={{ color: 'var(--color-text-primary)' }}>
          {t('settings.statistics.disabled')}
        </p>
        <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
          {t('settings.statistics.disabledDesc')}
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold" style={{ color: 'var(--color-text-primary)' }}>
            {t('settings.statistics.title')}
          </h3>
          <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
            {t('settings.statistics.description')}
          </p>
        </div>
        <Button onClick={handleExportCSV} disabled={isExporting} className="flex items-center gap-2">
          <Download className="w-4 h-4" />
          {isExporting ? t('settings.statistics.exporting') : t('settings.statistics.exportCsv')}
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Words */}
        <div className="rounded-xl p-4 border" style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-border)' }}>
          <div className="flex items-center gap-3 mb-1">
            <div className="w-9 h-9 rounded-xl bg-blue-500/10 flex items-center justify-center">
              <TrendingUp className="w-4.5 h-4.5 text-blue-500" />
            </div>
            <p className="text-xs font-medium" style={{ color: 'var(--color-text-secondary)' }}>
              {t('settings.statistics.totalWords')}
            </p>
          </div>
          <p className="text-2xl font-bold mt-2" style={{ color: 'var(--color-text-primary)' }}>
            {analyticsData.totalWords.toLocaleString()}
          </p>
        </div>

        {/* Pages Created */}
        <div className="rounded-xl p-4 border" style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-border)' }}>
          <div className="flex items-center gap-3 mb-1">
            <div className="w-9 h-9 rounded-xl bg-green-500/10 flex items-center justify-center">
              <FileText className="w-4.5 h-4.5 text-green-500" />
            </div>
            <p className="text-xs font-medium" style={{ color: 'var(--color-text-secondary)' }}>
              {t('settings.statistics.pagesCreated')}
            </p>
          </div>
          <p className="text-2xl font-bold mt-2" style={{ color: 'var(--color-text-primary)' }}>
            {analyticsData.totalPagesCreated.toLocaleString()}
          </p>
        </div>

        {/* Current Streak */}
        <div className="rounded-xl p-4 border" style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-border)' }}>
          <div className="flex items-center gap-3 mb-1">
            <div className="w-9 h-9 rounded-xl bg-orange-500/10 flex items-center justify-center">
              <Flame className="w-4.5 h-4.5 text-orange-500" />
            </div>
            <p className="text-xs font-medium" style={{ color: 'var(--color-text-secondary)' }}>
              {t('settings.statistics.currentStreak')}
            </p>
          </div>
          <p className="text-2xl font-bold mt-2" style={{ color: 'var(--color-text-primary)' }}>
            {analyticsData.currentStreak}{' '}
            <span className="text-base font-normal" style={{ color: 'var(--color-text-secondary)' }}>
              {analyticsData.currentStreak === 1
                ? t('settings.statistics.day')
                : t('settings.statistics.days')}
            </span>
          </p>
        </div>

        {/* Avg Session Time */}
        <div className="rounded-xl p-4 border" style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-border)' }}>
          <div className="flex items-center gap-3 mb-1">
            <div className="w-9 h-9 rounded-xl bg-purple-500/10 flex items-center justify-center">
              <Clock className="w-4.5 h-4.5 text-purple-500" />
            </div>
            <p className="text-xs font-medium" style={{ color: 'var(--color-text-secondary)' }}>
              {t('settings.statistics.avgSessionTime')}
            </p>
          </div>
          <p className="text-2xl font-bold mt-2" style={{ color: 'var(--color-text-primary)' }}>
            {avgSessionTime}{' '}
            <span className="text-base font-normal" style={{ color: 'var(--color-text-secondary)' }}>
              {t('settings.statistics.min')}
            </span>
          </p>
        </div>
      </div>

      {/* Chart */}
      <div className="rounded-xl p-6 border" style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-border)' }}>
        <h4 className="text-base font-semibold mb-4" style={{ color: 'var(--color-text-primary)' }}>
          {t('settings.statistics.wordsPerDay')}
        </h4>
        <ResponsiveContainer width="100%" height={220}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
            <XAxis dataKey="date" stroke="var(--color-text-secondary)" style={{ fontSize: '11px' }} />
            <YAxis stroke="var(--color-text-secondary)" style={{ fontSize: '11px' }} />
            <Tooltip
              contentStyle={{
                backgroundColor: 'var(--color-background)',
                border: '1px solid var(--color-border)',
                borderRadius: '0.75rem',
                color: 'var(--color-text-primary)',
                boxShadow: '0 4px 16px rgba(0,0,0,0.1)',
              }}
            />
            <Line
              type="monotone"
              dataKey="words"
              stroke="var(--color-accent)"
              strokeWidth={2}
              dot={{ r: 2.5, fill: 'var(--color-accent)' }}
              activeDot={{ r: 4 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Two columns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Most Edited Pages */}
        <div className="rounded-xl p-6 border" style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-border)' }}>
          <div className="flex items-center gap-2 mb-4">
            <Edit3 className="w-4 h-4" style={{ color: 'var(--color-accent)' }} />
            <h4 className="text-sm font-semibold" style={{ color: 'var(--color-text-primary)' }}>
              {t('settings.statistics.mostEditedPages')}
            </h4>
          </div>
          <div className="space-y-3">
            {mostEditedPages.length > 0 ? (
              mostEditedPages.map((page) => (
                <div
                  key={`${page.projectId}:${page.noteId}`}
                  className="flex items-center justify-between py-1.5 border-b last:border-0"
                  style={{ borderColor: 'var(--color-border)' }}
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate" style={{ color: 'var(--color-text-primary)' }}>
                      {page.noteName}
                    </p>
                    <p className="text-xs truncate" style={{ color: 'var(--color-text-secondary)' }}>
                      {page.projectName}
                    </p>
                  </div>
                  <span className="text-sm font-semibold ml-3" style={{ color: 'var(--color-accent)' }}>
                    {page.editCount} {t('settings.statistics.edits')}
                  </span>
                </div>
              ))
            ) : (
              <p className="text-sm text-center py-4" style={{ color: 'var(--color-text-secondary)' }}>
                {t('settings.statistics.noPagesEdited')}
              </p>
            )}
          </div>
        </div>

        {/* Most Used Tags */}
        <div className="rounded-xl p-6 border" style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-border)' }}>
          <div className="flex items-center gap-2 mb-4">
            <Hash className="w-4 h-4" style={{ color: 'var(--color-accent)' }} />
            <h4 className="text-sm font-semibold" style={{ color: 'var(--color-text-primary)' }}>
              {t('settings.statistics.mostUsedTags')}
            </h4>
          </div>
          <div className="space-y-2">
            {mostUsedTagsList.length > 0 ? (
              mostUsedTagsList.map((item) => (
                <div key={item.tag} className="flex items-center justify-between py-1">
                  <span className="text-sm" style={{ color: 'var(--color-text-primary)' }}>
                    #{item.tag}
                  </span>
                  <div className="flex items-center gap-2">
                    <div
                      className="w-24 h-1.5 rounded-full overflow-hidden"
                      style={{ backgroundColor: 'var(--color-border)' }}
                    >
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${(item.count / mostUsedTagsList[0].count) * 100}%`,
                          backgroundColor: 'var(--color-accent)',
                        }}
                      />
                    </div>
                    <span className="text-sm font-medium w-6 text-right" style={{ color: 'var(--color-text-secondary)' }}>
                      {item.count}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-center py-4" style={{ color: 'var(--color-text-secondary)' }}>
                {t('settings.statistics.noTags')}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Search analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Search Terms */}
        <div className="rounded-xl p-6 border" style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-border)' }}>
          <div className="flex items-center gap-2 mb-4">
            <Search className="w-4 h-4" style={{ color: 'var(--color-accent)' }} />
            <h4 className="text-sm font-semibold" style={{ color: 'var(--color-text-primary)' }}>
              {t('settings.statistics.topSearchTerms')}
            </h4>
          </div>
          <div className="space-y-2">
            {topSearchTerms.length > 0 ? (
              topSearchTerms.map((item) => (
                <div key={item.query} className="flex items-center justify-between py-1">
                  <span className="text-sm truncate flex-1" style={{ color: 'var(--color-text-primary)' }}>
                    {item.query}
                  </span>
                  <div className="flex items-center gap-2 ml-2">
                    <div
                      className="w-16 h-1.5 rounded-full overflow-hidden"
                      style={{ backgroundColor: 'var(--color-border)' }}
                    >
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${(item.count / topSearchTerms[0].count) * 100}%`,
                          backgroundColor: 'var(--color-accent)',
                        }}
                      />
                    </div>
                    <span className="text-sm font-medium w-6 text-right" style={{ color: 'var(--color-text-secondary)' }}>
                      {item.count}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-center py-4" style={{ color: 'var(--color-text-secondary)' }}>
                {t('settings.statistics.noSearches')}
              </p>
            )}
          </div>
        </div>

        {/* Searches with No Results */}
        <div className="rounded-xl p-6 border" style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-border)' }}>
          <div className="flex items-center gap-2 mb-4">
            <Search className="w-4 h-4 text-orange-500" />
            <h4 className="text-sm font-semibold" style={{ color: 'var(--color-text-primary)' }}>
              {t('settings.statistics.searchesNoResults')}
            </h4>
          </div>
          <div className="space-y-2">
            {searchesWithNoResults.length > 0 ? (
              searchesWithNoResults.map((item) => (
                <div
                  key={item.query}
                  className="flex items-center justify-between py-1.5 border-b last:border-0"
                  style={{ borderColor: 'var(--color-border)' }}
                >
                  <span className="text-sm truncate flex-1" style={{ color: 'var(--color-text-primary)' }}>
                    {item.query}
                  </span>
                  <span className="text-sm ml-2" style={{ color: 'var(--color-text-secondary)' }}>
                    {item.count}{' '}
                    {item.count === 1 ? t('settings.statistics.time') : t('settings.statistics.times')}
                  </span>
                </div>
              ))
            ) : (
              <p className="text-sm text-center py-4" style={{ color: 'var(--color-text-secondary)' }}>
                {t('settings.statistics.allSearchesFound')}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
