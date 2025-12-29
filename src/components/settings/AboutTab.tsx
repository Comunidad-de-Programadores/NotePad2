import { useTranslation } from 'react-i18next'
import { useAppStore } from '@/store/useAppStore'
import { Button } from '@/components/ui/Button'
import { ExternalLink, Github, Heart, Coffee, GraduationCap, Sparkles } from 'lucide-react'
import { Changelog } from './Changelog'

export function AboutTab() {
  const { t } = useTranslation()
  const { donation, updateDonation, setShowDonationModal, resetTutorial, setShowSettingsModal } =
    useAppStore()

  const handleRestartTutorial = () => {
    setShowSettingsModal(false)
    resetTutorial()
  }

  const appInfo = {
    name: 'Bloc de Notas 2',
    version: '0.1.0',
    buildDate: new Date().toISOString().split('T')[0],
    author: 'Tech-Code1',
    description: 'Aplicación de notas estilo Notion para escritorio',
    license: 'MIT',
    repository: 'https://github.com/Tech-Code1/BlocNotas2',
  }

  const technologies = [
    { name: 'React', version: '19', url: 'https://react.dev' },
    { name: 'TypeScript', version: '5', url: 'https://www.typescriptlang.org' },
    { name: 'Vite', version: '6', url: 'https://vitejs.dev' },
    { name: 'TipTap', version: '2', url: 'https://tiptap.dev' },
    { name: 'Zustand', version: '5', url: 'https://zustand-demo.pmnd.rs' },
    { name: 'Tailwind CSS', version: '4', url: 'https://tailwindcss.com' },
    { name: 'Radix UI', version: 'Latest', url: 'https://www.radix-ui.com' },
    { name: 'Framer Motion', version: 'Latest', url: 'https://www.framer.com/motion' },
  ]

  const features = [
    'Rich text editing with TipTap',
    'Project and page organization',
    'Custom properties and variables',
    'Search and replace functionality',
    'Command palette (Ctrl+K)',
    'Drag and drop support',
    'Dark mode support',
    'Internationalization (ES/EN)',
    'PWA support',
    'Responsive design',
  ]

  return (
    <div className="space-y-8">
      {/* App Info Header */}
      <div className="text-center">
        <div className="w-20 h-20 mx-auto mb-4 bg-gradient-to-br from-accent to-accent-hover rounded-2xl flex items-center justify-center shadow-lg">
          <span className="text-4xl">📝</span>
        </div>
        <h3 className="text-2xl font-bold text-text-primary mb-1">{appInfo.name}</h3>
        <p className="text-text-secondary mb-2">{appInfo.description}</p>
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-surface border border-border rounded-full text-sm font-mono text-text-secondary">
          v{appInfo.version}
        </div>
      </div>

      {/* Quick Info */}
      <div className="grid grid-cols-2 gap-4">
        <div className="p-4 bg-surface rounded-lg border border-border">
          <div className="text-xs text-text-secondary mb-1">{t('settings.about.version')}</div>
          <div className="text-sm font-medium text-text-primary">{appInfo.version}</div>
        </div>
        <div className="p-4 bg-surface rounded-lg border border-border">
          <div className="text-xs text-text-secondary mb-1">{t('settings.about.buildDate')}</div>
          <div className="text-sm font-medium text-text-primary">{appInfo.buildDate}</div>
        </div>
        <div className="p-4 bg-surface rounded-lg border border-border">
          <div className="text-xs text-text-secondary mb-1">{t('settings.about.author')}</div>
          <div className="text-sm font-medium text-text-primary">{appInfo.author}</div>
        </div>
        <div className="p-4 bg-surface rounded-lg border border-border">
          <div className="text-xs text-text-secondary mb-1">{t('settings.about.license')}</div>
          <div className="text-sm font-medium text-text-primary">{appInfo.license}</div>
        </div>
      </div>

      {/* Links */}
      <div className="space-y-2">
        <Button variant="outline" className="w-full justify-between" asChild>
          <a href={appInfo.repository} target="_blank" rel="noopener noreferrer">
            <div className="flex items-center gap-2">
              <Github className="w-4 h-4" />
              <span>{t('settings.about.viewOnGithub')}</span>
            </div>
            <ExternalLink className="w-4 h-4" />
          </a>
        </Button>
        <Button variant="outline" className="w-full justify-between" asChild>
          <a href={`${appInfo.repository}/issues`} target="_blank" rel="noopener noreferrer">
            <div className="flex items-center gap-2">
              <span>🐛</span>
              <span>{t('settings.about.reportIssue')}</span>
            </div>
            <ExternalLink className="w-4 h-4" />
          </a>
        </Button>
      </div>

      {/* What's New / Changelog */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-accent" />
          <h4 className="text-sm font-medium text-text-primary">{t('changelog.title')}</h4>
        </div>
        <div className="p-4 bg-surface/50 rounded-lg border border-border">
          <Changelog maxEntries={1} />
        </div>
      </div>

      {/* Tutorial */}
      <div className="p-4 bg-accent/5 rounded-lg border border-accent/20 space-y-3">
        <div className="flex items-start gap-3">
          <GraduationCap className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <h4 className="text-sm font-medium text-text-primary mb-1">{t('tutorial.restart')}</h4>
            <p className="text-sm text-text-secondary">{t('tutorial.restartDescription')}</p>
          </div>
        </div>
        <Button onClick={handleRestartTutorial} variant="outline" className="w-full">
          {t('tutorial.restart')}
        </Button>
      </div>

      {/* Technologies */}
      <div className="space-y-3">
        <h4 className="text-sm font-medium text-text-primary">{t('settings.about.builtWith')}</h4>
        <div className="grid grid-cols-2 gap-2">
          {technologies.map((tech) => (
            <a
              key={tech.name}
              href={tech.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between p-3 bg-surface rounded-lg border border-border hover:bg-surface/80 transition-colors group"
            >
              <span className="text-sm font-medium text-text-primary">{tech.name}</span>
              <span className="text-xs text-text-secondary group-hover:text-accent transition-colors">
                v{tech.version}
              </span>
            </a>
          ))}
        </div>
      </div>

      {/* Features */}
      <div className="space-y-3">
        <h4 className="text-sm font-medium text-text-primary">{t('settings.about.features')}</h4>
        <div className="grid grid-cols-1 gap-2">
          {features.map((feature) => (
            <div key={feature} className="flex items-center gap-2 p-2 text-sm text-text-secondary">
              <div className="w-1.5 h-1.5 rounded-full bg-accent" />
              <span>{feature}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Support */}
      <div className="p-6 bg-gradient-to-br from-accent/5 to-accent/10 rounded-lg border border-accent/20 space-y-4">
        <div className="flex items-start gap-3">
          <Heart className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
          <div>
            <h4 className="text-sm font-medium text-text-primary mb-1">
              {t('settings.about.support.title')}
            </h4>
            <p className="text-sm text-text-secondary">{t('settings.about.support.description')}</p>
          </div>
        </div>
        <Button
          onClick={() => setShowDonationModal(true)}
          variant="default"
          className="w-full gap-2"
        >
          <Coffee className="w-4 h-4" />
          {t('settings.about.support.buyMeCoffee')}
        </Button>

        {/* Donation Button Visibility Toggle */}
        <div className="pt-4 border-t border-accent/20">
          <label className="flex items-center justify-between cursor-pointer group">
            <div className="flex-1">
              <div className="text-sm font-medium text-text-primary group-hover:text-accent transition-colors">
                Mostrar botón de donación
              </div>
              <div className="text-xs text-text-secondary mt-0.5">
                Botón flotante en esquina inferior derecha
              </div>
            </div>
            <button
              onClick={() => updateDonation({ showDonationButton: !donation.showDonationButton })}
              className={`w-12 h-6 rounded-full transition-all ml-4 ${
                donation.showDonationButton ? 'bg-accent' : 'bg-border'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white transition-transform ${
                  donation.showDonationButton ? 'translate-x-6' : 'translate-x-0.5'
                }`}
              />
            </button>
          </label>
        </div>
      </div>

      {/* Credits */}
      <div className="pt-6 border-t border-border text-center space-y-2">
        <p className="text-xs text-text-secondary">
          {t('settings.about.madeWith')} <Heart className="w-3 h-3 inline text-red-500" />{' '}
          {t('settings.about.by')}{' '}
          <a
            href={appInfo.repository}
            className="text-accent hover:underline"
            target="_blank"
            rel="noopener noreferrer"
          >
            {appInfo.author}
          </a>
        </p>
        <p className="text-xs text-text-secondary">
          © {new Date().getFullYear()} {appInfo.name}. {t('settings.about.allRightsReserved')}.
        </p>
      </div>
    </div>
  )
}
