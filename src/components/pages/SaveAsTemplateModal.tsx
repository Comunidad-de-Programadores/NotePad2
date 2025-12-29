import { useState } from 'react'
import { useNotesStore } from '@/store/useNotesStore'
import { Button } from '@/components/ui/Button'
import * as Dialog from '@radix-ui/react-dialog'
import { X, Save } from 'lucide-react'
import EmojiPicker from 'emoji-picker-react'

interface SaveAsTemplateModalProps {
  isOpen: boolean
  onClose: () => void
  noteId: string
}

export function SaveAsTemplateModal({ isOpen, onClose, noteId }: SaveAsTemplateModalProps) {
  const { savePageAsTemplate, notes } = useNotesStore()
  const note = notes.find((n) => n.id === noteId)

  const [name, setName] = useState(note?.title || '')
  const [description, setDescription] = useState('')
  const [icon, setIcon] = useState(note?.icon || '📄')
  const [showEmojiPicker, setShowEmojiPicker] = useState(false)

  const handleSave = () => {
    if (!name.trim()) {
      return
    }

    savePageAsTemplate(noteId, name, description, icon)
    onClose()

    // Reset form
    setName('')
    setDescription('')
    setIcon('📄')
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      handleSave()
    } else if (e.key === 'Escape') {
      onClose()
    }
  }

  return (
    <Dialog.Root open={isOpen} onOpenChange={onClose}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-overlay backdrop-blur-sm z-50" />
        <Dialog.Content
          className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-background border border-border rounded-lg shadow-xl p-6 w-full max-w-md z-50"
          onKeyDown={handleKeyDown}
        >
          <div className="flex items-start justify-between mb-6">
            <div>
              <Dialog.Title className="text-2xl font-bold text-text-primary">
                Guardar como plantilla
              </Dialog.Title>
              <p className="text-sm text-text-secondary mt-1">
                Crea una plantilla reutilizable desde esta página
              </p>
            </div>
            <Dialog.Close asChild>
              <Button variant="ghost" size="icon">
                <X className="w-5 h-5" />
              </Button>
            </Dialog.Close>
          </div>

          <div className="space-y-4">
            {/* Icon Selector */}
            <div>
              <label className="block text-sm font-medium text-text-primary mb-2">
                Icono
              </label>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                  className="w-16 h-16 rounded-lg border-2 border-border bg-surface hover:border-accent transition-colors flex items-center justify-center text-3xl"
                >
                  {icon}
                </button>
                {showEmojiPicker && (
                  <div className="absolute top-full left-0 mt-2 z-10">
                    <EmojiPicker
                      onEmojiClick={(emojiData) => {
                        setIcon(emojiData.emoji)
                        setShowEmojiPicker(false)
                      }}
                      width={350}
                      height={400}
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Name Input */}
            <div>
              <label htmlFor="template-name" className="block text-sm font-medium text-text-primary mb-2">
                Nombre
              </label>
              <input
                id="template-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nombre de la plantilla"
                className="w-full px-4 py-2 rounded-lg border border-border bg-surface text-text-primary placeholder:text-text-secondary focus:outline-none focus:ring-2 focus:ring-accent"
                autoFocus
              />
            </div>

            {/* Description Input */}
            <div>
              <label htmlFor="template-description" className="block text-sm font-medium text-text-primary mb-2">
                Descripción
              </label>
              <textarea
                id="template-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe para qué sirve esta plantilla..."
                rows={3}
                className="w-full px-4 py-2 rounded-lg border border-border bg-surface text-text-primary placeholder:text-text-secondary focus:outline-none focus:ring-2 focus:ring-accent resize-none"
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2 mt-6">
            <Button variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button onClick={handleSave} disabled={!name.trim()}>
              <Save className="w-4 h-4 mr-2" />
              Guardar plantilla
            </Button>
          </div>

          {/* Helper text */}
          <div className="mt-3 text-xs text-text-secondary text-center">
            Guardar (Ctrl/Cmd + Enter)
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
