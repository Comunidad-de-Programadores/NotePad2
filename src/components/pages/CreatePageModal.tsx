import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { motion } from 'framer-motion'
import { useAppStore } from '@/store/useAppStore'
import { useNotesStore } from '@/store/useNotesStore'
import { Button } from '@/components/ui/Button'
import { ImportModal } from './ImportModal'
import { type PageTemplate } from '@/types/note'
import * as Dialog from '@radix-ui/react-dialog'
import { X, FileText, List, Users, CheckSquare, Upload, BookOpen, Briefcase, FileCode, Bug } from 'lucide-react'

// Template configurations with icons and descriptions
const TEMPLATES: Array<{
  id: PageTemplate
  icon: React.ReactNode
  translationKey: string
}> = [
  { id: 'blank', icon: <FileText className="w-6 h-6" />, translationKey: 'blank' },
  { id: 'meeting', icon: <Users className="w-6 h-6" />, translationKey: 'meeting' },
  { id: 'daily-journal', icon: <BookOpen className="w-6 h-6" />, translationKey: 'dailyJournal' },
  { id: 'project-plan', icon: <Briefcase className="w-6 h-6" />, translationKey: 'projectPlan' },
  { id: 'documentation', icon: <FileCode className="w-6 h-6" />, translationKey: 'documentation' },
  { id: 'bug-report', icon: <Bug className="w-6 h-6" />, translationKey: 'bugReport' },
  { id: 'tasks', icon: <CheckSquare className="w-6 h-6" />, translationKey: 'tasks' },
  { id: 'table-of-contents', icon: <List className="w-6 h-6" />, translationKey: 'tableOfContents' },
]

