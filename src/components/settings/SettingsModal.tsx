import { useTranslation } from 'react-i18next'
import { useAppStore } from '@/store/useAppStore'
import * as Dialog from '@radix-ui/react-dialog'
import * as Tabs from '@radix-ui/react-tabs'
import {
  X,
  Palette,
  Globe,
  Keyboard,
  Database,
  Info,
  FileText,
  HelpCircle,
  MessageSquare,
  Smartphone,
  HardDrive,
  BarChart3,
  Settings,
} from 'lucide-react'
import { AppearanceTab } from './AppearanceTab'
import { LanguageTab } from './LanguageTab'
import { KeyboardShortcutsTab } from './KeyboardShortcutsTab'
import { DataManagementTab } from './DataManagementTab'
import { AboutTab } from './AboutTab'
import { TemplatesTab } from './TemplatesTab'
import { HelpTab } from './HelpTab'
import { FeedbackTab } from './FeedbackTab'
import { AssetsTab } from './AssetsTab'
import { StatisticsTab } from './StatisticsTab'
import { MobileStorageSettings } from '@/components/mobile/MobileStorageSettings'
import { usePlatform } from '@/hooks/usePlatform'

export function SettingsModal() {
  const { t } = useTranslation()
  const { showSettingsModal, setShowSettingsModal, settingsActiveTab, setSettingsActiveTab } = useAppStore()
  const platform = usePlatform()

  const isMobile = platform.type === 'android' || platform.type === 'ios'

  const tabs = [
    { id: 'appearance', label: t('settings.tabs.appearance'), icon: Palette },
    { id: 'language', label: t('settings.tabs.language'), icon: Globe },
    { id: 'shortcuts', label: t('settings.tabs.shortcuts'), icon: Keyboard },
    { id: 'templates', label: t('settings.tabs.templates'), icon: FileText },
    { id: 'assets', label: t('settings.tabs.assets'), icon: HardDrive },
    { id: 'statistics', label: t('settings.tabs.statistics'), icon: BarChart3 },
    ...(isMobile ? [{ id: 'mobile-storage', label: t('settings.tabs.mobileStorage'), icon: Smartphone }] : []),
    { id: 'data', label: t('settings.tabs.data'), icon: Database },
    { id: 'help', label: t('settings.tabs.help'), icon: HelpCircle },
    { id: 'feedback', label: t('settings.tabs.feedback'), icon: MessageSquare },
    { id: 'about', label: t('settings.tabs.about'), icon: Info },
  ]

  return (
    <Dialog.Root open={showSettingsModal} onOpenChange={setShowSettingsModal}>
      <Dialog.Portal>
        <Dialog.Overlay
          className="fixed inset-0 z-[250] animate-fade-in"
          style={{ backgroundColor: 'rgba(0,0,0,0.65)' }}
        />
        <Dialog.Content
          className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-2xl shadow-2xl z-[300] w-[92vw] max-w-4xl max-h-[88vh] overflow-hidden flex flex-col animate-scale-in"
          style={{
            backgroundColor: 'var(--color-background)',
            border: '1px solid var(--color-border)',
          }}
        >
          {/* ── Header ─────────────────────────────────────────────── */}
          <div
            className="flex items-center justify-between px-6 py-4"
            style={{ borderBottom: '1px solid var(--color-border)' }}
          >
            <div className="flex items-center gap-3">
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center"
                style={{ backgroundColor: 'color-mix(in srgb, var(--color-accent) 15%, transparent)' }}
              >
                <Settings className="w-4.5 h-4.5" style={{ color: 'var(--color-accent)' }} />
              </div>
              <div>
                <Dialog.Title className="text-base font-semibold" style={{ color: 'var(--color-text-primary)' }}>
                  {t('settings.title')}
                </Dialog.Title>
                <Dialog.Description className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                  {t('settings.description')}
                </Dialog.Description>
              </div>
            </div>
            <Dialog.Close
              className="rounded-xl p-2 transition-colors"
              style={{ color: 'var(--color-text-secondary)' }}
              onMouseOver={(e) => {
                ;(e.currentTarget as HTMLButtonElement).style.backgroundColor = 'var(--color-surface)'
                ;(e.currentTarget as HTMLButtonElement).style.color = 'var(--color-text-primary)'
              }}
              onMouseOut={(e) => {
                ;(e.currentTarget as HTMLButtonElement).style.backgroundColor = 'transparent'
                ;(e.currentTarget as HTMLButtonElement).style.color = 'var(--color-text-secondary)'
              }}
            >
              <X className="w-4 h-4" />
            </Dialog.Close>
          </div>

          {/* ── Tabs ───────────────────────────────────────────────── */}
          <Tabs.Root
            value={settingsActiveTab}
            onValueChange={setSettingsActiveTab}
            className="flex-1 flex overflow-hidden"
          >
            {/* Sidebar nav */}
            <Tabs.List
              className="flex flex-col gap-0.5 p-3 w-52 overflow-y-auto flex-shrink-0"
              style={{
                backgroundColor: 'var(--color-surface)',
                borderRight: '1px solid var(--color-border)',
              }}
            >
              {tabs.map((tab) => {
                const Icon = tab.icon
                return (
                  <Tabs.Trigger
                    key={tab.id}
                    value={tab.id}
                    className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-all text-left w-full focus:outline-none"
                    style={
                      settingsActiveTab === tab.id
                        ? {
                            backgroundColor: 'color-mix(in srgb, var(--color-accent) 12%, var(--color-background))',
                            color: 'var(--color-accent)',
                          }
                        : { color: 'var(--color-text-secondary)' }
                    }
                    onMouseOver={(e) => {
                      if (settingsActiveTab !== tab.id) {
                        ;(e.currentTarget as HTMLButtonElement).style.backgroundColor = 'var(--color-background)'
                        ;(e.currentTarget as HTMLButtonElement).style.color = 'var(--color-text-primary)'
                      }
                    }}
                    onMouseOut={(e) => {
                      if (settingsActiveTab !== tab.id) {
                        ;(e.currentTarget as HTMLButtonElement).style.backgroundColor = 'transparent'
                        ;(e.currentTarget as HTMLButtonElement).style.color = 'var(--color-text-secondary)'
                      }
                    }}
                  >
                    <Icon className="w-4 h-4 flex-shrink-0" />
                    <span className="truncate">{tab.label}</span>
                  </Tabs.Trigger>
                )
              })}
            </Tabs.List>

            {/* Tab panels */}
            <div className="flex-1 overflow-y-auto" style={{ backgroundColor: 'var(--color-background)' }}>
              <Tabs.Content value="appearance" className="p-6">
                <AppearanceTab />
              </Tabs.Content>
              <Tabs.Content value="language" className="p-6">
                <LanguageTab />
              </Tabs.Content>
              <Tabs.Content value="shortcuts" className="p-6">
                <KeyboardShortcutsTab />
              </Tabs.Content>
              <Tabs.Content value="templates" className="p-6">
                <TemplatesTab />
              </Tabs.Content>
              <Tabs.Content value="assets" className="p-6">
                <AssetsTab />
              </Tabs.Content>
              <Tabs.Content value="statistics" className="p-6">
                <StatisticsTab />
              </Tabs.Content>
              {isMobile && (
                <Tabs.Content value="mobile-storage" className="p-6">
                  <MobileStorageSettings />
                </Tabs.Content>
              )}
              <Tabs.Content value="data" className="p-6">
                <DataManagementTab />
              </Tabs.Content>
              <Tabs.Content value="help" className="p-6">
                <HelpTab />
              </Tabs.Content>
              <Tabs.Content value="feedback" className="p-6">
                <FeedbackTab />
              </Tabs.Content>
              <Tabs.Content value="about" className="p-6">
                <AboutTab />
              </Tabs.Content>
            </div>
          </Tabs.Root>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
