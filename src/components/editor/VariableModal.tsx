import { useState, useEffect } from 'react'
import { useNotesStore } from '@/store/useNotesStore'
import { useAppStore } from '@/store/useAppStore'
import type { VariableType, VariableScope } from '@/types/variable'
import { DEFAULT_CATEGORIES } from '@/types/variable'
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
import { cn } from '@/lib/utils'
import { AlertCircle, Calendar, Hash, Type, Palette, Clock, Globe, FileText, X } from 'lucide-react'

interface VariableModalProps {
  pageId: string
}

const VARIABLE_TYPES: { value: VariableType; label: string; icon: React.ReactNode }[] = [
  { value: 'text', label: 'Texto', icon: <Type className="w-4 h-4" /> },
  { value: 'number', label: 'Número', icon: <Hash className="w-4 h-4" /> },
  { value: 'date', label: 'Fecha', icon: <Calendar className="w-4 h-4" /> },
  { value: 'color', label: 'Color', icon: <Palette className="w-4 h-4" /> },
]

/**
 * Variable Modal Component (HU-028, HU-030)
 * Modal for creating and editing variables
 */
export function VariableModal({ pageId }: VariableModalProps) {
  const { showVariableModal, setShowVariableModal, editingVariableId, setEditingVariableId } =
    useAppStore()
  const notes = useNotesStore((state) => state.notes)
  const {
    addVariable,
    updateVariable,
    getVariableUsageCount,
    addGlobalVariable,
    updateGlobalVariable,
    getAllVariables
  } = useNotesStore()

  // Get current page and variables
  const currentPage = notes.find((n) => n.id === pageId)
  const projectId = currentPage?.projectId || ''
  const allVariables = getAllVariables(pageId) // HU-101: Get both local and global variables
  const editingVariable = editingVariableId
    ? allVariables.find((v) => v.id === editingVariableId)
    : null

  // Form state
  const [name, setName] = useState('')
  const [value, setValue] = useState<string | number>('')
  const [type, setType] = useState<VariableType>('text')
  const [scope, setScope] = useState<VariableScope>('local') // HU-101: Scope selector
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('')
  const [nameError, setNameError] = useState('')

  // Load editing variable data
  useEffect(() => {
    if (editingVariable) {
      setName(editingVariable.name)
      setValue(editingVariable.value)
      setType(editingVariable.type)
      setScope(editingVariable.scope || 'local') // HU-101
      setDescription(editingVariable.description || '')
      setCategory(editingVariable.category || '')
    } else {
      resetForm()
    }
  }, [editingVariable])

  const resetForm = () => {
    setName('')
    setValue('')
    setType('text')
    setScope('local') // HU-101
    setDescription('')
    setCategory('')
    setNameError('')
  }

  const handleClose = () => {
    setShowVariableModal(false)
    setEditingVariableId(null)
    resetForm()
  }

  const validateName = (value: string): boolean => {
    // Check if name is alphanumeric with underscores only
    const nameRegex = /^[a-zA-Z0-9_]+$/
    if (!value) {
      setNameError('El nombre es requerido')
      return false
    }
    if (!nameRegex.test(value)) {
      setNameError('Solo letras, números y guiones bajos')
      return false
    }

    // HU-101: Check if name already exists in the selected scope (except when editing the same variable)
    const nameExists = allVariables.some(
      (v) => v.name === value && v.id !== editingVariableId && v.scope === scope
    )
    if (nameExists) {
      setNameError('Este nombre ya está en uso en este ámbito')
      return false
    }

    // HU-101: Warn if name exists in the other scope
    const nameInOtherScope = allVariables.some(
      (v) => v.name === value && v.id !== editingVariableId && v.scope !== scope
    )
    if (nameInOtherScope) {
      setNameError(`Advertencia: existe una variable ${scope === 'local' ? 'global' : 'local'} con este nombre`)
      // Still allow it, just warn
    }

    if (!nameExists && !nameInOtherScope) {
      setNameError('')
    }

    return !nameExists
  }

  const handleNameChange = (newName: string) => {
    setName(newName)
    if (newName) {
      validateName(newName)
    } else {
      setNameError('')
    }
  }

  const handleSave = () => {
    if (!validateName(name)) {
      return
    }

    if (!value && value !== 0) {
      alert('El valor es requerido')
      return
    }

    let processedValue: string | number = value

    // Validate and process value based on type
    if (type === 'number') {
      const numValue = typeof value === 'string' ? parseFloat(value) : value
      if (isNaN(numValue)) {
        alert('El valor debe ser un número válido')
        return
      }
      processedValue = numValue
    }

    const variableData = {
      name,
      value: processedValue,
      type,
      scope, // HU-101
      description,
      category,
    }

    if (editingVariableId) {
      // HU-101: Update existing variable in the correct scope
      if (scope === 'global') {
        updateGlobalVariable(projectId, editingVariableId, variableData)
      } else {
        updateVariable(pageId, editingVariableId, variableData)
      }
    } else {
      // HU-101: Create new variable in the selected scope
      if (scope === 'global') {
        addGlobalVariable(projectId, variableData)
      } else {
        addVariable(pageId, variableData)
      }
    }

    handleClose()
  }

  const usageCount = editingVariableId
    ? getVariableUsageCount(pageId, editingVariableId)
    : 0

  // Format history timestamp
  const formatHistoryTime = (timestamp: number) => {
    const date = new Date(timestamp)
    return date.toLocaleString('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  return (
    <Dialog open={showVariableModal} onOpenChange={setShowVariableModal}>
      <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-hidden flex flex-col p-0">
        {/* Header with Icon */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center">
              <Palette className="w-5 h-5 text-accent" />
            </div>
            <div>
              <DialogTitle className="text-xl font-semibold text-text-primary">
                {editingVariable ? 'Editar Variable' : 'Nueva Variable'}
              </DialogTitle>
              <DialogDescription className="text-sm text-text-secondary mt-0.5">
                {editingVariable
                  ? `Edita los valores de la variable. ${usageCount} ${usageCount === 1 ? 'uso' : 'usos'} en este documento.`
                  : 'Crea una variable reutilizable para tu documento.'}
              </DialogDescription>
            </div>
          </div>
          <DialogClose className="rounded-md p-2 hover:bg-surface transition-colors">
            <X className="w-5 h-5 text-text-secondary" />
          </DialogClose>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="space-y-4">
            {/* Name Input */}
            <div>
            <label className="block text-sm font-medium text-text-primary mb-1.5">
              Nombre <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary">
                @
              </span>
              <input
                type="text"
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="nombre_variable"
                disabled={editingVariable !== null && usageCount > 0}
                className={cn(
                  'w-full pl-8 pr-3 py-2 bg-background border rounded-md text-text-primary placeholder:text-text-secondary focus:outline-none focus:ring-2 focus:ring-primary',
                  nameError
                    ? 'border-red-500 focus:ring-red-500'
                    : 'border-border',
                  editingVariable !== null && usageCount > 0 && 'opacity-60 cursor-not-allowed'
                )}
              />
            </div>
            {nameError && (
              <div className="flex items-center gap-1 mt-1 text-xs text-red-500">
                <AlertCircle className="w-3 h-3" />
                {nameError}
              </div>
            )}
            {editingVariable && usageCount > 0 && (
              <div className="mt-1 text-xs text-text-secondary">
                El nombre no se puede cambiar si la variable está en uso
              </div>
            )}
            {!nameError && !editingVariable && (
              <div className="mt-1 text-xs text-text-secondary">
                Solo letras, números y guiones bajos (sin espacios)
              </div>
            )}
          </div>

          {/* Type Selection */}
          <div>
            <label className="block text-sm font-medium text-text-primary mb-1.5">
              Tipo <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              {VARIABLE_TYPES.map((varType) => (
                <button
                  key={varType.value}
                  onClick={() => setType(varType.value)}
                  className={cn(
                    'flex items-center gap-2 px-3 py-2 rounded-md border transition-colors',
                    type === varType.value
                      ? 'bg-primary text-white border-primary'
                      : 'bg-background text-text-primary border-border hover:border-primary/50'
                  )}
                >
                  {varType.icon}
                  <span className="text-sm">{varType.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* HU-101: Scope Selection */}
          <div>
            <label className="block text-sm font-medium text-text-primary mb-1.5">
              Ámbito <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setScope('local')}
                className={cn(
                  'flex items-center gap-2 px-3 py-2 rounded-md border transition-colors',
                  scope === 'local'
                    ? 'bg-primary text-white border-primary'
                    : 'bg-background text-text-primary border-border hover:border-primary/50'
                )}
              >
                <FileText className="w-4 h-4" />
                <div className="flex flex-col items-start">
                  <span className="text-sm font-medium">Local</span>
                  <span className="text-xs opacity-80">Solo esta página</span>
                </div>
              </button>
              <button
                onClick={() => setScope('global')}
                className={cn(
                  'flex items-center gap-2 px-3 py-2 rounded-md border transition-colors',
                  scope === 'global'
                    ? 'bg-primary text-white border-primary'
                    : 'bg-background text-text-primary border-border hover:border-primary/50'
                )}
              >
                <Globe className="w-4 h-4" />
                <div className="flex flex-col items-start">
                  <span className="text-sm font-medium">Global</span>
                  <span className="text-xs opacity-80">Todo el proyecto</span>
                </div>
              </button>
            </div>
          </div>

          {/* Value Input */}
          <div>
            <label className="block text-sm font-medium text-text-primary mb-1.5">
              Valor <span className="text-red-500">*</span>
            </label>
            {type === 'color' ? (
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={typeof value === 'string' ? value : '#000000'}
                  onChange={(e) => setValue(e.target.value)}
                  className="h-10 w-20 rounded-md border border-border cursor-pointer"
                />
                <input
                  type="text"
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  placeholder="#000000"
                  className="flex-1 px-3 py-2 bg-background border border-border rounded-md text-text-primary placeholder:text-text-secondary focus:outline-none focus:ring-2 focus:ring-primary font-mono text-sm"
                />
              </div>
            ) : type === 'date' ? (
              <input
                type="date"
                value={typeof value === 'string' ? value : ''}
                onChange={(e) => setValue(e.target.value)}
                className="w-full px-3 py-2 bg-background border border-border rounded-md text-text-primary focus:outline-none focus:ring-2 focus:ring-primary"
              />
            ) : type === 'number' ? (
              <input
                type="number"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder="0"
                step="any"
                className="w-full px-3 py-2 bg-background border border-border rounded-md text-text-primary placeholder:text-text-secondary focus:outline-none focus:ring-2 focus:ring-primary"
              />
            ) : (
              <input
                type="text"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder="Ingresa el valor"
                className="w-full px-3 py-2 bg-background border border-border rounded-md text-text-primary placeholder:text-text-secondary focus:outline-none focus:ring-2 focus:ring-primary"
              />
            )}
          </div>

          {/* Category Selection */}
          <div>
            <label className="block text-sm font-medium text-text-primary mb-1.5">
              Categoría (opcional)
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 bg-background border border-border rounded-md text-text-primary focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="">Sin categoría</option>
              {DEFAULT_CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.icon} {cat.name}
                </option>
              ))}
            </select>
          </div>

          {/* Description Input */}
          <div>
            <label className="block text-sm font-medium text-text-primary mb-1.5">
              Descripción (opcional)
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe para qué se usa esta variable"
              rows={3}
              className="w-full px-3 py-2 bg-background border border-border rounded-md text-text-primary placeholder:text-text-secondary focus:outline-none focus:ring-2 focus:ring-primary resize-none"
            />
          </div>

          {/* History (only when editing) */}
          {editingVariable && editingVariable.history.length > 0 && (
            <div>
              <label className="block text-sm font-medium text-text-primary mb-2 flex items-center gap-2">
                <Clock className="w-4 h-4" />
                Historial de cambios
              </label>
              <div className="max-h-32 overflow-y-auto bg-background border border-border rounded-md">
                {editingVariable.history.map((entry, index) => (
                  <div
                    key={index}
                    className="px-3 py-2 border-b border-border last:border-b-0 text-sm"
                  >
                    <div className="font-mono text-text-primary">{entry.value}</div>
                    <div className="text-xs text-text-secondary mt-0.5">
                      {formatHistoryTime(entry.timestamp)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-gray-200 dark:border-gray-700 p-6">
          <DialogFooter>
          <Button onClick={handleClose} variant="outline" size="sm">
            Cancelar
          </Button>
          <Button onClick={handleSave} size="sm">
            {editingVariable ? 'Guardar' : 'Crear'}
          </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  )
}
