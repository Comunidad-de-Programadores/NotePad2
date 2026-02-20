import { useTranslation } from 'react-i18next'
import { useAppStore } from '@/store/useAppStore'
import { Button } from '@/components/ui/Button'
import { Sun, Moon, Monitor, RotateCcw } from 'lucide-react'
import type { Theme, AccentColor, EditorFont, FontSize, PageWidth, LineHeight } from '@/types/settings'
import { ACCENT_COLORS, DEFAULT_APPEARANCE_SETTINGS } from '@/types/settings'

export function AppearanceTab() {
  const { t } = useTranslation()
  const { appearance, updateAppearance } = useAppStore()

  const themeOptions: { value: Theme; icon: typeof Sun; label: string }[] = [
    { value: 'light', icon: Sun, label: t('settings.appearance.themes.light') },
    { value: 'dark', icon: Moon, label: t('settings.appearance.themes.dark') },
    { value: 'system', icon: Monitor, label: t('settings.appearance.themes.system') },
  ]

  const accentColors: AccentColor[] = ['blue', 'purple', 'green', 'orange', 'pink', 'red', 'teal', 'yellow']

  const fontOptions: { value: EditorFont; label: string; example: string }[] = [
    { value: 'sans', label: t('settings.appearance.fonts.sans', 'Sin serifas'), example: 'Inter, -apple-system' },
    { value: 'serif', label: t('settings.appearance.fonts.serif', 'Serif'), example: 'Georgia, Times' },
    { value: 'mono', label: t('settings.appearance.fonts.mono', 'Monoespaciada'), example: 'JetBrains Mono, Consolas' },
  ]

  const fontSizes: FontSize[] = [14, 16, 18, 20]
  const pageWidths: { value: PageWidth; label: string; description: string }[] = [
    { value: 'normal', label: t('settings.appearance.pageWidths.normal'), description: '680px' },
    { value: 'wide', label: t('settings.appearance.pageWidths.wide'), description: '980px' },
    { value: 'full', label: t('settings.appearance.pageWidths.full'), description: '100%' },
  ]

  const lineHeights: { value: LineHeight; label: string; description: string }[] = [
    { value: 'compact', label: t('settings.appearance.lineHeights.compact'), description: '1.4' },
    { value: 'normal', label: t('settings.appearance.lineHeights.normal'), description: '1.6' },
    { value: 'relaxed', label: t('settings.appearance.lineHeights.relaxed'), description: '1.8' },
  ]

  const handleReset = () => {
    updateAppearance(DEFAULT_APPEARANCE_SETTINGS)
  }

  return (
    <div className="space-y-8">
      <div>
        <h3 className="text-lg font-semibold text-text-primary mb-1">{t('settings.appearance.title')}</h3>
        <p className="text-sm text-text-secondary">{t('settings.appearance.description')}</p>
      </div>

      {/* Theme */}
      <div className="space-y-3">
        <label className="block text-sm font-medium text-text-primary">{t('settings.appearance.theme')}</label>
        <div className="grid grid-cols-3 gap-3">
          {themeOptions.map((option) => {
            const Icon = option.icon
            const isSelected = appearance.theme === option.value
            return (
              <button
                key={option.value}
                onClick={() => updateAppearance({ theme: option.value })}
                className="flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all"
                style={
                  isSelected
                    ? {
                        borderColor: 'var(--color-accent)',
                        backgroundColor: 'color-mix(in srgb, var(--color-accent) 10%, var(--color-background))',
                        color: 'var(--color-accent)',
                      }
                    : {
                        borderColor: 'var(--color-border)',
                        backgroundColor: 'var(--color-surface)',
                        color: 'var(--color-text-secondary)',
                      }
                }
              >
                <Icon className="w-6 h-6" />
                <span className="text-sm font-medium">{option.label}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Accent Color */}
      <div className="space-y-3">
        <label
          className="block text-sm font-medium text-text-primary"
          title="Choose your preferred accent color for buttons and highlights"
        >
          {t('settings.appearance.accentColor')}
        </label>
        <div className="grid grid-cols-8 gap-3">
          {accentColors.map((color) => {
            const isSelected = appearance.accentColor === color
            return (
              <button
                key={color}
                onClick={() => updateAppearance({ accentColor: color })}
                className={`w-12 h-12 rounded-lg transition-all ${
                  isSelected ? 'ring-2 ring-offset-2 ring-offset-background scale-110' : 'hover:scale-105'
                }`}
                style={{
                  backgroundColor: ACCENT_COLORS[color],
                }}
                title={color}
              />
            )
          })}
        </div>
      </div>

      {/* Editor Font */}
      <div className="space-y-3">
        <label
          className="block text-sm font-medium text-text-primary"
          title="Select the font family for your editor content"
        >
          {t('settings.appearance.editorFont')}
        </label>
        <div className="grid grid-cols-1 gap-2">
          {fontOptions.map((option) => {
            const isSelected = appearance.editorFont === option.value
            return (
              <button
                key={option.value}
                onClick={() => updateAppearance({ editorFont: option.value })}
                className="flex items-center justify-between p-4 rounded-xl border-2 transition-all text-left"
                style={
                  isSelected
                    ? {
                        borderColor: 'var(--color-accent)',
                        backgroundColor: 'color-mix(in srgb, var(--color-accent) 10%, var(--color-background))',
                      }
                    : {
                        borderColor: 'var(--color-border)',
                        backgroundColor: 'var(--color-surface)',
                      }
                }
              >
                <div>
                  <div className="font-medium text-text-primary">{option.label}</div>
                  <div className="text-sm text-text-secondary">{option.example}</div>
                </div>
                {isSelected && (
                  <div className="w-5 h-5 rounded-full bg-accent flex items-center justify-center">
                    <div className="w-2 h-2 bg-white rounded-full" />
                  </div>
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* Font Size */}
      <div className="space-y-3">
        <label
          className="block text-sm font-medium text-text-primary"
          title="Adjust the base font size for editor text"
        >
          {t('settings.appearance.fontSize')}
        </label>
        <div className="grid grid-cols-4 gap-3">
          {fontSizes.map((size) => {
            const isSelected = appearance.fontSize === size
            return (
              <button
                key={size}
                onClick={() => updateAppearance({ fontSize: size })}
                className="p-4 rounded-xl border-2 transition-all"
                style={
                  isSelected
                    ? {
                        borderColor: 'var(--color-accent)',
                        backgroundColor: 'color-mix(in srgb, var(--color-accent) 10%, var(--color-background))',
                        color: 'var(--color-accent)',
                      }
                    : {
                        borderColor: 'var(--color-border)',
                        backgroundColor: 'var(--color-surface)',
                        color: 'var(--color-text-secondary)',
                      }
                }
              >
                <span className="text-sm font-medium">{size}px</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Page Width */}
      <div className="space-y-3">
        <label
          className="block text-sm font-medium text-text-primary"
          title="Set the maximum width for editor content"
        >
          {t('settings.appearance.pageWidth')}
        </label>
        <div className="grid grid-cols-3 gap-3">
          {pageWidths.map((option) => {
            const isSelected = appearance.pageWidth === option.value
            return (
              <button
                key={option.value}
                onClick={() => updateAppearance({ pageWidth: option.value })}
                className="flex flex-col items-center gap-1 p-4 rounded-xl border-2 transition-all"
                style={
                  isSelected
                    ? {
                        borderColor: 'var(--color-accent)',
                        backgroundColor: 'color-mix(in srgb, var(--color-accent) 10%, var(--color-background))',
                        color: 'var(--color-accent)',
                      }
                    : {
                        borderColor: 'var(--color-border)',
                        backgroundColor: 'var(--color-surface)',
                        color: 'var(--color-text-secondary)',
                      }
                }
              >
                <span className="text-sm font-medium">{option.label}</span>
                <span className="text-xs opacity-70">{option.description}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Line Height */}
      <div className="space-y-3">
        <label
          className="block text-sm font-medium text-text-primary"
          title="Adjust the spacing between lines for better readability"
        >
          {t('settings.appearance.lineHeight')}
        </label>
        <div className="grid grid-cols-3 gap-3">
          {lineHeights.map((option) => {
            const isSelected = appearance.lineHeight === option.value
            return (
              <button
                key={option.value}
                onClick={() => updateAppearance({ lineHeight: option.value })}
                className="flex flex-col items-center gap-1 p-4 rounded-xl border-2 transition-all"
                style={
                  isSelected
                    ? {
                        borderColor: 'var(--color-accent)',
                        backgroundColor: 'color-mix(in srgb, var(--color-accent) 10%, var(--color-background))',
                        color: 'var(--color-accent)',
                      }
                    : {
                        borderColor: 'var(--color-border)',
                        backgroundColor: 'var(--color-surface)',
                        color: 'var(--color-text-secondary)',
                      }
                }
              >
                <span className="text-sm font-medium">{option.label}</span>
                <span className="text-xs opacity-70">{option.description}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Show Line Numbers */}
      <div className="space-y-3">
        <div className="flex items-center justify-between p-4 rounded-xl" style={{ backgroundColor: 'var(--color-surface)' }}>
          <div>
            <div className="text-sm font-medium text-text-primary">
              {t('settings.appearance.showLineNumbers')}
            </div>
            <div className="text-xs text-text-secondary">{t('settings.appearance.showLineNumbersDesc')}</div>
          </div>
          <button
            onClick={() => updateAppearance({ showLineNumbers: !appearance.showLineNumbers })}
            className="w-12 h-6 rounded-full transition-all"
            style={{ backgroundColor: appearance.showLineNumbers ? 'var(--color-accent)' : 'var(--color-border)' }}
          >
            <div
              className={`w-5 h-5 rounded-full bg-white transition-transform ${
                appearance.showLineNumbers ? 'translate-x-6' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Reset Button */}
      <div className="pt-4" style={{ borderTop: '1px solid var(--color-border)' }}>
        <Button variant="outline" onClick={handleReset} className="gap-2">
          <RotateCcw className="w-4 h-4" />
          {t('settings.appearance.resetToDefaults')}
        </Button>
      </div>
    </div>
  )
}
