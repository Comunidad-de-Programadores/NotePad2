import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { motion, AnimatePresence } from 'framer-motion'
import { useNotesStore } from '@/store/useNotesStore'
import { Button } from '@/components/ui/Button'
import type { Note, CustomProperty } from '@/types/note'
import {
  ChevronDown,
  ChevronRight,
  Calendar,
  Edit3,
  Tag,
  Star,
  Link,
  Plus,
  X,
  Eye,
  EyeOff,
} from 'lucide-react'
import { format } from 'date-fns'
import { es, enUS } from 'date-fns/locale'
import * as Popover from '@radix-ui/react-popover'

interface PagePropertiesProps {
  page: Note
}

export function PageProperties({ page }: PagePropertiesProps) {
  const { t, i18n } = useTranslation()
  const {
    updateNote,
    addCustomProperty,
    updateCustomProperty,
    deleteCustomProperty,
    togglePropertyVisibility,
  } = useNotesStore()

  const [isExpanded, setIsExpanded] = useState(false)
  const [showAddProperty, setShowAddProperty] = useState(false)
  const [newPropertyName, setNewPropertyName] = useState('')
  const [newPropertyType, setNewPropertyType] = useState<CustomProperty['type']>('text')
  const [newPropertyValue, setNewPropertyValue] = useState<string>('')

  const locale = i18n.language === 'es' ? es : enUS

  const formatDate = (date: Date) => {
    return format(new Date(date), 'PPpp', { locale })
  }

  const handleToggleFavorite = () => {
    updateNote(page.id, { isFavorite: !page.isFavorite })
  }

  const handleAddCustomProperty = () => {
    if (!newPropertyName.trim()) return

    let value: string | number | Date | null = null

    switch (newPropertyType) {
      case 'text':
        value = newPropertyValue
        break
      case 'number':
        value = parseFloat(newPropertyValue) || 0
        break
      case 'date':
        value = new Date(newPropertyValue || Date.now())
        break
      case 'select':
        value = newPropertyValue
        break
    }

    addCustomProperty(page.id, {
      name: newPropertyName.trim(),
      type: newPropertyType,
      value,
      visible: true,
      options: newPropertyType === 'select' ? [] : undefined,
    })

    // Reset form
    setNewPropertyName('')
    setNewPropertyType('text')
    setNewPropertyValue('')
    setShowAddProperty(false)
  }

  const handleUpdateProperty = (propertyId: string, updates: Partial<CustomProperty>) => {
    updateCustomProperty(page.id, propertyId, updates)
  }

  const handleDeleteProperty = (propertyId: string) => {
    deleteCustomProperty(page.id, propertyId)
  }

  const handleToggleVisibility = (propertyId: string) => {
    togglePropertyVisibility(page.id, propertyId)
  }

  return (
    <div className="border-b border-border pb-4">
      {/* Header */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex items-center gap-2 text-sm font-medium text-text-secondary hover:text-text-primary transition-colors group w-full"
      >
        {isExpanded ? (
          <ChevronDown className="w-4 h-4 transition-transform" />
        ) : (
          <ChevronRight className="w-4 h-4 transition-transform" />
        )}
        <span>{t('pages.properties')}</span>
        <span className="text-xs text-text-secondary">
          ({page.customProperties.filter((p) => p.visible).length + 5})
        </span>
      </button>

      {/* Properties Panel */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="mt-4 space-y-3">
              {/* Default Properties */}
              <PropertyRow
                icon={<Calendar className="w-4 h-4" />}
                label={t('pages.defaultProperties.createdAt')}
                value={formatDate(page.createdAt)}
              />
              <PropertyRow
                icon={<Edit3 className="w-4 h-4" />}
                label={t('pages.defaultProperties.updatedAt')}
                value={formatDate(page.updatedAt)}
              />
              <PropertyRow
                icon={<Tag className="w-4 h-4" />}
                label={t('pages.defaultProperties.tags')}
                value={page.tags.length > 0 ? `${page.tags.length} tags` : 'No tags'}
              />
              <PropertyRow
                icon={<Star className="w-4 h-4" />}
                label={t('pages.defaultProperties.favorite')}
                value={
                  <button
                    onClick={handleToggleFavorite}
                    className={`transition-colors ${
                      page.isFavorite ? 'text-yellow-500' : 'text-text-secondary'
                    }`}
                  >
                    <Star
                      className={`w-4 h-4 ${page.isFavorite ? 'fill-current' : ''}`}
                    />
                  </button>
                }
              />
              <PropertyRow
                icon={<Link className="w-4 h-4" />}
                label={t('pages.defaultProperties.relatedLinks')}
                value={
                  page.relatedLinks.length > 0
                    ? `${page.relatedLinks.length} ${t('pages.defaultProperties.relatedLinks').toLowerCase()}`
                    : `No ${t('pages.defaultProperties.relatedLinks').toLowerCase()}`
                }
              />

              {/* Custom Properties */}
              {page.customProperties
                .filter((prop) => prop.visible)
                .map((property) => (
                  <CustomPropertyRow
                    key={property.id}
                    property={property}
                    onUpdate={(updates) => handleUpdateProperty(property.id, updates)}
                    onDelete={() => handleDeleteProperty(property.id)}
                    onToggleVisibility={() => handleToggleVisibility(property.id)}
                  />
                ))}

              {/* Add Property Button */}
              <div className="pt-2">
                {!showAddProperty ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowAddProperty(true)}
                    className="w-full justify-start text-text-secondary"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    {t('pages.addProperty')}
                  </Button>
                ) : (
                  <div className="p-3 bg-surface rounded-lg space-y-2 border border-border">
                    <input
                      type="text"
                      value={newPropertyName}
                      onChange={(e) => setNewPropertyName(e.target.value)}
                      placeholder={t('pages.propertyName')}
                      className="w-full px-2 py-1 bg-background border border-border rounded text-sm text-text-primary placeholder-text-secondary focus:outline-none focus:ring-2 focus:ring-accent"
                      autoFocus
                    />
                    <div className="flex gap-2">
                      <select
                        value={newPropertyType}
                        onChange={(e) =>
                          setNewPropertyType(e.target.value as CustomProperty['type'])
                        }
                        className="flex-1 px-2 py-1 bg-background border border-border rounded text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-accent"
                      >
                        <option value="text">{t('pages.propertyTypes.text')}</option>
                        <option value="number">{t('pages.propertyTypes.number')}</option>
                        <option value="date">{t('pages.propertyTypes.date')}</option>
                        <option value="select">{t('pages.propertyTypes.select')}</option>
                      </select>
                      <input
                        type={newPropertyType === 'number' ? 'number' : newPropertyType === 'date' ? 'date' : 'text'}
                        value={newPropertyValue}
                        onChange={(e) => setNewPropertyValue(e.target.value)}
                        placeholder={t('pages.propertyValue')}
                        className="flex-1 px-2 py-1 bg-background border border-border rounded text-sm text-text-primary placeholder-text-secondary focus:outline-none focus:ring-2 focus:ring-accent"
                      />
                    </div>
                    <div className="flex gap-2 justify-end">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setShowAddProperty(false)
                          setNewPropertyName('')
                          setNewPropertyValue('')
                        }}
                      >
                        {t('common.cancel')}
                      </Button>
                      <Button
                        size="sm"
                        onClick={handleAddCustomProperty}
                        disabled={!newPropertyName.trim()}
                      >
                        {t('common.create')}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

// Helper component for default property rows
function PropertyRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode
  label: string
  value: React.ReactNode
}) {
  return (
    <div className="flex items-center gap-3 text-sm">
      <div className="text-text-secondary">{icon}</div>
      <div className="flex-1 text-text-secondary">{label}</div>
      <div className="text-text-primary font-medium">{value}</div>
    </div>
  )
}

