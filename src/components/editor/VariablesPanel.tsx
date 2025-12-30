import { useState, useRef, useEffect } from 'react'
import { useNotesStore } from '@/store/useNotesStore'
import { useAppStore } from '@/store/useAppStore'
import type { Variable } from '@/types/variable'
import { DEFAULT_CATEGORIES, MAX_VARIABLES_PER_DOCUMENT } from '@/types/variable'
import {
  X,
  Plus,
  Edit,
  Copy,
  Trash2,
  Download,
  Upload,
  Search,
  AlertTriangle,
  Globe,
  FileText,
  Info,
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/Button'

interface VariablesPanelProps {
  pageId: string
}

/**
 * Variables Panel Component (HU-028 to HU-031)
 * Right sidebar panel for managing variables
 */
export function VariablesPanel({ pageId }: VariablesPanelProps) {
  const { variablesPanelOpen, setVariablesPanelOpen, setEditingVariableId, setShowVariableModal } =
    useAppStore()
  const notes = useNotesStore((state) => state.notes)
  const {
    duplicateVariable,
    deleteVariable,
    exportVariables,
    importVariables,
    getVariableUsageCount,
    replaceVariableWithPlainText,
    duplicateGlobalVariable,
    deleteGlobalVariable,
    getAllVariables,
  } = useNotesStore()

  const [searchQuery, setSearchQuery] = useState('')
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('')
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null)
  const [deleteConfirmScope, setDeleteConfirmScope] = useState<'local' | 'global'>('local')
  const [cleanUnusedConfirm, setCleanUnusedConfirm] = useState(false)

  // Ref for search input to enable Ctrl+F shortcut
  const searchInputRef = useRef<HTMLInputElement>(null)

  // Debounce search query for better performance
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery)
    }, 300)

    return () => clearTimeout(timer)
  }, [searchQuery])

  // HU-101: Get current page and all variables (local + global)
  const currentPage = notes.find((n) => n.id === pageId)
  const projectId = currentPage?.projectId || ''
  const variables = getAllVariables(pageId) // Get both local and global variables

  // Filter variables by search (using debounced query for performance)
  const filteredVariables = variables.filter(
    (v) =>
      v.name.toLowerCase().includes(debouncedSearchQuery.toLowerCase()) ||
      v.value.toString().toLowerCase().includes(debouncedSearchQuery.toLowerCase())
  )

  // Organize variables by category
  const categorizedVariables = DEFAULT_CATEGORIES.map((category) => ({
    ...category,
    variables: filteredVariables.filter((v) => v.category === category.id),
  })).filter((cat) => cat.variables.length > 0)

  // Add uncategorized variables
  const uncategorized = filteredVariables.filter((v) => !v.category || v.category === '')
  if (uncategorized.length > 0) {
    categorizedVariables.push({
      id: 'other',
      name: 'OTRAS',
      icon: '📋',
      variables: uncategorized,
    } as any)
  }

  // Keyboard shortcuts for variables panel
  useEffect(() => {
    if (!variablesPanelOpen) return

    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl/Cmd + N to create new variable
      if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
        e.preventDefault()
        handleCreate()
      }

      // Ctrl/Cmd + F to focus search
      if ((e.ctrlKey || e.metaKey) && e.key === 'f') {
        e.preventDefault()
        searchInputRef.current?.focus()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [variablesPanelOpen, variables.length])

  // Handle create new variable
  const handleCreate = () => {
    if (variables.length >= MAX_VARIABLES_PER_DOCUMENT) {
      alert(`Máximo ${MAX_VARIABLES_PER_DOCUMENT} variables por documento`)
      return
    }
    setEditingVariableId(null)
    setShowVariableModal(true)
  }

  // Handle edit variable
  const handleEdit = (variableId: string) => {
    setEditingVariableId(variableId)
    setShowVariableModal(true)
  }

  // HU-101: Handle duplicate variable (local or global)
  const handleDuplicate = (variableId: string, scope?: 'local' | 'global') => {
    if (scope === 'global') {
      duplicateGlobalVariable(projectId, variableId)
    } else {
      duplicateVariable(pageId, variableId)
    }
  }

  // HU-101: Handle delete variable (local or global)
  const handleDelete = (variableId: string, scope?: 'local' | 'global') => {
    const usageCount = getVariableUsageCount(pageId, variableId)

    if (usageCount > 0) {
      setDeleteConfirmId(variableId)
      setDeleteConfirmScope(scope || 'local')
    } else {
      if (scope === 'global') {
        deleteGlobalVariable(projectId, variableId)
      } else {
        deleteVariable(pageId, variableId)
      }
    }
  }

  // Handle export variables
  const handleExport = () => {
    const data = exportVariables(pageId)
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `variables-${new Date().toISOString().split('T')[0]}.json`
    document.body.appendChild(a)
    a.click()

    // ✅ Cleanup with minimal delay to ensure click is processed
    setTimeout(() => {
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    }, 100)
  }

  // Handle import variables
  const handleImport = () => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'application/json'

    // Cleanup function to remove input element
    const cleanup = () => {
      input.remove()
      input.onchange = null
    }

    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (!file) {
        cleanup() // ✅ Cleanup even if no file selected
        return
      }

      const reader = new FileReader()
      reader.onload = (event) => {
        try {
          const data = JSON.parse(event.target?.result as string)
          importVariables(pageId, data)
        } catch (error) {
          alert('Error al importar variables. Verifica el formato del archivo.')
        } finally {
          cleanup() // ✅ Always cleanup after processing
        }
      }
      reader.onerror = () => {
        alert('Error al leer el archivo.')
        cleanup() // ✅ Cleanup on error
      }
      reader.readAsText(file)
    }

    // ✅ Cleanup if user cancels
    input.oncancel = cleanup
    input.click()
  }

  // Handle clean unused variables
  const handleCleanUnused = () => {
    const unusedVariables = variables.filter((v) => getVariableUsageCount(pageId, v.id) === 0)
    if (unusedVariables.length === 0) {
      alert('No hay variables sin usar')
      return
    }
    setCleanUnusedConfirm(true)
  }

  const executeCleanUnused = () => {
    const unusedVariables = variables.filter((v) => getVariableUsageCount(pageId, v.id) === 0)
    unusedVariables.forEach((v) => deleteVariable(pageId, v.id))
    setCleanUnusedConfirm(false)
  }

  const executeDelete = (replace: boolean) => {
    if (!deleteConfirmId) return

    if (replace) {
      // HU-100: Replace variable instances with plain text
      const count = replaceVariableWithPlainText(pageId, deleteConfirmId)
      console.log(`Replaced ${count} instance(s) with plain text`)
    }

    // HU-101: Delete from correct scope
    if (deleteConfirmScope === 'global') {
      deleteGlobalVariable(projectId, deleteConfirmId)
    } else {
      deleteVariable(pageId, deleteConfirmId)
    }
    setDeleteConfirmId(null)
  }

  // Format variable value for display
  const formatValue = (variable: Variable): string => {
    if (typeof variable.value === 'number') {
      if (variable.type === 'number') {
        return variable.value.toLocaleString()
      }
      return variable.value.toString()
    }
    return variable.value.toString()
  }

  if (!variablesPanelOpen) return null

  return (
    <>
      <AnimatePresence>
        <motion.div
          initial={{ x: 320 }}
          animate={{ x: 0 }}
          exit={{ x: 320 }}
          transition={{ type: 'spring', damping: 25, stiffness: 200 }}
          className="fixed right-0 top-0 h-full w-80 bg-white dark:bg-gray-900 border-l border-gray-200 dark:border-gray-700 shadow-xl z-40 flex flex-col"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <span className="text-lg">📌</span>
                <h2 className="text-lg font-semibold text-text-primary">VARIABLES</h2>
              </div>
              <div className="text-xs text-text-secondary">
                Ctrl+Shift+V para abrir/cerrar
              </div>
            </div>
            <button
              onClick={() => setVariablesPanelOpen(false)}
              className="text-text-secondary hover:text-text-primary transition-colors"
              title="Cerrar (Ctrl+Shift+V)"
              aria-label="Cerrar panel de variables"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Search */}
          <div className="p-4 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center gap-2 px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md">
              <Search className="w-4 h-4 text-text-secondary" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar variables... (Ctrl+F)"
                className="flex-1 bg-transparent outline-none text-sm text-text-primary placeholder:text-text-secondary"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="text-text-secondary hover:text-text-primary"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>

          {/* New Variable Button */}
          <div className="p-4 border-b border-gray-200 dark:border-gray-700">
            <button
              onClick={handleCreate}
              disabled={variables.length >= MAX_VARIABLES_PER_DOCUMENT}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium shadow-sm"
              title="Nueva Variable (Ctrl+N)"
              aria-label="Crear nueva variable"
            >
              <Plus className="w-5 h-5" />
              <span>Nueva Variable</span>
            </button>
            <div className="mt-2 text-xs text-center text-text-secondary">
              {variables.length} / {MAX_VARIABLES_PER_DOCUMENT} variables
            </div>
          </div>

          {/* Variables List */}
          <div className="flex-1 overflow-y-auto bg-white dark:bg-gray-900">
            {filteredVariables.length === 0 ? (
              <div className="p-8 text-center">
                <div className="text-4xl mb-3">📌</div>
                <div className="text-sm text-text-secondary">
                  {searchQuery
                    ? 'No se encontraron variables'
                    : 'No hay variables aún'}
                </div>
                {!searchQuery && (
                  <div className="text-xs text-text-tertiary mt-1">
                    Crea una variable para empezar
                  </div>
                )}
              </div>
            ) : (
              <div className="p-3 space-y-4">
                {categorizedVariables.map((category) => (
                  <div key={category.id}>
                    {/* Category Header */}
                    <div className="flex items-center gap-2 px-2 mb-2 text-xs font-semibold text-text-secondary">
                      <span>{category.icon}</span>
                      <span>{category.name}</span>
                    </div>

                    {/* Category Variables */}
                    <div className="space-y-2">
                      {category.variables.map((variable) => {
                        const usageCount = getVariableUsageCount(pageId, variable.id)
                        const displayValue = formatValue(variable)

                        return (
                          <div
                            key={variable.id}
                            className="group p-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg hover:border-blue-500 dark:hover:border-blue-400 transition-all hover:shadow-sm"
                          >
                            {/* Variable Header */}
                            <div className="flex items-start justify-between gap-2 mb-1">
                              <div className="flex-1 min-w-0">
                                <div className="font-mono text-sm font-medium text-text-primary truncate">
                                  @{variable.name}
                                </div>
                                <div className="flex items-center gap-2 mt-1 flex-wrap">
                                  <span className="text-xs px-1.5 py-0.5 bg-primary/10 text-primary rounded">
                                    {variable.type}
                                  </span>
                                  {/* HU-101: Scope indicator */}
                                  {variable.scope === 'global' ? (
                                    <span className="flex items-center gap-1 text-xs px-1.5 py-0.5 bg-blue-500/10 text-blue-600 rounded" title="Variable global (disponible en todo el proyecto)">
                                      <Globe className="w-3 h-3" />
                                      Global
                                    </span>
                                  ) : (
                                    <span className="flex items-center gap-1 text-xs px-1.5 py-0.5 bg-gray-500/10 text-gray-600 rounded" title="Variable local (solo en esta página)">
                                      <FileText className="w-3 h-3" />
                                      Local
                                    </span>
                                  )}
                                  <span className="text-xs text-text-secondary">
                                    {usageCount} {usageCount === 1 ? 'uso' : 'usos'}
                                  </span>
                                </div>
                              </div>

                              {/* Actions */}
                              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button
                                  onClick={() => handleEdit(variable.id)}
                                  className="p-1 text-text-secondary hover:text-primary rounded transition-colors"
                                  title="Editar"
                                >
                                  <Edit className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleDuplicate(variable.id, variable.scope)}
                                  className="p-1 text-text-secondary hover:text-primary rounded transition-colors"
                                  title="Duplicar"
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleDelete(variable.id, variable.scope)}
                                  className="p-1 text-text-secondary hover:text-red-500 rounded transition-colors"
                                  title="Eliminar"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            {/* Variable Value */}
                            <div className="text-sm text-text-primary font-medium mt-2 truncate">
                              {displayValue}
                            </div>

                            {/* Variable Description */}
                            {variable.description && (
                              <div className="text-xs text-text-secondary mt-1 line-clamp-2">
                                {variable.description}
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Footer Actions */}
          {variables.length > 0 && (
            <div className="p-4 border-t border-gray-200 dark:border-gray-700 space-y-2 bg-gray-50 dark:bg-gray-800">
              <button
                onClick={handleCleanUnused}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-white dark:hover:bg-gray-700 border border-gray-200 dark:border-gray-700 rounded-lg transition-colors font-medium"
              >
                <Trash2 className="w-4 h-4" />
                Limpiar variables no usadas
              </button>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleExport}
                  className="flex-1 flex items-center justify-center gap-2 px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-white dark:hover:bg-gray-700 border border-gray-200 dark:border-gray-700 rounded-lg transition-colors font-medium"
                >
                  <Download className="w-4 h-4" />
                  Exportar
                </button>
                <button
                  onClick={handleImport}
                  className="flex-1 flex items-center justify-center gap-2 px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-white dark:hover:bg-gray-700 border border-gray-200 dark:border-gray-700 rounded-lg transition-colors font-medium"
                >
                  <Upload className="w-4 h-4" />
                  Importar
                </button>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteConfirmId !== null} onOpenChange={() => setDeleteConfirmId(null)}>
        <DialogContent className="sm:max-w-md max-h-[85vh] overflow-hidden flex flex-col p-0">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-orange-500/10 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-orange-500" />
              </div>
              <div>
                <DialogTitle className="text-xl font-semibold text-text-primary">
                  Eliminar Variable
                </DialogTitle>
                <DialogDescription className="text-sm text-text-secondary mt-0.5">
                  Esta variable está siendo usada{' '}
                  {deleteConfirmId ? getVariableUsageCount(pageId, deleteConfirmId) : 0} vez
                  {deleteConfirmId && getVariableUsageCount(pageId, deleteConfirmId) !== 1 ? 'es' : ''}{' '}
                  en el documento.
                </DialogDescription>
              </div>
            </div>
            <DialogClose className="rounded-md p-2 hover:bg-surface transition-colors">
              <X className="w-5 h-5 text-text-secondary" />
            </DialogClose>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6">
            <div className="space-y-3">
              <Button
                onClick={() => executeDelete(true)}
                variant="outline"
                className="w-full justify-start"
              >
                <span className="flex-1 text-left">
                  Reemplazar con texto plano
                  <span className="block text-xs text-text-secondary">
                    Mantiene los valores actuales
                  </span>
                </span>
              </Button>
              <Button
                onClick={() => executeDelete(false)}
                variant="outline"
                className="w-full justify-start text-red-500 hover:text-red-600"
              >
                <span className="flex-1 text-left">
                  Eliminar todo
                  <span className="block text-xs opacity-70">
                    Elimina la variable y sus instancias
                  </span>
                </span>
              </Button>
            </div>
          </div>

          {/* Footer */}
          <div className="border-t border-gray-200 dark:border-gray-700 p-6">
            <DialogFooter>
              <Button onClick={() => setDeleteConfirmId(null)} variant="outline" size="sm">
                Cancelar
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      {/* Clean Unused Confirmation Dialog */}
      <Dialog open={cleanUnusedConfirm} onOpenChange={setCleanUnusedConfirm}>
        <DialogContent className="sm:max-w-md max-h-[85vh] overflow-hidden flex flex-col p-0">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-orange-500/10 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-orange-500" />
              </div>
              <div>
                <DialogTitle className="text-xl font-semibold text-text-primary">
                  Limpiar Variables No Usadas
                </DialogTitle>
                <DialogDescription className="text-sm text-text-secondary mt-0.5">
                  Eliminarás{' '}
                  {variables.filter((v) => getVariableUsageCount(pageId, v.id) === 0).length} variables
                  que no están siendo usadas en el documento.
                </DialogDescription>
              </div>
            </div>
            <DialogClose className="rounded-md p-2 hover:bg-surface transition-colors">
              <X className="w-5 h-5 text-text-secondary" />
            </DialogClose>
          </div>

          {/* Footer */}
          <div className="border-t border-gray-200 dark:border-gray-700 p-6">
            <DialogFooter>
              <Button onClick={() => setCleanUnusedConfirm(false)} variant="outline" size="sm">
                Cancelar
              </Button>
              <Button onClick={executeCleanUnused} size="sm" className="bg-orange-500 hover:bg-orange-600">
                Confirmar
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
