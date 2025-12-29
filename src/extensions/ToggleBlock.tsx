import { Node, mergeAttributes } from '@tiptap/core'
import { ReactNodeViewRenderer, type NodeViewProps } from '@tiptap/react'
import { NodeViewContent, NodeViewWrapper } from '@tiptap/react'
import { useState, useEffect } from 'react'
import { ChevronRight, ChevronDown } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    toggleBlock: {
      setToggleBlock: (attributes?: { title?: string; isOpen?: boolean; level?: number }) => ReturnType
      toggleToggleBlock: () => ReturnType
    }
  }
}

function ToggleBlockComponent({
  node,
  updateAttributes,
}: NodeViewProps) {
  const title = node.attrs.title as string
  const isOpenAttr = node.attrs.isOpen as boolean
  const level = Math.min((node.attrs.level as number) || 0, 5) // Max 5 levels

  const [isOpen, setIsOpen] = useState(isOpenAttr)

  // Sync with node attribute
  useEffect(() => {
    setIsOpen(isOpenAttr)
  }, [isOpenAttr])

  const toggleOpen = () => {
    const newState = !isOpen
    setIsOpen(newState)
    updateAttributes({ isOpen: newState })
  }

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    updateAttributes({ title: e.target.value })
  }

  return (
    <NodeViewWrapper className="toggle-block-wrapper my-2">
      <div
        className="toggle-block rounded-lg border border-border bg-surface overflow-hidden"
        style={{ marginLeft: `${level * 1.5}rem` }}
      >
        {/* Toggle Header */}
        <div
          className="toggle-header flex items-center gap-2 p-3 cursor-pointer hover:bg-surface-secondary transition-colors"
          onClick={toggleOpen}
        >
          <button
            className="toggle-icon flex-shrink-0 text-text-secondary hover:text-text-primary transition-colors"
            onClick={(e) => {
              e.stopPropagation()
              toggleOpen()
            }}
          >
            {isOpen ? (
              <ChevronDown className="w-5 h-5" />
            ) : (
              <ChevronRight className="w-5 h-5" />
            )}
          </button>
          <input
            type="text"
            value={title}
            onChange={handleTitleChange}
            onClick={(e) => e.stopPropagation()}
            placeholder="Toggle title..."
            className="flex-1 bg-transparent border-none outline-none font-medium text-text-primary placeholder-text-secondary"
          />
        </div>

        {/* Toggle Content */}
        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2, ease: 'easeInOut' }}
              className="toggle-content overflow-hidden"
            >
              <div className="p-3 pt-0">
                <NodeViewContent className="toggle-content-inner" />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </NodeViewWrapper>
  )
}

export const ToggleBlock = Node.create({
  name: 'toggleBlock',
  group: 'block',
  content: 'block+',
  draggable: true,

  addAttributes() {
    return {
      title: {
        default: '',
        parseHTML: (element) => element.getAttribute('data-title') || '',
        renderHTML: (attributes) => {
          return {
            'data-title': attributes.title,
          }
        },
      },
      isOpen: {
        default: false,
        parseHTML: (element) => element.getAttribute('data-is-open') === 'true',
        renderHTML: (attributes) => {
          return {
            'data-is-open': attributes.isOpen,
          }
        },
      },
      level: {
        default: 0,
        parseHTML: (element) => {
          const level = element.getAttribute('data-level')
          return level ? parseInt(level, 10) : 0
        },
        renderHTML: (attributes) => {
          return {
            'data-level': attributes.level,
          }
        },
      },
    }
  },

  parseHTML() {
    return [
      {
        tag: 'div[data-type="toggle-block"]',
      },
    ]
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, { 'data-type': 'toggle-block' }),
      ['div', { class: 'toggle-header' }, 0],
      ['div', { class: 'toggle-content' }, 0],
    ]
  },

  addNodeView() {
    return ReactNodeViewRenderer(ToggleBlockComponent)
  },

  addCommands() {
    return {
      setToggleBlock:
        (attributes: any) =>
        ({ commands }: any) => {
          return commands.insertContent({
            type: this.name,
            attrs: attributes,
            content: [
              {
                type: 'paragraph',
              },
            ],
          })
        },
      toggleToggleBlock:
        () =>
        ({ commands }: any) => {
          return commands.setToggleBlock({
            title: '',
            isOpen: true,
            level: 0,
          })
        },
    }
  },

  addKeyboardShortcuts() {
    return {
      // Ctrl/Cmd + Alt + T
      'Mod-Alt-t': () => {
        return this.editor.commands.toggleToggleBlock()
      },
    }
  },
})
