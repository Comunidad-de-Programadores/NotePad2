import { Node, mergeAttributes } from '@tiptap/core'
import { ReactNodeViewRenderer } from '@tiptap/react'
import { NodeViewWrapper, NodeViewContent } from '@tiptap/react'
import { useState, useRef, useCallback } from 'react'
import { Info, AlertTriangle, AlertCircle, CheckCircle, ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

export type CalloutType = 'info' | 'warning' | 'error' | 'success'

interface CalloutAttributes {
  type: CalloutType
  title?: string
  icon?: string
}

const calloutConfig: Record<
  CalloutType,
  {
    label: string
    icon: React.ComponentType<{ className?: string }>
    defaultEmoji: string
    borderColor: string
    bgColor: string
    iconColor: string
    textColor: string
  }
> = {
  info: {
    label: 'Información',
    icon: Info,
    defaultEmoji: '💡',
    borderColor: 'border-blue-500',
    bgColor: 'bg-blue-500/10',
    iconColor: 'text-blue-500',
    textColor: 'text-blue-700 dark:text-blue-300',
  },
  warning: {
    label: 'Advertencia',
    icon: AlertTriangle,
    defaultEmoji: '⚠️',
    borderColor: 'border-yellow-500',
    bgColor: 'bg-yellow-500/10',
    iconColor: 'text-yellow-500',
    textColor: 'text-yellow-700 dark:text-yellow-300',
  },
  error: {
    label: 'Error',
    icon: AlertCircle,
    defaultEmoji: '❌',
    borderColor: 'border-red-500',
    bgColor: 'bg-red-500/10',
    iconColor: 'text-red-500',
    textColor: 'text-red-700 dark:text-red-300',
  },
  success: {
    label: 'Éxito',
    icon: CheckCircle,
    defaultEmoji: '✅',
    borderColor: 'border-green-500',
    bgColor: 'bg-green-500/10',
    iconColor: 'text-green-500',
    textColor: 'text-green-700 dark:text-green-300',
  },
}

// Simple emoji picker
function EmojiPicker({
  onSelect,
  onClose,
}: {
  onSelect: (emoji: string) => void
  onClose: () => void
}) {
  const commonEmojis = [
    '💡',
    '⚠️',
    '❌',
    '✅',
    '📌',
    '🔔',
    '🚨',
    '💭',
    '📝',
    '🎯',
    '⭐',
    '🔥',
    '💪',
    '🎉',
    '🚀',
    '📚',
    '🔍',
    '💰',
    '⚡',
    '🎨',
  ]

  return (
    <div className="absolute top-full left-0 mt-1 p-2 bg-surface border border-border rounded-lg shadow-lg z-10 grid grid-cols-5 gap-1 max-w-[200px]">
      {commonEmojis.map((emoji) => (
        <button
          key={emoji}
          onClick={() => {
            onSelect(emoji)
            onClose()
          }}
          className="w-8 h-8 flex items-center justify-center hover:bg-border rounded transition-colors text-xl"
        >
          {emoji}
        </button>
      ))}
    </div>
  )
}

// Callout component
function CalloutComponent(props: any) {
  const { node, updateAttributes } = props
  const { type = 'info', title, icon } = node.attrs as CalloutAttributes
  const config = calloutConfig[type]
  const [editingTitle, setEditingTitle] = useState(false)
  const [showTypeSelector, setShowTypeSelector] = useState(false)
  const [showEmojiPicker, setShowEmojiPicker] = useState(false)
  const titleRef = useRef<HTMLInputElement>(null)

  const saveTitle = useCallback(() => {
    if (titleRef.current) {
      updateAttributes({ title: titleRef.current.value })
      setEditingTitle(false)
    }
  }, [updateAttributes])

  const changeType = useCallback(
    (newType: CalloutType) => {
      updateAttributes({ type: newType })
      setShowTypeSelector(false)
    },
    [updateAttributes]
  )

  const changeIcon = useCallback(
    (newIcon: string) => {
      updateAttributes({ icon: newIcon })
    },
    [updateAttributes]
  )

  const displayIcon = icon || config.defaultEmoji

  return (
    <NodeViewWrapper>
      <div className={cn('my-4 rounded-lg border-2 overflow-hidden', config.borderColor)}>
        {/* Header */}
        <div className={cn('px-4 py-3 flex items-center gap-3', config.bgColor)}>
          {/* Icon */}
          <div className="relative">
            <button
              onClick={() => setShowEmojiPicker(!showEmojiPicker)}
              className="text-2xl hover:scale-110 transition-transform"
              title="Cambiar icono"
            >
              {displayIcon}
            </button>
            {showEmojiPicker && (
              <>
                <div className="fixed inset-0 z-[9]" onClick={() => setShowEmojiPicker(false)} />
                <EmojiPicker onSelect={changeIcon} onClose={() => setShowEmojiPicker(false)} />
              </>
            )}
          </div>

          {/* Title */}
          {editingTitle ? (
            <input
              ref={titleRef}
              type="text"
              defaultValue={title || ''}
              placeholder={config.label.toUpperCase()}
              maxLength={100}
              className={cn(
                'flex-1 px-2 py-1 text-sm font-semibold border border-border rounded bg-surface focus:outline-none focus:ring-2 focus:ring-accent',
                config.textColor
              )}
              onBlur={saveTitle}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  saveTitle()
                }
                if (e.key === 'Escape') {
                  setEditingTitle(false)
                }
              }}
              autoFocus
            />
          ) : (
            <div
              onClick={() => setEditingTitle(true)}
              className={cn(
                'flex-1 text-sm font-semibold cursor-pointer hover:opacity-80 transition-opacity',
                config.textColor
              )}
            >
              {title || config.label.toUpperCase()}
            </div>
          )}

          {/* Type selector */}
          <div className="relative">
            <button
              onClick={() => setShowTypeSelector(!showTypeSelector)}
              className={cn('p-1 rounded hover:bg-black/10 transition-colors', config.iconColor)}
              title="Cambiar tipo"
            >
              <ChevronDown className="w-4 h-4" />
            </button>

            {showTypeSelector && (
              <>
                <div className="fixed inset-0 z-[9]" onClick={() => setShowTypeSelector(false)} />
                <div className="absolute top-full right-0 mt-1 bg-surface border border-border rounded-lg shadow-lg z-10 overflow-hidden min-w-[150px]">
                  {(Object.keys(calloutConfig) as CalloutType[]).map((calloutType) => {
                    const typeConfig = calloutConfig[calloutType]
                    const TypeIcon = typeConfig.icon
                    return (
                      <button
                        key={calloutType}
                        onClick={() => changeType(calloutType)}
                        className={cn(
                          'w-full px-4 py-2 flex items-center gap-2 hover:bg-border transition-colors text-left',
                          type === calloutType && 'bg-accent/10'
                        )}
                      >
                        <TypeIcon className={cn('w-4 h-4', typeConfig.iconColor)} />
                        <span className="text-sm">{typeConfig.label}</span>
                      </button>
                    )
                  })}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Content */}
        <div className={cn('px-4 py-3', config.bgColor)}>
          <NodeViewContent className="outline-none text-text-primary" />
        </div>
      </div>
    </NodeViewWrapper>
  )
}

// TipTap extension
export const CalloutBlock = Node.create({
  name: 'calloutBlock',

  group: 'block',

  content: 'block+',

  defining: true,

  addAttributes() {
    return {
      type: {
        default: 'info',
        parseHTML: (element) => element.getAttribute('data-type') || 'info',
        renderHTML: (attributes) => {
          return {
            'data-type': attributes.type,
          }
        },
      },
      title: {
        default: null,
      },
      icon: {
        default: null,
      },
    }
  },

  parseHTML() {
    return [
      {
        tag: 'div[data-callout]',
      },
    ]
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes({ 'data-callout': 'true' }, HTMLAttributes), 0]
  },

  addNodeView() {
    return ReactNodeViewRenderer(CalloutComponent)
  },

  addCommands() {
    return {
      setCalloutBlock:
        (attrs = { type: 'info' as CalloutType }) =>
        ({ commands }: any) => {
          return commands.wrapIn(this.name, attrs)
        },
    } as any
  },
})
