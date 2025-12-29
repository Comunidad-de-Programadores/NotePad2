import { useTranslation } from 'react-i18next'
import { Eye, ClipboardCopy } from 'lucide-react'
import { useToast } from '@/contexts/ToastProvider'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import type { Note } from '@/types/note'

interface PageContextMenuProps {
  page: Note
  projectId: string
  children: React.ReactNode
}

export function PageContextMenu({ page, projectId, children }: PageContextMenuProps) {
  const { t } = useTranslation()
  const { addToast } = useToast()

  // HU-064: Reveal in file explorer
  const handleRevealInExplorer = async () => {
    if (!window.electronAPI) return

    try {
      const result = await window.electronAPI.fileSystem.getNotePath(projectId, page.id)
      if (result.success && result.path) {
        await window.electronAPI.shell.showItemInFolder(result.path)
      }
    } catch (error) {
      console.error('Error revealing in explorer:', error)
      addToast({ type: 'error', title: t('common.error') })
    }
  }

  // HU-064: Copy file path
  const handleCopyPath = async () => {
    if (!window.electronAPI) return

    try {
      const result = await window.electronAPI.fileSystem.getNotePath(projectId, page.id)
      if (result.success && result.path) {
        await window.electronAPI.clipboard.writeText(result.path)
        addToast({ type: 'success', title: t('common.pathCopied') })
      }
    } catch (error) {
      console.error('Error copying path:', error)
      addToast({ type: 'error', title: t('common.error') })
    }
  }

  // Only show context menu if running in Electron
  if (!window.electronAPI) {
    return <>{children}</>
  }

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>{children}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          className="min-w-[200px] bg-surface/95 backdrop-blur-sm border border-border rounded-lg shadow-xl p-1 z-50"
          sideOffset={5}
        >
          <DropdownMenu.Item
            className="flex items-center gap-3 px-3 py-2 text-sm text-text-primary rounded-md outline-none cursor-pointer hover:bg-accent/10 hover:text-accent transition-colors"
            onSelect={handleRevealInExplorer}
          >
            <Eye className="w-4 h-4" />
            <span>{t('pages.revealInExplorer')}</span>
          </DropdownMenu.Item>

          <DropdownMenu.Item
            className="flex items-center gap-3 px-3 py-2 text-sm text-text-primary rounded-md outline-none cursor-pointer hover:bg-accent/10 hover:text-accent transition-colors"
            onSelect={handleCopyPath}
          >
            <ClipboardCopy className="w-4 h-4" />
            <span>{t('pages.copyPath')}</span>
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}
