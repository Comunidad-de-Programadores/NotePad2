import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Edit, Copy, Archive, ArchiveRestore, Trash2, Folder, Terminal, ClipboardCopy, Settings, HardDrive, FilePlus } from 'lucide-react'
import { useAppStore } from '@/store/useAppStore'
import { useNotesStore } from '@/store/useNotesStore'
import { useToast } from '@/contexts/ToastProvider'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import type { Project } from '@/types/note'
import GitSettingsModal from '@/components/git/GitSettingsModal'
import type { GitProjectConfig } from '@/types/git'
import { formatStorageSize } from '@/utils/formatStorage'

interface ProjectContextMenuProps {
  project: Project
  children: React.ReactNode
}

export function ProjectContextMenu({ project, children }: ProjectContextMenuProps) {
  const { t } = useTranslation()
  const { addToast } = useToast()
  const {
    setShowEditProjectModal,
    setEditingProjectId,
    setShowDeleteProjectModal,
    setDeletingProjectId,
    setShowCreatePageModal,
  } = useAppStore()
  const { duplicateProject, archiveProject, unarchiveProject, updateProject, selectProject } = useNotesStore()
  const [showGitSettings, setShowGitSettings] = useState(false)
  const [storageSize, setStorageSize] = useState<number | null>(null)
  const [loadingSize, setLoadingSize] = useState(false)

  // HU-098: Load project storage size
  useEffect(() => {
    const loadStorageSize = async () => {
      if (!window.electronAPI?.assets?.getProjectSize) return

      try {
        setLoadingSize(true)
        const result = await window.electronAPI.assets.getProjectSize(project.id)
        if (result.success && result.size !== undefined) {
          setStorageSize(result.size)
        }
      } catch (error) {
        console.error('Error loading storage size:', error)
      } finally {
        setLoadingSize(false)
      }
    }

    loadStorageSize()
  }, [project.id])

  const handleEdit = () => {
    setEditingProjectId(project.id)
    setShowEditProjectModal(true)
  }

  const handleDuplicate = () => {
    duplicateProject(project.id)
  }

  const handleArchive = () => {
    if (project.isArchived) {
      unarchiveProject(project.id)
    } else {
      archiveProject(project.id)
    }
  }

  const handleDelete = () => {
    setDeletingProjectId(project.id)
    setShowDeleteProjectModal(true)
  }

  const handleCreatePage = () => {
    // Select this project first
    selectProject(project.id)
    // Then open the create page modal
    setShowCreatePageModal(true)
  }

  // HU-064: File Explorer Integration
  const handleOpenFolder = async () => {
    if (!window.electronAPI) return

    try {
      const result = await window.electronAPI.fileSystem.getProjectPath(project.id)
      if (result.success && result.path) {
        await window.electronAPI.shell.openPath(result.path)
      }
    } catch (error) {
      console.error('Error opening folder:', error)
      addToast({ type: 'error', title: t('common.error') })
    }
  }

  const handleOpenTerminal = async () => {
    if (!window.electronAPI) return

    try {
      const result = await window.electronAPI.fileSystem.getProjectPath(project.id)
      if (result.success && result.path) {
        await window.electronAPI.shell.openTerminal(result.path)
      }
    } catch (error) {
      console.error('Error opening terminal:', error)
      addToast({ type: 'error', title: t('common.error') })
    }
  }

  const handleCopyPath = async () => {
    if (!window.electronAPI) return

    try {
      const result = await window.electronAPI.fileSystem.getProjectPath(project.id)
      if (result.success && result.path) {
        await window.electronAPI.clipboard.writeText(result.path)
        addToast({ type: 'success', title: t('common.pathCopied') })
      }
    } catch (error) {
      console.error('Error copying path:', error)
      addToast({ type: 'error', title: t('common.error') })
    }
  }

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>{children}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          className="min-w-[200px] bg-surface-secondary border-2 border-gray-300 dark:border-border rounded-lg shadow-2xl p-1 z-[9999] backdrop-blur-sm"
          sideOffset={5}
          align="end"
        >
          {/* HU-098: Storage Size Display */}
          {storageSize !== null && (
            <>
              <DropdownMenu.Label className="flex items-center gap-2 px-3 py-2 text-xs text-text-secondary">
                <HardDrive className="w-3 h-3" />
                <span>
                  {t('projects.storage')}: {loadingSize ? '...' : formatStorageSize(storageSize)}
                </span>
              </DropdownMenu.Label>
              <DropdownMenu.Separator className="h-px bg-border my-1" />
            </>
          )}

          <DropdownMenu.Item
            className="flex items-center gap-3 px-3 py-2 text-sm text-text-primary rounded-md outline-none cursor-pointer hover:bg-accent-light hover:text-accent-text transition-colors"
            onSelect={handleCreatePage}
          >
            <FilePlus className="w-4 h-4" />
            <span>{t('pages.createPage')}</span>
          </DropdownMenu.Item>

          <DropdownMenu.Item
            className="flex items-center gap-3 px-3 py-2 text-sm text-text-primary rounded-md outline-none cursor-pointer hover:bg-accent-light hover:text-accent-text transition-colors"
            onSelect={handleEdit}
          >
            <Edit className="w-4 h-4" />
            <span>{t('projects.edit')}</span>
          </DropdownMenu.Item>

          <DropdownMenu.Item
            className="flex items-center gap-3 px-3 py-2 text-sm text-text-primary rounded-md outline-none cursor-pointer hover:bg-accent-light hover:text-accent-text transition-colors"
            onSelect={handleDuplicate}
          >
            <Copy className="w-4 h-4" />
            <span>{t('projects.duplicate')}</span>
          </DropdownMenu.Item>

          <DropdownMenu.Separator className="h-px bg-border my-1" />

          {/* HU-064: File Explorer Integration */}
          {window.electronAPI && (
            <>
              <DropdownMenu.Item
                className="flex items-center gap-3 px-3 py-2 text-sm text-text-primary rounded-md outline-none cursor-pointer hover:bg-accent-light hover:text-accent-text transition-colors"
                onSelect={handleOpenFolder}
              >
                <Folder className="w-4 h-4" />
                <span>{t('projects.openFolder')}</span>
              </DropdownMenu.Item>

              <DropdownMenu.Item
                className="flex items-center gap-3 px-3 py-2 text-sm text-text-primary rounded-md outline-none cursor-pointer hover:bg-accent-light hover:text-accent-text transition-colors"
                onSelect={handleOpenTerminal}
              >
                <Terminal className="w-4 h-4" />
                <span>{t('projects.openTerminal')}</span>
              </DropdownMenu.Item>

              <DropdownMenu.Item
                className="flex items-center gap-3 px-3 py-2 text-sm text-text-primary rounded-md outline-none cursor-pointer hover:bg-accent-light hover:text-accent-text transition-colors"
                onSelect={handleCopyPath}
              >
                <ClipboardCopy className="w-4 h-4" />
                <span>{t('projects.copyPath')}</span>
              </DropdownMenu.Item>

              <DropdownMenu.Separator className="h-px bg-border my-1" />

              {/* HU-072: Git Settings */}
              <DropdownMenu.Item
                className="flex items-center gap-3 px-3 py-2 text-sm text-text-primary rounded-md outline-none cursor-pointer hover:bg-accent-light hover:text-accent-text transition-colors"
                onSelect={() => setShowGitSettings(true)}
              >
                <Settings className="w-4 h-4" />
                <span>Git Settings</span>
              </DropdownMenu.Item>

              <DropdownMenu.Separator className="h-px bg-border my-1" />
            </>
          )}

          <DropdownMenu.Item
            className="flex items-center gap-3 px-3 py-2 text-sm text-text-primary rounded-md outline-none cursor-pointer hover:bg-accent-light hover:text-accent-text transition-colors"
            onSelect={handleArchive}
          >
            {project.isArchived ? (
              <>
                <ArchiveRestore className="w-4 h-4" />
                <span>{t('projects.restore')}</span>
              </>
            ) : (
              <>
                <Archive className="w-4 h-4" />
                <span>{t('projects.archive')}</span>
              </>
            )}
          </DropdownMenu.Item>

          <DropdownMenu.Separator className="h-px bg-border my-1" />

          <DropdownMenu.Item
            className="flex items-center gap-3 px-3 py-2 text-sm text-error-text rounded-md outline-none cursor-pointer hover:bg-error-light transition-colors"
            onSelect={handleDelete}
          >
            <Trash2 className="w-4 h-4" />
            <span>{t('projects.delete')}</span>
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>

      {/* HU-072: Git Settings Modal */}
      <GitSettingsModal
        open={showGitSettings}
        onOpenChange={setShowGitSettings}
        projectId={project.id}
        projectName={project.name}
        currentConfig={project.gitConfig}
        onSave={(config: GitProjectConfig) => {
          updateProject(project.id, { gitConfig: config })
        }}
      />
    </DropdownMenu.Root>
  )
}
