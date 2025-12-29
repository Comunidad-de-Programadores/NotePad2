/**
 * Templates Tab Component
 * Manage custom page templates
 * Module 12: HU-045
 */

import { useState } from 'react'
import { motion } from 'framer-motion'
import { useNotesStore } from '@/store/useNotesStore'
import { Button } from '@/components/ui/Button'
import { Trash2, Download, Upload, FileText } from 'lucide-react'

export function TemplatesTab() {
  const { customTemplates, deleteCustomTemplate, exportTemplates, importTemplates } = useNotesStore()
  const [selectedTemplates, setSelectedTemplates] = useState<Set<string>>(new Set())

  const handleExportAll = () => {
    const data = exportTemplates()
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `plantillas-${Date.now()}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleExportSelected = () => {
    const data = exportTemplates(Array.from(selectedTemplates))
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `plantillas-seleccionadas-${Date.now()}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleImport = () => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.json'
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (!file) return

      try {
        const text = await file.text()
        const data = JSON.parse(text)
        importTemplates(data)
      } catch (error) {
        console.error('Error importing templates:', error)
        alert('Error al importar plantillas. Asegúrate de que el archivo sea válido.')
      }
    }
    input.click()
  }

  const handleDeleteTemplate = (id: string) => {
    if (confirm('¿Estás seguro de que quieres eliminar esta plantilla?')) {
      deleteCustomTemplate(id)
      setSelectedTemplates((prev) => {
        const next = new Set(prev)
        next.delete(id)
        return next
      })
    }
  }

  const toggleSelection = (id: string) => {
    setSelectedTemplates((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  const customTemplatesOnly = customTemplates.filter(t => !t.isBuiltIn)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-text-primary mb-2">
          Plantillas Personalizadas
        </h2>
        <p className="text-text-secondary">
          Gestiona tus plantillas de página personalizadas. Crea plantillas desde páginas existentes usando el menú de acciones de la página.
        </p>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2 flex-wrap">
        <Button
          onClick={handleImport}
          variant="outline"
          className="flex items-center gap-2"
        >
          <Upload className="w-4 h-4" />
          Importar plantillas
        </Button>

        {customTemplatesOnly.length > 0 && (
          <>
            <Button
              onClick={handleExportAll}
              variant="outline"
              className="flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              Exportar todas
            </Button>

            {selectedTemplates.size > 0 && (
              <Button
                onClick={handleExportSelected}
                variant="outline"
                className="flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                Exportar seleccionadas ({selectedTemplates.size})
              </Button>
            )}
          </>
        )}
      </div>

      {/* Templates List */}
      {customTemplatesOnly.length === 0 ? (
        <div className="text-center py-12 border-2 border-dashed border-border rounded-lg">
          <FileText className="w-12 h-12 text-text-secondary mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-text-primary mb-2">
            No hay plantillas personalizadas
          </h3>
          <p className="text-text-secondary mb-4">
            Crea tu primera plantilla desde una página existente usando "Guardar como plantilla" en el menú de acciones.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {customTemplatesOnly.map((template) => (
            <motion.div
              key={template.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`p-4 rounded-lg border-2 transition-all ${
                selectedTemplates.has(template.id)
                  ? 'border-accent bg-accent/5'
                  : 'border-border bg-surface hover:border-accent/50'
              }`}
            >
              <div className="flex items-start gap-4">
                {/* Selection Checkbox */}
                <input
                  type="checkbox"
                  checked={selectedTemplates.has(template.id)}
                  onChange={() => toggleSelection(template.id)}
                  className="mt-1 w-4 h-4 rounded border-border text-accent focus:ring-accent"
                />

                {/* Icon */}
                <div className="text-3xl">{template.icon}</div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <h3 className="text-lg font-semibold text-text-primary mb-1">
                    {template.name}
                  </h3>
                  <p className="text-sm text-text-secondary mb-2">
                    {template.description}
                  </p>
                  {template.category && (
                    <span className="inline-block px-2 py-1 text-xs rounded-md bg-accent/10 text-accent">
                      {template.category}
                    </span>
                  )}
                  <div className="flex items-center gap-2 mt-2 text-xs text-text-secondary">
                    <span>
                      Creada: {new Date(template.createdAt).toLocaleDateString()}
                    </span>
                    {template.customProperties && template.customProperties.length > 0 && (
                      <>
                        <span>•</span>
                        <span>{template.customProperties.length} propiedades</span>
                      </>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleDeleteTemplate(template.id)}
                    className="p-2 rounded-lg hover:bg-red-500/10 text-red-500 transition-colors"
                    title="Eliminar plantilla"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Info Box */}
      <div className="p-4 rounded-lg bg-blue-500/10 border border-blue-500/20">
        <h4 className="font-semibold text-text-primary mb-2">
          💡 Consejos
        </h4>
        <ul className="text-sm text-text-secondary space-y-1 list-disc list-inside">
          <li>Las plantillas capturan el contenido y propiedades personalizadas de una página</li>
          <li>Puedes compartir plantillas exportándolas e importándolas en otros dispositivos</li>
          <li>Las plantillas predefinidas no se pueden eliminar ni exportar</li>
        </ul>
      </div>
    </div>
  )
}
