import { useTranslation } from 'react-i18next'
import { useAppStore } from '@/store/useAppStore'
import * as Dialog from '@radix-ui/react-dialog'
import * as Tabs from '@radix-ui/react-tabs'
import { X, Palette, Globe, Keyboard, Database, Info, FileText, HelpCircle, MessageSquare, Smartphone, HardDrive, BarChart3 } from 'lucide-react'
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

  // Show mobile storage tab only on mobile platforms
  const isMobile = platform.type === 'android' || platform.type === 'ios'

  const tabs = [
    { id: 'appearance', label: t('settings.tabs.appearance'), icon: Palette },
    { id: 'language', label: t('settings.tabs.language'), icon: Globe },
    { id: 'shortcuts', label: t('settings.tabs.shortcuts'), icon: Keyboard },
    { id: 'templates', label: 'Plantillas', icon: FileText },
    { id: 'assets', label: t('settings.tabs.assets'), icon: HardDrive },
    { id: 'statistics', label: t('settings.tabs.statistics', 'Statistics'), icon: BarChart3 },
    ...(isMobile ? [{ id: 'mobile-storage', label: 'Almacenamiento', icon: Smartphone }] : []),
    { id: 'data', label: t('settings.tabs.data'), icon: Database },
    { id: 'help', label: t('settings.tabs.help'), icon: HelpCircle },
    { id: 'feedback', label: t('settings.tabs.feedback'), icon: MessageSquare },
    { id: 'about', label: t('settings.tabs.about'), icon: Info },
  ]

  return (
    <Dialog.Root open={showSettingsModal} onOpenChange={setShowSettingsModal}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/70 z-[250] animate-fade-in" />
        <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg shadow-2xl z-[300] w-[90vw] max-w-4xl max-h-[85vh] overflow-hidden flex flex-col animate-scale-in">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-border">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center">
                <Palette className="w-5 h-5 text-accent" />
              </div>
              <div>
                <Dialog.Title className="text-xl font-semibold text-text-primary">
                  {t('settings.title')}
                </Dialog.Title>
                <Dialog.Description className="text-sm text-text-secondary">
                  {t('settings.description')}
                </Dialog.Description>
              </div>
            </div>
            <Dialog.Close className="rounded-md p-2 hover:bg-surface transition-colors">
              <X className="w-5 h-5 text-text-secondary" />
            </Dialog.Close>
          </div>

          {/* Tabs Content */}
          <Tabs.Root
            value={settingsActiveTab}
            onValueChange={setSettingsActiveTab}
            className="flex-1 flex overflow-hidden"
          >
            {/* Tab List (Sidebar) */}
            <Tabs.List className="flex flex-col gap-1 p-4 bg-gray-50 dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 w-56 overflow-y-auto">
              {tabs.map((tab) => {
                const Icon = tab.icon
                return (
                  <Tabs.Trigger
                    key={tab.id}
                    value={tab.id}
                    className="flex items-center gap-3 px-4 py-3 rounded-md text-sm font-medium transition-all text-left data-[state=active]:bg-blue-100 dark:data-[state=active]:bg-blue-900/30 data-[state=active]:text-blue-600 dark:data-[state=active]:text-blue-400 data-[state=inactive]:text-gray-600 dark:data-[state=inactive]:text-gray-400 data-[state=inactive]:hover:bg-gray-200 dark:data-[state=inactive]:hover:bg-gray-700 data-[state=inactive]:hover:text-gray-900 dark:data-[state=inactive]:hover:text-gray-100"
                  >
                    <Icon className="w-4 h-4" />
                    <span>{tab.label}</span>
                  </Tabs.Trigger>
                )
              })}
            </Tabs.List>

            {/* Tab Panels */}
            <div className="flex-1 overflow-y-auto">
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