export function CreatePageModal() {
  const { t } = useTranslation()
  const { showCreatePageModal, setShowCreatePageModal } = useAppStore()
  const { createPageFromTemplate, createPageFromCustomTemplate, selectNote, selectedProjectId, customTemplates } = useNotesStore()

  const [selectedTemplate, setSelectedTemplate] = useState<PageTemplate | 'custom'>('blank')
  const [selectedCustomTemplateId, setSelectedCustomTemplateId] = useState<string | null>(null)
  const [showImportModal, setShowImportModal] = useState(false)

  // Reset form when modal closes
  useEffect(() => {
    if (!showCreatePageModal) {
      setTimeout(() => {
        setSelectedTemplate('blank')
        setSelectedCustomTemplateId(null)
      }, 300) // Wait for modal close animation
    }
  }, [showCreatePageModal])

  const handleCreate = () => {
    if (!selectedProjectId) {
      console.warn('No project selected')
      return
    }

    let newPageId: string

    // Create page from custom or built-in template
    if (selectedTemplate === 'custom' && selectedCustomTemplateId) {
      newPageId = createPageFromCustomTemplate(selectedProjectId, selectedCustomTemplateId)
    } else if (selectedTemplate !== 'custom') {
      newPageId = createPageFromTemplate(selectedProjectId, selectedTemplate as PageTemplate)
    } else {
      console.warn('No template selected')
      return
    }

    // Select the newly created page and close modal
    selectNote(newPageId)
    setShowCreatePageModal(false)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      handleCreate()
    } else if (e.key === 'Escape') {
      setShowCreatePageModal(false)
    }
  }

  return (
    <Dialog.Root open={showCreatePageModal} onOpenChange={setShowCreatePageModal}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-overlay backdrop-blur-sm z-50" />
        <Dialog.Content
          className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-background border border-border rounded-lg shadow-xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto z-50"
          onKeyDown={handleKeyDown}
        >
          <div className="flex items-start justify-between mb-6">
            <div>
              <Dialog.Title className="text-2xl font-bold text-text-primary">
                {t('pages.createPage')}
              </Dialog.Title>
              <p className="text-sm text-text-secondary mt-1">
                {t('pages.templates.title')}
              </p>
            </div>
            <Dialog.Close asChild>
              <Button variant="ghost" size="icon">
                <X className="w-5 h-5" />
              </Button>
            </Dialog.Close>
          </div>

          {/* Import Option */}
          <div className="mb-4">
            <motion.button
              type="button"
              onClick={() => {
                setShowImportModal(true)
                setShowCreatePageModal(false)
              }}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
              className="w-full p-4 rounded-lg border-2 border-dashed border-border bg-background-secondary hover:border-accent hover:bg-accent/5 transition-all text-left"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-accent/10 text-accent">
                  <Upload className="w-6 h-6" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-text-primary mb-1">
                    Importar desde archivo
                  </h3>
                  <p className="text-sm text-text-secondary">
                    Importar contenido desde Markdown, HTML, Word, PDF o JSON
                  </p>
                </div>
              </div>
            </motion.button>
          </div>

          {/* Divider */}
          <div className="relative mb-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border"></div>
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-background px-2 text-text-secondary">
                O crear desde plantilla
              </span>
            </div>
          </div>

          {/* Built-in Templates */}
          <div className="mb-6">
            <h3 className="text-sm font-semibold text-text-primary mb-3">
              Plantillas predefinidas
            </h3>
            <div className="grid grid-cols-2 gap-3">
              {TEMPLATES.map((template) => (
                <motion.button
                  key={template.id}
                  type="button"
                  onClick={() => {
                    setSelectedTemplate(template.id)
                    setSelectedCustomTemplateId(null)
                  }}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className={`p-4 rounded-lg border-2 transition-all text-left cursor-pointer ${
                    selectedTemplate === template.id && selectedCustomTemplateId === null
                      ? 'border-accent bg-accent/10'
                      : 'border-border bg-surface hover:border-accent/50'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`p-2 rounded-lg ${
                        selectedTemplate === template.id && selectedCustomTemplateId === null
                          ? 'bg-accent text-text-on-accent'
                          : 'bg-surface-tertiary text-text-secondary'
                      }`}
                    >
                      {template.icon}
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-text-primary mb-1">
                        {t(`pages.templates.${template.translationKey}`)}
                      </h3>
                      <p className="text-sm text-text-secondary line-clamp-2">
                        {t(`pages.templates.${template.translationKey}Description`)}
                      </p>
                    </div>
                  </div>
                </motion.button>
              ))}
            </div>
          </div>

          {/* Custom Templates */}
          {customTemplates.length > 0 && (
            <div className="mb-6">
              <h3 className="text-sm font-semibold text-text-primary mb-3">
                Plantillas personalizadas
              </h3>
              <div className="grid grid-cols-2 gap-3">
                {customTemplates.map((template) => (
                  <motion.button
                    key={template.id}
                    type="button"
                    onClick={() => {
                      setSelectedTemplate('custom')
                      setSelectedCustomTemplateId(template.id)
                    }}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className={`p-4 rounded-lg border-2 transition-all text-left cursor-pointer ${
                      selectedCustomTemplateId === template.id
                        ? 'border-accent bg-accent/10'
                        : 'border-border bg-surface hover:border-accent/50'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`p-2 rounded-lg text-2xl ${
                          selectedCustomTemplateId === template.id
                            ? 'bg-accent text-text-on-accent'
                            : 'bg-surface-tertiary text-text-primary'
                        }`}
                      >
                        {template.icon}
                      </div>
                      <div className="flex-1">
                        <h3 className="font-semibold text-text-primary mb-1">
                          {template.name}
                        </h3>
                        <p className="text-sm text-text-secondary line-clamp-2">
                          {template.description}
                        </p>
                      </div>
                    </div>
                  </motion.button>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-2">
            <Button variant="outline" onClick={() => setShowCreatePageModal(false)}>
              {t('common.cancel')}
            </Button>
            <Button onClick={handleCreate} disabled={!selectedProjectId}>
              {t('common.create')}
            </Button>
          </div>

          {/* Helper text */}
          <div className="mt-3 text-xs text-text-secondary text-center">
            {t('common.create')} (Ctrl/Cmd + Enter)
          </div>
        </Dialog.Content>
      </Dialog.Portal>

      <ImportModal
        isOpen={showImportModal}
        onClose={() => {
          setShowImportModal(false)
          setShowCreatePageModal(true)
        }}
        projectId={selectedProjectId || ''}
      />
    </Dialog.Root>
  )
}
