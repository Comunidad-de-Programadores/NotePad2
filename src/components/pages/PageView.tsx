import { useTranslation } from 'react-i18next'
import { useNotesStore } from '@/store/useNotesStore'
import { useAppStore } from '@/store/useAppStore'
import { PageHeader } from './PageHeader'
import { PageProperties } from './PageProperties'
import { PageEditor } from './PageEditor'
import { PageActions } from './PageActions'
import { TableOfContents } from './TableOfContents'
import { VersionHistoryModal } from './VersionHistoryModal'
import { Plus } from 'lucide-react'

export function PageView() {
  const { t } = useTranslation()
  const { notes, selectedNoteId, selectedProjectId } = useNotesStore()
  const { tocPanelOpen, focusModeEnabled, setShowCreatePageModal } = useAppStore()

  // Find the selected page
  const selectedPage = notes.find((note) => note.id === selectedNoteId)

  // If no page is selected, show empty state
  if (!selectedPage) {
    const hasProject = !!selectedProjectId
    return (
      <div className="flex flex-col items-center justify-center h-full text-center p-8 select-none">
        {/* Illustrated SVG */}
        <div className="mb-8 opacity-80">
          <svg width="160" height="140" viewBox="0 0 160 140" fill="none" xmlns="http://www.w3.org/2000/svg">
            {/* Notebook background */}
            <rect x="28" y="16" width="104" height="112" rx="8" fill="var(--color-surface)" stroke="var(--color-border)" strokeWidth="1.5" />
            {/* Spine */}
            <rect x="28" y="16" width="16" height="112" rx="4" fill="var(--color-accent)" fillOpacity="0.15" />
            <line x1="44" y1="16" x2="44" y2="128" stroke="var(--color-accent)" strokeOpacity="0.3" strokeWidth="1" />
            {/* Spiral rings */}
            {[28, 46, 64, 82, 100].map((y, i) => (
              <ellipse key={i} cx="44" cy={y} rx="5" ry="4" fill="none" stroke="var(--color-border-hover)" strokeWidth="1.5" />
            ))}
            {/* Page lines */}
            <rect x="56" y="36" width="64" height="3" rx="1.5" fill="var(--color-border)" />
            <rect x="56" y="48" width="48" height="3" rx="1.5" fill="var(--color-border)" fillOpacity="0.7" />
            <rect x="56" y="60" width="56" height="3" rx="1.5" fill="var(--color-border)" fillOpacity="0.5" />
            <rect x="56" y="72" width="36" height="3" rx="1.5" fill="var(--color-border)" fillOpacity="0.3" />
            {/* Pencil */}
            <g transform="translate(98, 68) rotate(30)">
              <rect x="-4" y="-28" width="8" height="40" rx="1" fill="var(--color-accent)" fillOpacity="0.8" />
              <polygon points="-4,12 4,12 0,22" fill="var(--color-surface-secondary)" />
              <rect x="-4" y="-28" width="8" height="8" rx="1" fill="var(--color-border-hover)" />
              <line x1="0" y1="18" x2="0" y2="22" stroke="var(--color-text-secondary)" strokeWidth="1.5" strokeLinecap="round" />
            </g>
            {/* Plus badge */}
            {hasProject && (
              <>
                <circle cx="126" cy="110" r="16" fill="var(--color-accent)" />
                <line x1="126" y1="103" x2="126" y2="117" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
                <line x1="119" y1="110" x2="133" y2="110" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
              </>
            )}
          </svg>
        </div>

        <h2 className="text-xl font-bold text-text-primary mb-2">
          {hasProject ? t('pages.empty') : t('projects.empty')}
        </h2>
        <p className="text-sm text-text-secondary max-w-xs mb-6">
          {hasProject
            ? t('pages.emptyDescription')
            : t('projects.emptyDescription')}
        </p>

        {hasProject && (
          <button
            onClick={() => setShowCreatePageModal(true)}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-sm font-semibold shadow-md shadow-accent/20 transition-all hover:scale-105 active:scale-95"
          >
            <Plus className="w-4 h-4" />
            Crear primera página
          </button>
        )}
      </div>
    )
  }

  return (
    <div className="h-full overflow-y-auto scroll-smooth">
      <div className="flex gap-6">
        {/* Main content */}
        <div className={`flex-1 ${
          focusModeEnabled
            ? 'max-w-[680px]'
            : tocPanelOpen
              ? 'max-w-3xl'
              : 'max-w-4xl'
        } mx-auto p-8 pt-10`}>
          <div className="space-y-6">
            {/* Page header with actions */}
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                {/* Page Header (Title + icon inline, with auto-save) */}
                <PageHeader page={selectedPage} />
              </div>

              {/* Page Actions Menu - hidden in focus mode */}
              {!focusModeEnabled && <PageActions page={selectedPage} />}
            </div>

            {/* Page Properties (Collapsible metadata panel) - hidden in focus mode */}
            {!focusModeEnabled && <PageProperties page={selectedPage} />}

            {/* Page Editor (TipTap rich text editor) */}
            <PageEditor page={selectedPage} />
          </div>
        </div>

        {/* Table of Contents Sidebar - hidden in focus mode */}
        {tocPanelOpen && !focusModeEnabled && (
          <div className="w-80 p-6 border-l border-border">
            <TableOfContents noteId={selectedPage.id} content={selectedPage.content} />
          </div>
        )}
      </div>

      {/* Version History Modal */}
      <VersionHistoryModal noteId={selectedPage.id} />
    </div>
  )
}
