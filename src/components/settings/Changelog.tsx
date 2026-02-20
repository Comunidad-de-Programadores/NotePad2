import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { changelog } from '@/data/changelog'
import type { ChangelogEntry } from '@/data/changelog'
import { Plus, Zap, Bug, ArrowRight, Trash2, Tag } from 'lucide-react'

interface ChangelogProps {
  maxEntries?: number
  showAllButton?: boolean
}

export function Changelog({ maxEntries, showAllButton = false }: ChangelogProps) {
  const { t } = useTranslation()
  const [showAll, setShowAll] = useState(false)

  const displayedChangelog =
    maxEntries && !showAll ? changelog.slice(0, maxEntries) : changelog

  const getVersionBadgeColor = (type: ChangelogEntry['type']) => {
    switch (type) {
      case 'major':
        return 'bg-accent text-white'
      case 'minor':
        return 'bg-blue-500 text-white'
      case 'patch':
        return 'bg-green-500 text-white'
      default:
        return 'bg-gray-500 text-white'
    }
  }

  const getSectionIcon = (section: string) => {
    switch (section) {
      case 'added':
        return <Plus className="w-4 h-4" />
      case 'improved':
        return <Zap className="w-4 h-4" />
      case 'fixed':
        return <Bug className="w-4 h-4" />
      case 'changed':
        return <ArrowRight className="w-4 h-4" />
      case 'removed':
        return <Trash2 className="w-4 h-4" />
      default:
        return null
    }
  }

  const getSectionColor = (section: string) => {
    switch (section) {
      case 'added':
        return 'text-green-500'
      case 'improved':
        return 'text-blue-500'
      case 'fixed':
        return 'text-orange-500'
      case 'changed':
        return 'text-purple-500'
      case 'removed':
        return 'text-red-500'
      default:
        return 'text-text-secondary'
    }
  }

  return (
    <div className="space-y-6">
      {displayedChangelog.map((entry, index) => (
        <div
          key={entry.version}
          className={`relative ${index !== displayedChangelog.length - 1 ? 'pb-6' : ''}`}
        >
          {/* Timeline Line */}
          {index !== displayedChangelog.length - 1 && (
            <div className="absolute left-[15px] top-8 bottom-0 w-0.5 bg-border" />
          )}

          {/* Entry */}
          <div className="flex gap-4">
            {/* Version Badge */}
            <div className="flex-shrink-0">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center ${getVersionBadgeColor(
                  entry.type
                )} shadow-lg relative z-10`}
              >
                <Tag className="w-4 h-4" />
              </div>
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0">
              {/* Header */}
              <div className="flex items-center gap-3 mb-2">
                <h4 className="text-lg font-semibold text-text-primary">v{entry.version}</h4>
                <span className="text-xs text-text-secondary">{entry.date}</span>
                <span
                  className={`text-xs px-2 py-0.5 rounded-full ${getVersionBadgeColor(
                    entry.type
                  )}`}
                >
                  {entry.type}
                </span>
              </div>

              {/* Sections */}
              <div className="space-y-4">
                {Object.entries(entry.sections).map(([sectionKey, items]) => {
                  if (!items || items.length === 0) return null

                  return (
                    <div key={sectionKey}>
                      <div
                        className={`flex items-center gap-2 mb-2 font-medium text-sm ${getSectionColor(
                          sectionKey
                        )}`}
                      >
                        {getSectionIcon(sectionKey)}
                        <span>{t(`changelog.sections.${sectionKey}`)}</span>
                      </div>
                      <ul className="space-y-1.5 ml-6">
                        {items.map((item, itemIndex) => (
                          <li key={itemIndex} className="text-sm text-text-secondary flex gap-2">
                            <span className="text-text-secondary/50 select-none">•</span>
                            <span className="flex-1">{t(item)}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      ))}

      {/* Show All / Collapse Button */}
      {showAllButton && changelog.length > (maxEntries || 0) && (
        <button
          onClick={() => setShowAll((prev) => !prev)}
          className="w-full py-2.5 text-sm font-medium rounded-xl transition-colors"
          style={{
            color: 'var(--color-accent)',
            border: '1px solid var(--color-border)',
            backgroundColor: 'transparent',
          }}
          onMouseOver={(e) => {
            ;(e.currentTarget as HTMLButtonElement).style.backgroundColor = 'var(--color-surface)'
          }}
          onMouseOut={(e) => {
            ;(e.currentTarget as HTMLButtonElement).style.backgroundColor = 'transparent'
          }}
        >
          {showAll
            ? t('changelog.collapse', 'Mostrar menos')
            : `${t('changelog.showAll', 'Ver todo')} (${changelog.length} ${t('changelog.versions', 'versiones')})`}
        </button>
      )}
    </div>
  )
}
