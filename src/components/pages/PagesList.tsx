import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { motion } from 'framer-motion'
import { useNotesStore } from '@/store/useNotesStore'
import { useAppStore } from '@/store/useAppStore'
import { useGit } from '@/hooks/useGit'
import { Button } from '@/components/ui/Button'
import { PageContextMenu } from './PageContextMenu'
import type { Note } from '@/types/note'
import { ChevronRight, ChevronDown, Plus, Star, FileText, AlertCircle, MoreHorizontal } from 'lucide-react'
import { getFileStatusColor } from '@/utils/gitStatusUtils'

interface PagesListProps {
  projectId: string
}

export function PagesList({ projectId }: PagesListProps) {
  const { t } = useTranslation()
  const { getProjectPages, selectNote, selectedNoteId, createPageFromTemplate } = useNotesStore()
  const { setShowCreatePageModal } = useAppStore()

  const pages = getProjectPages(projectId, null) // Get root level pages

  const handleCreatePage = () => {
    setShowCreatePageModal(true)
  }

  const handleQuickCreateBlankPage = () => {
    const newPageId = createPageFromTemplate(projectId, 'blank')
    selectNote(newPageId)
  }

  if (pages.length === 0) {
    return (
      <div className="p-4 text-center">
        <div className="text-text-secondary text-sm mb-4">
          <FileText className="w-12 h-12 mx-auto mb-2 opacity-50" />
          <p className="font-medium">{t('pages.empty')}</p>
          <p className="text-xs mt-1">{t('pages.emptyDescription')}</p>
        </div>
        <div className="space-y-2">
          <Button onClick={handleQuickCreateBlankPage} size="sm" className="w-full">
            <Plus className="w-4 h-4 mr-2" />
            Crear página en blanco
          </Button>
          <Button onClick={handleCreatePage} size="sm" variant="outline" className="w-full">
            <FileText className="w-4 h-4 mr-2" />
            Desde plantilla
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-1">
      {/* New Page Buttons */}
      <div className="p-2 space-y-1">
        {/* Quick create blank page */}
        <Button
          onClick={handleQuickCreateBlankPage}
          size="sm"
          variant="ghost"
          className="w-full justify-start"
        >
          <Plus className="w-4 h-4 mr-2" />
          {t('pages.newPage')}
        </Button>

        {/* Create from template */}
        <Button
          onClick={handleCreatePage}
          size="sm"
          variant="ghost"
          className="w-full justify-start text-xs text-text-secondary"
        >
          <FileText className="w-3.5 h-3.5 mr-2" />
          Desde plantilla
        </Button>
      </div>

      {/* Pages List */}
      <div className="space-y-0.5">
        {pages.map((page) => (
          <PageItem
            key={page.id}
            page={page}
            projectId={projectId}
            isSelected={selectedNoteId === page.id}
            onSelect={() => selectNote(page.id)}
          />
        ))}
      </div>
    </div>
  )
}

// Individual Page Item Component
interface PageItemProps {
  page: Note
  projectId: string
  isSelected: boolean
  onSelect: () => void
  level?: number
}

function PageItem({ page, projectId, isSelected, onSelect, level = 0 }: PageItemProps) {
  const { getPagesByParent, selectNote, selectedNoteId } = useNotesStore()
  const [isExpanded, setIsExpanded] = useState(false)

  // HU-073: Get Git status for this file
  const { isRepo, getFileStatus } = useGit({ autoRefresh: true })

  const childPages = getPagesByParent(page.id, projectId)
  const hasChildren = childPages.length > 0

  // Get Git status for this page file
  const pageFileName = `${page.id}.md`
  const fileStatus = isRepo ? getFileStatus?.(pageFileName) : undefined
  const statusColor = fileStatus ? getFileStatusColor(fileStatus.status, fileStatus.staged) : null

  return (
    <div>
      {/* Page Item */}
      <div className="relative group">
        <motion.button
          onClick={onSelect}
          whileHover={{ scale: 1.01 }}
          transition={{ duration: 0.15 }}
          className={`w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-all ${
            isSelected
              ? 'bg-accent/20 text-accent shadow-sm'
              : 'text-text-primary hover:bg-accent/5 hover:text-text-primary'
          }`}
          style={{ paddingLeft: `${12 + level * 16}px` }}
        >
          {/* Expand/Collapse Button */}
          {hasChildren && (
            <button
              onClick={(e) => {
                e.stopPropagation()
                setIsExpanded(!isExpanded)
              }}
              className="flex-shrink-0 p-0.5 hover:bg-accent/10 rounded transition-colors"
              aria-label={isExpanded ? 'Collapse' : 'Expand'}
            >
              <ChevronRight
                className={`w-3.5 h-3.5 transition-transform duration-200 ${
                  isExpanded ? 'rotate-90' : ''
                }`}
              />
            </button>
          )}

          {/* Spacer for pages without children to align with those that have */}
          {!hasChildren && <div className="w-4 flex-shrink-0" />}

          {/* Page Icon */}
          <span className="text-base flex-shrink-0">{page.icon}</span>

          {/* Page Title */}
          <span className="flex-1 text-left truncate">
            {page.title || 'Sin título'}
          </span>

          {/* Favorite Star */}
          {page.isFavorite && (
            <Star className="w-3 h-3 fill-current text-yellow-500 flex-shrink-0" />
          )}

          {/* HU-073: Git Status Indicator */}
          {fileStatus && statusColor && fileStatus.status !== 'unmodified' && (
            <div
              className={`flex items-center gap-1 ${statusColor.textClass}`}
              title={`${fileStatus.staged ? 'Staged: ' : ''}${fileStatus.status}`}
            >
              {fileStatus.status === 'conflicted' ? (
                <AlertCircle className="w-3 h-3" />
              ) : (
                <span className="text-xs">{statusColor.icon}</span>
              )}
            </div>
          )}
        </motion.button>

        {/* Context Menu Button (3 dots) - Only in Electron and on hover */}
        {window.electronAPI && (
          <div className="absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity">
            <PageContextMenu page={page} projectId={projectId}>
              <button
                type="button"
                className="p-1 hover:bg-accent/10 rounded transition-colors"
                onClick={(e) => e.stopPropagation()}
              >
                <MoreHorizontal className="w-4 h-4 text-text-secondary hover:text-text-primary" />
              </button>
            </PageContextMenu>
          </div>
        )}
      </div>

      {/* Child Pages */}
      {hasChildren && isExpanded && (
        <div className="mt-0.5 space-y-0.5">
          {childPages.map((childPage) => (
            <PageItem
              key={childPage.id}
              page={childPage}
              projectId={projectId}
              isSelected={selectedNoteId === childPage.id}
              onSelect={() => selectNote(childPage.id)}
              level={level + 1}
            />
          ))}
        </div>
      )}
    </div>
  )
}
