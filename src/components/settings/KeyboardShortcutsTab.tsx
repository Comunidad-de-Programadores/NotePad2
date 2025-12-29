import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '@/store/useAppStore'
import { Button } from '@/components/ui/Button'
import { Search, RotateCcw, Download, Command } from 'lucide-react'
import type { KeyboardShortcut } from '@/types/settings'

export function KeyboardShortcutsTab() {
  const { t } = useTranslation()
  const { keyboardShortcuts, resetKeyboardShortcuts } = useAppStore()
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('all')

  const categories = [
    { id: 'all', label: t('settings.shortcuts.categories.all') },
    { id: 'navigation', label: t('settings.shortcuts.categories.navigation') },
    { id: 'editing', label: t('settings.shortcuts.categories.editing') },
    { id: 'formatting', label: t('settings.shortcuts.categories.formatting') },
    { id: 'blocks', label: t('settings.shortcuts.categories.blocks') },
    { id: 'variables', label: t('settings.shortcuts.categories.variables') },
  ]

  const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0

  const formatShortcut = (shortcut: KeyboardShortcut) => {
    const modifierMap: Record<string, string> = {
      ctrl: isMac ? '⌘' : 'Ctrl',
      cmd: '⌘',
      shift: isMac ? '⇧' : 'Shift',
      alt: isMac ? '⌥' : 'Alt',
    }

    const modifiers = shortcut.modifiers.map((mod) => modifierMap[mod] || mod).join(isMac ? '' : '+')
    const key = shortcut.key.toUpperCase()

    return isMac ? `${modifiers}${key}` : `${modifiers}+${key}`
  }

  const filteredShortcuts = Object.values(keyboardShortcuts).filter((shortcut) => {
    const matchesSearch =
      shortcut.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
      shortcut.description.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesCategory = selectedCategory === 'all' || shortcut.category === selectedCategory
    return matchesSearch && matchesCategory
  })

  const handleExportCheatsheet = () => {
    // Create a simple text cheatsheet
    const cheatsheet = Object.values(keyboardShortcuts)
      .sort((a, b) => a.category.localeCompare(b.category))
      .map((shortcut) => `${shortcut.action.padEnd(30)} ${formatShortcut(shortcut)}`)
      .join('\n')

    const blob = new Blob([`BlocNotas2 - Keyboard Shortcuts\n\n${cheatsheet}`], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'blocnotas2-shortcuts.txt'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-text-primary mb-1">{t('settings.shortcuts.title')}</h3>
        <p className="text-sm text-text-secondary">{t('settings.shortcuts.description')}</p>
      </div>

      {/* Search and Filter */}
      <div className="flex gap-3">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary" />
          <input
            type="text"
            placeholder={t('settings.shortcuts.searchPlaceholder')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-surface border border-border rounded-lg text-sm text-text-primary placeholder:text-text-secondary focus:outline-none focus:ring-2 focus:ring-accent"
          />
        </div>
        <Button variant="outline" onClick={handleExportCheatsheet} className="gap-2">
          <Download className="w-4 h-4" />
          {t('settings.shortcuts.exportCheatsheet')}
        </Button>
      </div>

      {/* Category Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-2">
        {categories.map((category) => (
          <button
            key={category.id}
            onClick={() => setSelectedCategory(category.id)}
            className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all ${
              selectedCategory === category.id
                ? 'bg-accent text-white'
                : 'bg-surface text-text-secondary hover:bg-surface/80'
            }`}
          >
            {category.label}
          </button>
        ))}
      </div>

      {/* Shortcuts Table */}
      <div className="border border-border rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-surface">
              <tr>
                <th className="text-left px-4 py-3 text-xs font-semibold text-text-secondary uppercase tracking-wider">
                  {t('settings.shortcuts.table.action')}
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-text-secondary uppercase tracking-wider">
                  {t('settings.shortcuts.table.shortcut')}
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-text-secondary uppercase tracking-wider">
                  {t('settings.shortcuts.table.description')}
                </th>
                <th className="text-center px-4 py-3 text-xs font-semibold text-text-secondary uppercase tracking-wider">
                  {t('settings.shortcuts.table.customizable')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredShortcuts.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-text-secondary">
                    {t('settings.shortcuts.noResults')}
                  </td>
                </tr>
              ) : (
                filteredShortcuts.map((shortcut) => (
                  <tr key={shortcut.id} className="hover:bg-surface/50 transition-colors">
                    <td className="px-4 py-3 text-sm font-medium text-text-primary">{shortcut.action}</td>
                    <td className="px-4 py-3">
                      <kbd className="inline-flex items-center gap-1 px-3 py-1.5 bg-surface border border-border rounded-md text-xs font-mono font-medium text-text-primary shadow-sm">
                        {formatShortcut(shortcut)}
                      </kbd>
                    </td>
                    <td className="px-4 py-3 text-sm text-text-secondary">{shortcut.description}</td>
                    <td className="px-4 py-3 text-center">
                      {shortcut.isCustomizable ? (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">
                          {t('settings.shortcuts.yes')}
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400">
                          {t('settings.shortcuts.no')}
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Info Box */}
      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
        <div className="flex gap-3">
          <Command className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="text-sm font-medium text-blue-900 dark:text-blue-300">
              {t('settings.shortcuts.info.title')}
            </p>
            <p className="text-xs text-blue-700 dark:text-blue-400">
              {t('settings.shortcuts.info.description')}
            </p>
          </div>
        </div>
      </div>

      {/* Reset Button */}
      <div className="pt-4 border-t border-border">
        <Button variant="outline" onClick={resetKeyboardShortcuts} className="gap-2">
          <RotateCcw className="w-4 h-4" />
          {t('settings.shortcuts.resetToDefaults')}
        </Button>
      </div>
    </div>
  )
}
