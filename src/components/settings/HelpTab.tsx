import { useState, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '@/store/useAppStore'
import {
  Search,
  BookOpen,
  Keyboard,
  Lightbulb,
  HelpCircle,
  AlertCircle,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Sparkles,
  Command
} from 'lucide-react'

interface HelpSection {
  id: string
  icon: any
  items: HelpItem[]
}

interface HelpItem {
  id: string
  titleKey: string
  contentKey: string
  shortcut?: string
  keywords?: string[]
}

export function HelpTab() {
  const { t } = useTranslation()
  const { setSettingsActiveTab } = useAppStore()
  const [searchQuery, setSearchQuery] = useState('')
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(['getting-started']))

  // Define help sections
  const helpSections: HelpSection[] = [
    {
      id: 'getting-started',
      icon: BookOpen,
      items: [
        { id: 'welcome', titleKey: 'help.gettingStarted.welcome.title', contentKey: 'help.gettingStarted.welcome.content', keywords: ['start', 'intro', 'begin'] },
        { id: 'first-note', titleKey: 'help.gettingStarted.firstNote.title', contentKey: 'help.gettingStarted.firstNote.content', shortcut: 'Ctrl/Cmd + N', keywords: ['create', 'new', 'page'] },
        { id: 'organize', titleKey: 'help.gettingStarted.organize.title', contentKey: 'help.gettingStarted.organize.content', keywords: ['project', 'organize', 'structure'] },
        { id: 'templates', titleKey: 'help.gettingStarted.templates.title', contentKey: 'help.gettingStarted.templates.content', keywords: ['template', 'preset', 'format'] },
      ],
    },
    {
      id: 'features',
      icon: Sparkles,
      items: [
        { id: 'blocks', titleKey: 'help.features.blocks.title', contentKey: 'help.features.blocks.content', shortcut: '/', keywords: ['blocks', 'slash', 'menu', 'insert'] },
        { id: 'variables', titleKey: 'help.features.variables.title', contentKey: 'help.features.variables.content', shortcut: 'Ctrl/Cmd + Shift + V', keywords: ['variable', 'dynamic', 'reuse'] },
        { id: 'formatting', titleKey: 'help.features.formatting.title', contentKey: 'help.features.formatting.content', shortcut: 'Select text', keywords: ['format', 'bold', 'italic', 'color'] },
        { id: 'comments', titleKey: 'help.features.comments.title', contentKey: 'help.features.comments.content', keywords: ['comment', 'collaborate', 'feedback'] },
        { id: 'search', titleKey: 'help.features.search.title', contentKey: 'help.features.search.content', shortcut: 'Ctrl/Cmd + F', keywords: ['search', 'find', 'replace'] },
        { id: 'export', titleKey: 'help.features.export.title', contentKey: 'help.features.export.content', keywords: ['export', 'save', 'download', 'pdf', 'markdown'] },
      ],
    },
    {
      id: 'shortcuts',
      icon: Keyboard,
      items: [
        { id: 'overview', titleKey: 'help.shortcuts.overview.title', contentKey: 'help.shortcuts.overview.content', keywords: ['keyboard', 'shortcut', 'hotkey'] },
        { id: 'navigation', titleKey: 'help.shortcuts.navigation.title', contentKey: 'help.shortcuts.navigation.content', keywords: ['navigate', 'move', 'switch'] },
        { id: 'editing', titleKey: 'help.shortcuts.editing.title', contentKey: 'help.shortcuts.editing.content', keywords: ['edit', 'format', 'text'] },
      ],
    },
    {
      id: 'tips',
      icon: Lightbulb,
      items: [
        { id: 'productivity', titleKey: 'help.tips.productivity.title', contentKey: 'help.tips.productivity.content', keywords: ['tips', 'tricks', 'fast', 'efficient'] },
        { id: 'markdown', titleKey: 'help.tips.markdown.title', contentKey: 'help.tips.markdown.content', keywords: ['markdown', 'syntax', 'format'] },
        { id: 'organization', titleKey: 'help.tips.organization.title', contentKey: 'help.tips.organization.content', keywords: ['organize', 'structure', 'workflow'] },
      ],
    },
    {
      id: 'faq',
      icon: HelpCircle,
      items: [
        { id: 'offline', titleKey: 'help.faq.offline.title', contentKey: 'help.faq.offline.content', keywords: ['offline', 'internet', 'connection'] },
        { id: 'sync', titleKey: 'help.faq.sync.title', contentKey: 'help.faq.sync.content', keywords: ['sync', 'backup', 'save'] },
        { id: 'mobile', titleKey: 'help.faq.mobile.title', contentKey: 'help.faq.mobile.content', keywords: ['mobile', 'phone', 'tablet', 'responsive'] },
        { id: 'import', titleKey: 'help.faq.import.title', contentKey: 'help.faq.import.content', keywords: ['import', 'migrate', 'notion', 'evernote'] },
      ],
    },
    {
      id: 'troubleshooting',
      icon: AlertCircle,
      items: [
        { id: 'not-saving', titleKey: 'help.troubleshooting.notSaving.title', contentKey: 'help.troubleshooting.notSaving.content', keywords: ['save', 'lost', 'error'] },
        { id: 'slow', titleKey: 'help.troubleshooting.slow.title', contentKey: 'help.troubleshooting.slow.content', keywords: ['slow', 'performance', 'lag'] },
        { id: 'reset', titleKey: 'help.troubleshooting.reset.title', contentKey: 'help.troubleshooting.reset.content', keywords: ['reset', 'default', 'restore'] },
      ],
    },
  ]

  // Filter sections based on search query
  const filteredSections = useMemo(() => {
    if (!searchQuery.trim()) {
      return helpSections
    }

    const query = searchQuery.toLowerCase()
    return helpSections
      .map((section) => ({
        ...section,
        items: section.items.filter((item) => {
          const title = t(item.titleKey).toLowerCase()
          const content = t(item.contentKey).toLowerCase()
          const keywords = item.keywords?.join(' ').toLowerCase() || ''
          return (
            title.includes(query) ||
            content.includes(query) ||
            keywords.includes(query)
          )
        }),
      }))
      .filter((section) => section.items.length > 0)
  }, [searchQuery, t, helpSections])

  const toggleSection = (sectionId: string) => {
    const newExpanded = new Set(expandedSections)
    if (newExpanded.has(sectionId)) {
      newExpanded.delete(sectionId)
    } else {
      newExpanded.add(sectionId)
    }
    setExpandedSections(newExpanded)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-text-primary mb-2">
          {t('help.title')}
        </h2>
        <p className="text-text-secondary">
          {t('help.description')}
        </p>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary" />
        <input
          type="text"
          placeholder={t('help.searchPlaceholder')}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-10 pr-4 py-2 bg-surface border border-border rounded-lg text-text-primary placeholder:text-text-secondary focus:outline-none focus:ring-2 focus:ring-accent"
        />
      </div>

      {/* Help Sections */}
      <div className="space-y-4">
        {filteredSections.map((section) => {
          const Icon = section.icon
          const isExpanded = expandedSections.has(section.id)

          return (
            <div key={section.id} className="border border-border rounded-lg overflow-hidden">
              {/* Section Header */}
              <button
                onClick={() => toggleSection(section.id)}
                className="w-full flex items-center gap-3 p-4 bg-surface/50 hover:bg-surface transition-colors text-left"
              >
                <Icon className="w-5 h-5 text-accent flex-shrink-0" />
                <span className="font-semibold text-text-primary flex-1">
                  {t(`help.sections.${section.id}`)}
                </span>
                <span className="text-xs text-text-secondary px-2 py-1 bg-background rounded">
                  {section.items.length} {t('help.articles')}
                </span>
                {isExpanded ? (
                  <ChevronDown className="w-4 h-4 text-text-secondary" />
                ) : (
                  <ChevronRight className="w-4 h-4 text-text-secondary" />
                )}
              </button>

              {/* Section Content */}
              {isExpanded && (
                <div className="divide-y divide-border">
                  {section.items.map((item) => (
                    <div key={item.id} className="p-4 bg-background">
                      <div className="flex items-start justify-between gap-4 mb-2">
                        <h4 className="font-medium text-text-primary">
                          {t(item.titleKey)}
                        </h4>
                        {item.shortcut && (
                          <kbd className="px-2 py-1 text-xs font-mono bg-surface border border-border rounded text-text-secondary whitespace-nowrap">
                            {item.shortcut}
                          </kbd>
                        )}
                      </div>
                      <p className="text-sm text-text-secondary leading-relaxed">
                        {t(item.contentKey)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )
        })}

        {/* No Results */}
        {filteredSections.length === 0 && (
          <div className="text-center py-12">
            <Search className="w-12 h-12 text-text-secondary mx-auto mb-4 opacity-50" />
            <p className="text-text-secondary">{t('help.noResults')}</p>
            <p className="text-sm text-text-secondary mt-2">{t('help.tryDifferentSearch')}</p>
          </div>
        )}
      </div>

      {/* Quick Links */}
      <div className="border border-border rounded-lg p-4 bg-surface/50">
        <h3 className="font-semibold text-text-primary mb-3 flex items-center gap-2">
          <Command className="w-4 h-4" />
          {t('help.quickLinks.title')}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          <button
            onClick={() => setSettingsActiveTab('shortcuts')}
            className="flex items-center gap-2 p-3 bg-background hover:bg-surface border border-border rounded-lg transition-colors text-left"
          >
            <Keyboard className="w-4 h-4 text-accent" />
            <div className="flex-1">
              <div className="text-sm font-medium text-text-primary">
                {t('help.quickLinks.shortcuts')}
              </div>
              <div className="text-xs text-text-secondary">
                {t('help.quickLinks.shortcutsDesc')}
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-text-secondary" />
          </button>

          <button
            onClick={() => setSettingsActiveTab('about')}
            className="flex items-center gap-2 p-3 bg-background hover:bg-surface border border-border rounded-lg transition-colors text-left"
          >
            <Sparkles className="w-4 h-4 text-accent" />
            <div className="flex-1">
              <div className="text-sm font-medium text-text-primary">
                {t('help.quickLinks.whatsNew')}
              </div>
              <div className="text-xs text-text-secondary">
                {t('help.quickLinks.whatsNewDesc')}
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-text-secondary" />
          </button>
        </div>
      </div>

      {/* External Resources */}
      <div className="border border-border rounded-lg p-4 bg-surface/50">
        <h3 className="font-semibold text-text-primary mb-3">
          {t('help.resources.title')}
        </h3>
        <div className="space-y-2">
          <a
            href="https://github.com/Tech-Code1/BlocNotas2"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 p-2 hover:bg-surface rounded-lg transition-colors group"
          >
            <ExternalLink className="w-4 h-4 text-text-secondary group-hover:text-accent" />
            <span className="text-sm text-text-primary">{t('help.resources.github')}</span>
          </a>
          <a
            href="https://github.com/Tech-Code1/BlocNotas2/issues"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 p-2 hover:bg-surface rounded-lg transition-colors group"
          >
            <ExternalLink className="w-4 h-4 text-text-secondary group-hover:text-accent" />
            <span className="text-sm text-text-primary">{t('help.resources.reportIssue')}</span>
          </a>
        </div>
      </div>
    </div>
  )
}
