import { useTranslation } from 'react-i18next'
import { useAppStore } from '@/store/useAppStore'
import { Globe, Check } from 'lucide-react'

export function LanguageTab() {
  const { t, i18n } = useTranslation()
  const { language, setLanguage } = useAppStore()

  const languages = [
    {
      code: 'es',
      name: 'Español',
      region: 'América Latina y España',
      flag: '🇪🇸',
    },
    {
      code: 'en',
      name: 'English',
      region: 'United States',
      flag: '🇺🇸',
    },
  ]

  const handleLanguageChange = (langCode: string) => {
    setLanguage(langCode)
    i18n.changeLanguage(langCode)
  }

  const locale = language === 'es' ? 'es-ES' : 'en-US'

  return (
    <div className="space-y-8">
      <div>
        <h3 className="text-lg font-semibold mb-1" style={{ color: 'var(--color-text-primary)' }}>
          {t('settings.language.title')}
        </h3>
        <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
          {t('settings.language.description')}
        </p>
      </div>

      {/* Language Selection */}
      <div className="space-y-3">
        <label className="block text-sm font-medium" style={{ color: 'var(--color-text-primary)' }}>
          {t('settings.language.selectLanguage')}
        </label>
        <div className="grid grid-cols-1 gap-2">
          {languages.map((lang) => {
            const isSelected = language === lang.code
            return (
              <button
                key={lang.code}
                onClick={() => handleLanguageChange(lang.code)}
                className="flex items-center gap-4 p-4 rounded-xl border-2 transition-all text-left"
                style={
                  isSelected
                    ? {
                        borderColor: 'var(--color-accent)',
                        backgroundColor: 'color-mix(in srgb, var(--color-accent) 8%, var(--color-background))',
                      }
                    : {
                        borderColor: 'var(--color-border)',
                        backgroundColor: 'var(--color-surface)',
                      }
                }
              >
                <span className="text-2xl">{lang.flag}</span>
                <div className="flex-1">
                  <div className="font-semibold" style={{ color: 'var(--color-text-primary)' }}>
                    {lang.name}
                  </div>
                  <div className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
                    {lang.region}
                  </div>
                </div>
                {isSelected && (
                  <div
                    className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0"
                    style={{ backgroundColor: 'var(--color-accent)' }}
                  >
                    <Check className="w-3 h-3 text-white" />
                  </div>
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* Format Preview */}
      <div
        className="space-y-3 pt-6"
        style={{ borderTop: '1px solid var(--color-border)' }}
      >
        <h4 className="text-sm font-semibold" style={{ color: 'var(--color-text-primary)' }}>
          {t('settings.language.formatPreview')}
        </h4>
        <div className="rounded-xl p-4 space-y-2.5" style={{ backgroundColor: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
          <div className="flex justify-between text-sm">
            <span style={{ color: 'var(--color-text-secondary)' }}>{t('settings.language.dateFormat')}</span>
            <span className="font-mono font-medium" style={{ color: 'var(--color-text-primary)' }}>
              {new Date().toLocaleDateString(locale)}
            </span>
          </div>
          <div className="flex justify-between text-sm" style={{ borderTop: '1px solid var(--color-border)', paddingTop: '0.625rem' }}>
            <span style={{ color: 'var(--color-text-secondary)' }}>{t('settings.language.timeFormat')}</span>
            <span className="font-mono font-medium" style={{ color: 'var(--color-text-primary)' }}>
              {new Date().toLocaleTimeString(locale)}
            </span>
          </div>
          <div className="flex justify-between text-sm" style={{ borderTop: '1px solid var(--color-border)', paddingTop: '0.625rem' }}>
            <span style={{ color: 'var(--color-text-secondary)' }}>{t('settings.language.numberFormat')}</span>
            <span className="font-mono font-medium" style={{ color: 'var(--color-text-primary)' }}>
              {(1234567.89).toLocaleString(locale)}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