// Helper component for custom property rows
function CustomPropertyRow({
  property,
  onUpdate,
  onDelete,
  onToggleVisibility,
}: {
  property: CustomProperty
  onUpdate: (updates: Partial<CustomProperty>) => void
  onDelete: () => void
  onToggleVisibility: () => void
}) {
  const { t } = useTranslation()
  const [isEditing, setIsEditing] = useState(false)
  const [editValue, setEditValue] = useState(String(property.value || ''))

  const handleSave = () => {
    let value: string | number | Date | null = null

    switch (property.type) {
      case 'text':
        value = editValue
        break
      case 'number':
        value = parseFloat(editValue) || 0
        break
      case 'date':
        value = new Date(editValue)
        break
      case 'select':
        value = editValue
        break
    }

    onUpdate({ value })
    setIsEditing(false)
  }

  const displayValue = () => {
    if (property.value === null || property.value === undefined) return '-'

    switch (property.type) {
      case 'date':
        return format(new Date(property.value), 'PP')
      case 'number':
        return String(property.value)
      default:
        return String(property.value)
    }
  }

  return (
    <div className="flex items-center gap-2 text-sm group">
      <Popover.Root>
        <Popover.Trigger asChild>
          <button className="text-text-secondary hover:text-text-primary opacity-0 group-hover:opacity-100 transition-opacity">
            <Eye className="w-3 h-3" />
          </button>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            className="bg-surface border border-border rounded-lg shadow-lg p-2 z-50"
            sideOffset={5}
          >
            <div className="flex flex-col gap-1">
              <button
                onClick={onToggleVisibility}
                className="px-3 py-1.5 text-xs text-text-primary hover:bg-border rounded flex items-center gap-2"
              >
                <EyeOff className="w-3 h-3" />
                {t('pages.hideProperties')}
              </button>
              <button
                onClick={onDelete}
                className="px-3 py-1.5 text-xs text-red-500 hover:bg-red-500/10 rounded flex items-center gap-2"
              >
                <X className="w-3 h-3" />
                {t('common.delete')}
              </button>
            </div>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>

      <div className="flex-1 text-text-secondary">{property.name}</div>

      {!isEditing ? (
        <button
          onClick={() => {
            setIsEditing(true)
            setEditValue(String(property.value || ''))
          }}
          className="text-text-primary font-medium hover:text-accent transition-colors"
        >
          {displayValue()}
        </button>
      ) : (
        <div className="flex gap-1">
          <input
            type={property.type === 'number' ? 'number' : property.type === 'date' ? 'date' : 'text'}
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            onBlur={handleSave}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSave()
              if (e.key === 'Escape') setIsEditing(false)
            }}
            className="w-32 px-2 py-0.5 bg-background border border-border rounded text-sm text-text-primary focus:outline-none focus:ring-1 focus:ring-accent"
            autoFocus
          />
        </div>
      )}
    </div>
  )
}
