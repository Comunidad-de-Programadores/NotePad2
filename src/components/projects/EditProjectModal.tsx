import { useState, useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { motion } from 'framer-motion'
import { useAppStore } from '@/store/useAppStore'
import { useNotesStore } from '@/store/useNotesStore'
import { Button } from '@/components/ui/Button'
import * as Dialog from '@radix-ui/react-dialog'
import { X, AlertCircle } from 'lucide-react'

// Predefined colors for projects
const PROJECT_COLORS = [
  { name: 'Blue', value: '#4D9FFF' },
  { name: 'Green', value: '#00C853' },
  { name: 'Orange', value: '#FF9500' },
  { name: 'Red', value: '#FF3B30' },
  { name: 'Purple', value: '#AF52DE' },
  { name: 'Pink', value: '#FF2D55' },
  { name: 'Yellow', value: '#FFD60A' },
  { name: 'Teal', value: '#5AC8FA' },
]

// Common emojis for projects
const PROJECT_EMOJIS = [
  '📁', '📂', '📊', '📈', '📉', '📋', '📌', '📍', '📎', '🔖',
  '💼', '🎯', '🎨', '🎭', '🎪', '🎬', '🎮', '🎲', '🎰', '🎳',
  '🏆', '🏅', '🥇', '🥈', '🥉', '⚽', '🏀', '🏈', '⚾', '🎾',
  '📚', '📖', '📝', '✏️', '✒️', '🖊️', '🖋️', '🖌️', '🖍️', '📕',
  '💡', '🔍', '🔎', '🔬', '🔭', '📡', '💻', '🖥️', '⌨️', '🖱️',
  '🌟', '⭐', '✨', '🌙', '☀️', '🌈', '☁️', '⛅', '🌤️', '🌦️',
  '🚀', '✈️', '🚁', '🛸', '🚂', '🚃', '🚄', '🚅', '🚆', '🚇',
  '🎓', '🎖️', '🏷️', '💎', '💰', '💳', '💵', '💴', '💶', '💷',
  '🔥', '💧', '🌊', '🌍', '🌎', '🌏', '🗺️', '🧭', '⛰️', '🏔️',
  '🎁', '🎀', '🎊', '🎉', '🎈', '🎄', '🎃', '🎂', '🍰', '🧁',
  '🔔', '🔕', '📣', '📢', '📯', '🎺', '🎸', '🎹', '🎤', '🎧',
]

export function EditProjectModal() {
  const { t } = useTranslation()
  const {
    showEditProjectModal,
    setShowEditProjectModal,
    editingProjectId,
    setEditingProjectId
  } = useAppStore()
  const { projects, updateProject } = useNotesStore()

  const project = projects.find((p) => p.id === editingProjectId)

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [selectedEmoji, setSelectedEmoji] = useState('📁')
  const [selectedColor, setSelectedColor] = useState(PROJECT_COLORS[0].value)
  const [showEmojiPicker, setShowEmojiPicker] = useState(false)
  const [submitAttempted, setSubmitAttempted] = useState(false)

  // Load project data when editing
  useEffect(() => {
    if (project && showEditProjectModal) {
      setName(project.name)
      setDescription(project.description)
      setSelectedEmoji(project.icon)
      setSelectedColor(project.color)
    }
  }, [project, showEditProjectModal])

  // Reset form when modal closes
  useEffect(() => {
    if (!showEditProjectModal) {
      setTimeout(() => {
        setName('')
        setDescription('')
        setSelectedEmoji('📁')
        setSelectedColor(PROJECT_COLORS[0].value)
        setShowEmojiPicker(false)
        setSubmitAttempted(false)
      }, 300) // Wait for modal close animation
    }
  }, [showEditProjectModal])

  // Real-time validation using useMemo
  const errors = useMemo(() => {
    const newErrors: { name?: string; description?: string } = {}

    if (submitAttempted && !name.trim()) {
      newErrors.name = t('projects.nameRequired')
    } else if (name && name.length > 100) {
      newErrors.name = t('projects.nameMaxLength')
    }

    if (description && description.length > 500) {
      newErrors.description = t('projects.descriptionMaxLength')
    }

    return newErrors
  }, [name, description, submitAttempted, t])

  const handleSave = () => {
    setSubmitAttempted(true)

    // Validate required fields
    if (!name.trim() || !editingProjectId) {
      return
    }

    // Check if there are any errors
    if (Object.keys(errors).length > 0) {
      return
    }

    // Update project
    updateProject(editingProjectId, {
      name: name.trim(),
      description: description.trim(),
      icon: selectedEmoji,
      color: selectedColor,
    })

    setShowEditProjectModal(false)
    setEditingProjectId(null)
  }

  const handleCancel = () => {
    setShowEditProjectModal(false)
    setEditingProjectId(null)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      handleSave()
    }
  }

  if (!project) return null

  return (
    <Dialog.Root open={showEditProjectModal} onOpenChange={setShowEditProjectModal}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-overlay backdrop-blur-sm z-50" />
        <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-background border border-border rounded-lg shadow-xl p-6 w-full max-w-md z-50">
          <div className="flex items-start justify-between mb-4">
            <div>
              <Dialog.Title className="text-2xl font-bold text-text-primary">
                {t('projects.editProject')}
              </Dialog.Title>
              <p className="text-sm text-text-secondary mt-1">
                {t('projects.editProjectDescription')}
              </p>
            </div>
            <Dialog.Close asChild>
              <Button variant="ghost" size="icon" onClick={handleCancel}>
                <X className="w-5 h-5" />
              </Button>
            </Dialog.Close>
          </div>

          <div className="space-y-4">
            {/* Name Field */}
            <div>
              <label
                htmlFor="project-name"
                className="block text-sm font-medium text-text-primary mb-1"
              >
                {t('projects.name')} <span className="text-red-500">*</span>
              </label>
              <input
                id="project-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={t('projects.namePlaceholder')}
                autoFocus
                maxLength={100}
                className={`w-full px-3 py-2 bg-surface border rounded-md text-text-primary placeholder-text-secondary focus:outline-none focus:ring-2 focus:ring-accent transition-colors ${
                  errors.name ? 'border-red-500' : 'border-border'
                }`}
              />
              {errors.name && (
                <motion.div
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-center gap-1 mt-1 text-xs text-red-500"
                >
                  <AlertCircle className="w-3 h-3" />
                  <span>{errors.name}</span>
                </motion.div>
              )}
              <div className="text-xs text-text-secondary mt-1 text-right">{name.length}/100</div>
            </div>

            {/* Description Field */}
            <div>
              <label
                htmlFor="project-description"
                className="block text-sm font-medium text-text-primary mb-1"
              >
                {t('projects.description')}
              </label>
              <textarea
                id="project-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={t('projects.descriptionPlaceholder')}
                maxLength={500}
                rows={3}
                className={`w-full px-3 py-2 bg-surface border rounded-md text-text-primary placeholder-text-secondary focus:outline-none focus:ring-2 focus:ring-accent resize-none transition-colors ${
                  errors.description ? 'border-red-500' : 'border-border'
                }`}
              />
              {errors.description && (
                <motion.div
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-center gap-1 mt-1 text-xs text-red-500"
                >
                  <AlertCircle className="w-3 h-3" />
                  <span>{errors.description}</span>
                </motion.div>
              )}
              <div className="text-xs text-text-secondary mt-1 text-right">
                {description.length}/500
              </div>
            </div>

            {/* Emoji Selector */}
            <div>
              <label className="block text-sm font-medium text-text-primary mb-2">
                {t('projects.icon')}
              </label>
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                  className="w-16 h-16 bg-surface border-2 border-border rounded-lg flex items-center justify-center text-3xl hover:border-accent transition-colors"
                >
                  {selectedEmoji}
                </button>

                {showEmojiPicker && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="p-3 bg-surface border border-border rounded-lg max-h-48 overflow-y-auto"
                  >
                    <div className="grid grid-cols-10 gap-1">
                      {PROJECT_EMOJIS.map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => {
                            setSelectedEmoji(emoji)
                            setShowEmojiPicker(false)
                          }}
                          className={`w-8 h-8 flex items-center justify-center text-xl rounded hover:bg-border transition-colors ${
                            selectedEmoji === emoji ? 'bg-accent/20 ring-2 ring-accent' : ''
                          }`}
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}
              </div>
            </div>

            {/* Color Selector */}
            <div>
              <label className="block text-sm font-medium text-text-primary mb-2">
                {t('projects.color')}
              </label>
              <div className="flex gap-2">
                {PROJECT_COLORS.map((color) => (
                  <button
                    key={color.value}
                    type="button"
                    onClick={() => setSelectedColor(color.value)}
                    className={`w-10 h-10 rounded-lg transition-transform hover:scale-110 ${
                      selectedColor === color.value
                        ? 'ring-2 ring-offset-2 ring-accent ring-offset-background'
                        : ''
                    }`}
                    style={{ backgroundColor: color.value }}
                    title={color.name}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2 mt-6">
            <Button variant="outline" onClick={handleCancel}>
              {t('common.cancel')}
            </Button>
            <Button
              onClick={handleSave}
              disabled={!name.trim() || Object.keys(errors).length > 0}
            >
              {t('common.save')}
            </Button>
          </div>

          {/* Helper text */}
          <div className="mt-3 text-xs text-text-secondary text-center">
            {t('common.save')} (Ctrl/Cmd + Enter)
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
