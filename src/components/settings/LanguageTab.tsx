import { useTranslation } from 'react-i18next'
import { useAppStore } from '@/store/useAppStore'
import { Globe } from 'lucide-react'

export function LanguageTab() {
  const { t, i18n } = useTranslation()
  const { language, setLanguage } = useAppStore()

  const languages = [
    { code: 'es', name: 'Español', nativeName: 'Español', region: 'España' },
    { code: 'en', name: 'English', nativeName: 'English', region: 'United States' },
  ]

  const regions = [
    { code: 'es-ES', name: 'España', flag: '🇪🇸' },
    { code: 'es-MX', name: 'México', flag: '🇲🇽' },
    { code: 'es-AR', name: 'Argentina', flag: '🇦🇷' },
    { code: 'en-US', name: 'United States', flag: '🇺🇸' },
    { code: 'en-GB', name: 'United Kingdom', flag: '🇬🇧' },
  ]

  const handleLanguageChange = (langCode: string) => {
    setLanguage(langCode)
    i18n.changeLanguage(langCode)
  }

  return (
    <div className="space-y-8">
      <div>
        <h3 className="text-lg font-semibold text-text-primary mb-1">{t('settings.language.title')}</h3>
        <p className="text-sm text-text-secondary">{t('settings.language.description')}</p>
      </div>

      {/* Language Selection */}
      <div className="space-y-3">
        <label className="block text-sm font-medium text-text-primary">
          {t('settings.language.selectLanguage')}
        </label>
        <div className="grid grid-cols-1 gap-2">
          {languages.map((lang) => {
            const isSelected = language === lang.code
            return (
              <button
                key={lang.code}
                onClick={() => handleLanguageChange(lang.code)}
                className={`flex items-center gap-4 p-4 rounded-lg border-2 transition-all ${
                  isSelected
                    ? 'border-accent bg-accent/5'
                    : 'border-border bg-surface hover:bg-surface/80'
                }`}
              >
                <Globe className={`w-5 h-5 ${isSelected ? 'text-accent' : 'text-text-secondary'}`} />
                <div className="flex-1 text-left">
                  <div className="font-medium text-text-primary">{lang.nativeName}</div>
                  <div className="text-sm text-text-secondary">{lang.name}</div>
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

      {/* Region/Locale Selection */}
      <div className="space-y-3">
        <label className="block text-sm font-medium text-text-primary">
          {t('settings.language.region')}
        </label>
        <p className="text-xs text-text-secondary mb-3">{t('settings.language.regionDescription')}</p>
        <div className="grid grid-cols-1 gap-2">
          {regions
            .filter((region) => region.code.startsWith(language))
            .map((region) => {
              const isSelected = false // Could be extended with region selection
              return (
                <button
                  key={region.code}
                  className={`flex items-center gap-3 p-3 rounded-lg border transition-all ${
                    isSelected
                      ? 'border-accent bg-accent/5'
                      : 'border-border bg-surface hover:bg-surface/80'
                  }`}
                >
                  <span className="text-2xl">{region.flag}</span>
                  <span className="text-sm font-medium text-text-primary">{region.name}</span>
                </button>
              )
            })}
        </div>
      </div>

      {/* Date & Time Format Preview */}
      <div className="space-y-3 pt-4 border-t border-border">
        <h4 className="text-sm font-medium text-text-primary">{t('settings.language.formatPreview')}</h4>
        <div className="space-y-2 p-4 bg-surface rounded-lg">
          <div className="flex justify-between text-sm">
            <span className="text-text-secondary">{t('settings.language.dateFormat')}:</span>
            <span className="text-text-primary font-mono">
              {new Date().toLocaleDateString(language === 'es' ? 'es-ES' : 'en-US')}
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-text-secondary">{t('settings.language.timeFormat')}:</span>
            <span className="text-text-primary font-mono">
              {new Date().toLocaleTimeString(language === 'es' ? 'es-ES' : 'en-US')}
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-text-secondary">{t('settings.language.numberFormat')}:</span>
            <span className="text-text-primary font-mono">
              {(1234567.89).toLocaleString(language === 'es' ? 'es-ES' : 'en-US')}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
