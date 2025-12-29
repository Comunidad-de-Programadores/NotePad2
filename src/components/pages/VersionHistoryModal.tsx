/**
 * Version History Modal
 * Shows version history and allows restoration
 * Module 11: HU-042
 */

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Clock, RotateCcw, Eye, Download, AlertCircle } from 'lucide-react'
import { useNotesStore } from '@/store/useNotesStore'
import { useAppStore } from '@/store/useAppStore'
import { DiffViewer } from './DiffViewer'
import type { PageVersion } from '@/types/note'

interface VersionHistoryModalProps {
  noteId: string
}

export function VersionHistoryModal({ noteId }: VersionHistoryModalProps) {
  const { notes, getVersionHistory, restoreVersion } = useNotesStore()
  const { showVersionHistoryModal, setShowVersionHistoryModal, selectedVersionId, setSelectedVersionId } = useAppStore()

  const [showRestoreConfirm, setShowRestoreConfirm] = useState(false)
  const [viewMode, setViewMode] = useState<'list' | 'diff' | 'full'>('list')

  const note = notes.find((n) => n.id === noteId)
  const versions = getVersionHistory(noteId)
  const selectedVersion = versions.find((v) => v.id === selectedVersionId)

  if (!showVersionHistoryModal || !note) return null

  const formatTimestamp = (timestamp: number) => {
    const date = new Date(timestamp)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMs / 3600000)
    const diffDays = Math.floor(diffMs / 86400000)

    if (diffMins < 1) return 'Hace un momento'
    if (diffMins < 60) return `Hace ${diffMins} min`
    if (diffHours < 24) return `Hace ${diffHours}h`
    if (diffDays < 7) return `Hace ${diffDays}d`

    return date.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getChangeTypeLabel = (changeType: PageVersion['changeType']) => {
    switch (changeType) {
      case 'auto':
        return 'Auto-guardado'
      case 'manual':
        return 'Manual'
      case 'before-destructive':
        return 'Antes de cambio'
      default:
        return 'Versión'
    }
  }

  const handleRestore = () => {
    if (selectedVersionId) {
      restoreVersion(noteId, selectedVersionId)
      setShowRestoreConfirm(false)
      setSelectedVersionId(null)
      setShowVersionHistoryModal(false)
    }
  }

  const handleExport = (version: PageVersion) => {
    const blob = new Blob([version.content], { type: 'text/html' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${note.title}-${new Date(version.timestamp).toISOString()}.html`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleClose = () => {
    setShowVersionHistoryModal(false)
    setSelectedVersionId(null)
    setViewMode('list')
    setShowRestoreConfirm(false)
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-overlay z-50 flex items-center justify-center p-4"
        onClick={handleClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          className="bg-background-primary rounded-lg shadow-xl w-full max-w-4xl max-h-[80vh] flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-border">
            <div>
              <h2 className="text-xl font-bold text-text-primary">Historial de Versiones</h2>
              <p className="text-sm text-text-secondary mt-1">
                {versions.length} {versions.length === 1 ? 'versión' : 'versiones'}
              </p>
            </div>
            <button
              onClick={handleClose}
              className="p-2 hover:bg-background-secondary rounded-lg transition-colors"
            >
              <X className="w-5 h-5 text-text-secondary" />
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-hidden flex">
            {/* Versions list */}
            <div className="w-80 border-r border-border overflow-y-auto">
              {versions.length === 0 ? (
                <div className="p-6 text-center text-text-secondary">
                  <Clock className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>No hay versiones guardadas</p>
                  <p className="text-sm mt-2">
                    Las versiones se guardarán automáticamente cada 10 minutos
                  </p>
                </div>
              ) : (
                <div className="p-4 space-y-2">
                  {versions.map((version, index) => (
                    <button
                      key={version.id}
                      onClick={() => {
                        setSelectedVersionId(version.id)
                        setViewMode('diff')
                      }}
                      className={`w-full text-left p-3 rounded-lg transition-colors ${
                        selectedVersionId === version.id
                          ? 'bg-primary/10 border border-primary'
                          : 'hover:bg-background-secondary border border-transparent'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium text-text-primary">
                            {index === 0 ? 'Versión actual' : formatTimestamp(version.timestamp)}
                          </div>
                          <div className="text-xs text-text-secondary mt-1">
                            {getChangeTypeLabel(version.changeType)}
                          </div>
                          {version.changeDescription && (
                            <div className="text-xs text-text-secondary mt-1 truncate">
                              {version.changeDescription}
                            </div>
                          )}
                        </div>
                        <Clock className="w-4 h-4 text-text-secondary flex-shrink-0" />
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Version detail */}
            <div className="flex-1 overflow-y-auto">
              {!selectedVersion ? (
                <div className="flex items-center justify-center h-full text-text-secondary">
                  <div className="text-center">
                    <Eye className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>Selecciona una versión para ver los detalles</p>
                  </div>
                </div>
              ) : (
                <div className="p-6 space-y-4">
                  {/* View mode tabs */}
                  <div className="flex gap-2 border-b border-border">
                    <button
                      onClick={() => setViewMode('diff')}
                      className={`px-4 py-2 text-sm font-medium transition-colors ${
                        viewMode === 'diff'
                          ? 'text-primary border-b-2 border-primary'
                          : 'text-text-secondary hover:text-text-primary'
                      }`}
                    >
                      Cambios
                    </button>
                    <button
                      onClick={() => setViewMode('full')}
                      className={`px-4 py-2 text-sm font-medium transition-colors ${
                        viewMode === 'full'
                          ? 'text-primary border-b-2 border-primary'
                          : 'text-text-secondary hover:text-text-primary'
                      }`}
                    >
                      Vista completa
                    </button>
                  </div>

                  {/* Content */}
                  {viewMode === 'diff' ? (
                    <DiffViewer
                      oldContent={selectedVersion.content}
                      newContent={note.content}
                      showStats
                    />
                  ) : (
                    <div
                      className="prose prose-sm dark:prose-invert max-w-none"
                      dangerouslySetInnerHTML={{ __html: selectedVersion.content }}
                    />
                  )}

                  {/* Actions */}
                  <div className="flex gap-2 pt-4 border-t border-border">
                    <button
                      onClick={() => handleExport(selectedVersion)}
                      className="flex items-center gap-2 px-4 py-2 bg-background-secondary hover:bg-background-hover rounded-lg transition-colors text-sm font-medium"
                    >
                      <Download className="w-4 h-4" />
                      Exportar versión
                    </button>
                    {selectedVersionId !== versions[0]?.id && (
                      <button
                        onClick={() => setShowRestoreConfirm(true)}
                        className="flex items-center gap-2 px-4 py-2 bg-primary hover:bg-primary-hover text-white rounded-lg transition-colors text-sm font-medium ml-auto"
                      >
                        <RotateCcw className="w-4 h-4" />
                        Restaurar esta versión
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Restore confirmation dialog */}
          <AnimatePresence>
            {showRestoreConfirm && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-overlay flex items-center justify-center p-4"
                onClick={() => setShowRestoreConfirm(false)}
              >
                <motion.div
                  initial={{ scale: 0.95, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.95, opacity: 0 }}
                  className="bg-background-primary rounded-lg shadow-xl p-6 max-w-md"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-start gap-3">
                    <AlertCircle className="w-6 h-6 text-orange-500 flex-shrink-0" />
                    <div className="flex-1">
                      <h3 className="font-bold text-text-primary mb-2">
                        ¿Restaurar esta versión?
                      </h3>
                      <p className="text-sm text-text-secondary mb-4">
                        Se guardará el contenido actual antes de restaurar. Esta acción no se puede deshacer fácilmente.
                      </p>
                      <div className="flex gap-2 justify-end">
                        <button
                          onClick={() => setShowRestoreConfirm(false)}
                          className="px-4 py-2 text-sm font-medium text-text-primary hover:bg-background-secondary rounded-lg transition-colors"
                        >
                          Cancelar
                        </button>
                        <button
                          onClick={handleRestore}
                          className="px-4 py-2 text-sm font-medium bg-primary hover:bg-primary-hover text-white rounded-lg transition-colors"
                        >
                          Restaurar
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}
