// HU-034: Mobile bottom navigation bar
import { useTranslation } from 'react-i18next'
import { Home, Search, FilePlus, Variable, Settings } from 'lucide-react'
import { useAppStore } from '@/store/useAppStore'
import { useNotesStore } from '@/store/useNotesStore'
import { Button } from '@/components/ui/Button'

export function BottomNavBar() {
  const { t } = useTranslation()
  const {
    setShowCreatePageModal,
    setSidebarSearchOpen,
  } = useAppStore()
  const { selectedProjectId } = useNotesStore()

  const navItems = [
    {
      icon: <Home className="w-5 h-5" />,
      label: t('sidebar.home'),
      onClick: () => {
        // Navigate to home
        window.scrollTo({ top: 0, behavior: 'smooth' })
      },
    },
    {
      icon: <Search className="w-5 h-5" />,
      label: t('sidebar.search'),
      onClick: () => setSidebarSearchOpen(true),
    },
    {
      icon: <FilePlus className="w-6 h-6" />,
      label: t('sidebar.newNote'),
      onClick: () => setShowCreatePageModal(true),
      primary: true,
      disabled: !selectedProjectId,
    },
    {
      icon: <Variable className="w-5 h-5" />,
      label: t('variables.title'),
      onClick: () => {
        // Open variables panel (will be implemented)
        const event = new CustomEvent('open-variables-panel')
        window.dispatchEvent(event)
      },
    },
    {
      icon: <Settings className="w-5 h-5" />,
      label: t('sidebar.settings'),
      onClick: () => {
        // Open settings (will be implemented)
        console.log('Settings clicked')
      },
    },
  ]

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-surface/98 backdrop-blur-md border-t border-border shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1)]">
      <div className="flex items-center justify-around h-16 px-2 safe-area-inset-bottom">
        {navItems.map((item, index) => (
          <Button
            key={index}
            variant={item.primary ? 'default' : 'ghost'}
            size="icon"
            onClick={item.onClick}
            disabled={item.disabled}
            className={`flex flex-col items-center justify-center gap-1 h-14 min-w-touch ${
              item.primary
                ? 'rounded-full w-14 h-14 -mt-6 shadow-lg'
                : 'flex-1 rounded-md'
            }`}
            title={item.label}
          >
            {item.icon}
            {!item.primary && (
              <span className="text-[10px] leading-none">{item.label}</span>
            )}
          </Button>
        ))}
      </div>
    </nav>
  )
}
