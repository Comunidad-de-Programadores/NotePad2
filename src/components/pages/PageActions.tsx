/**
 * Page Actions Component
 * Action menu for page operations (version history, etc.)
 * Module 11: HU-042
 */

import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { MoreHorizontal, History, Download, Copy, List, Save } from 'lucide-react'
import { useAppStore } from '@/store/useAppStore'
import { ExportModal } from './ExportModal'
import { SaveAsTemplateModal } from './SaveAsTemplateModal'
import type { Note } from '@/types/note'

interface PageActionsProps {
  page: Note
}

export function PageActions({ page }: PageActionsProps) {
  const { setShowVersionHistoryModal, tocPanelOpen, setTocPanelOpen } = useAppStore()

  const [isOpen, setIsOpen] = useState(false)
  const [showExportModal, setShowExportModal] = useState(false)
  const [showSaveAsTemplateModal, setShowSaveAsTemplateModal] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen])

  const handleVersionHistory = () => {
    setShowVersionHistoryModal(true)
    setIsOpen(false)
  }

  const handleExport = () => {
    setShowExportModal(true)
    setIsOpen(false)
  }

  const handleDuplicate = () => {
    // This would need to be implemented with a store action
    console.log('Duplicate page:', page.id)
    setIsOpen(false)
  }

  const handleSaveAsTemplate = () => {
    setShowSaveAsTemplateModal(true)
    setIsOpen(false)
  }

  const handleToggleToc = () => {
    setTocPanelOpen(!tocPanelOpen)
    setIsOpen(false)
  }

  return (
    <div ref={menuRef} className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="p-2 hover:bg-background-secondary rounded-lg transition-colors"
        title="Acciones de página"
      >
        <MoreHorizontal className="w-5 h-5 text-text-secondary" />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -10 }}
            transition={{ duration: 0.1 }}
            className="absolute right-0 top-full mt-2 w-56 bg-background-primary border border-border rounded-lg shadow-lg overflow-hidden z-50"
          >
            <div className="py-1">
              <button
                onClick={handleToggleToc}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-text-primary hover:bg-background-secondary transition-colors"
              >
                <List className="w-4 h-4 text-text-secondary" />
                <div className="flex-1 text-left">
                  <div className="font-medium">
                    {tocPanelOpen ? 'Ocultar tabla de contenidos' : 'Mostrar tabla de contenidos'}
                  </div>
                </div>
              </button>

              <button
                onClick={handleVersionHistory}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-text-primary hover:bg-background-secondary transition-colors"
              >
                <History className="w-4 h-4 text-text-secondary" />
                <div className="flex-1 text-left">
                  <div className="font-medium">Ver historial</div>
                  <div className="text-xs text-text-secondary">
                    {page.versions?.length || 0} versiones guardadas
                  </div>
                </div>
              </button>

              <div className="h-px bg-border my-1" />

              <button
                onClick={handleExport}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-text-primary hover:bg-background-secondary transition-colors"
              >
                <Download className="w-4 h-4 text-text-secondary" />
                <span>Exportar página</span>
              </button>

              <button
                onClick={handleDuplicate}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-text-primary hover:bg-background-secondary transition-colors"
              >
                <Copy className="w-4 h-4 text-text-secondary" />
                <span>Duplicar página</span>
              </button>

              <button
                onClick={handleSaveAsTemplate}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-text-primary hover:bg-background-secondary transition-colors"
              >
                <Save className="w-4 h-4 text-text-secondary" />
                <span>Guardar como plantilla</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <ExportModal
        isOpen={showExportModal}
        onClose={() => setShowExportModal(false)}
        page={page}
      />

      <SaveAsTemplateModal
        isOpen={showSaveAsTemplateModal}
        onClose={() => setShowSaveAsTemplateModal(false)}
        noteId={page.id}
      />
    </div>
  )
}
