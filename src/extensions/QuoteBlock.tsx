import { Node, mergeAttributes } from '@tiptap/core'
import { ReactNodeViewRenderer } from '@tiptap/react'
import { NodeViewWrapper, NodeViewContent } from '@tiptap/react'
import { useState, useRef, useCallback } from 'react'
import { cn } from '@/lib/utils'

interface QuoteAttributes {
  author?: string
  italic?: boolean
}

// Quote component with author field
function QuoteComponent(props: any) {
  const { node, updateAttributes } = props
  const { author, italic = true } = node.attrs as QuoteAttributes
  const [editingAuthor, setEditingAuthor] = useState(false)
  const authorRef = useRef<HTMLInputElement>(null)

  const saveAuthor = useCallback(() => {
    if (authorRef.current) {
      updateAttributes({ author: authorRef.current.value })
      setEditingAuthor(false)
    }
  }, [updateAttributes])

  const toggleItalic = useCallback(() => {
    updateAttributes({ italic: !italic })
  }, [updateAttributes, italic])

  return (
    <NodeViewWrapper>
      <div className="my-4 relative">
        <blockquote
          className={cn(
            'relative pl-6 pr-4 py-4 border-l-4 border-accent bg-accent/5 rounded-r-lg',
            italic && 'italic'
          )}
        >
          {/* Quote content */}
          <div className="text-text-primary">
            <NodeViewContent className="outline-none" />
          </div>

          {/* Author/source */}
          {editingAuthor ? (
            <div className="mt-3 pt-3 border-t border-accent/20">
              <input
                ref={authorRef}
                type="text"
                defaultValue={author || ''}
                placeholder="— Autor o fuente"
                className="w-full px-3 py-1 text-sm border border-border rounded bg-surface text-text-primary focus:outline-none focus:ring-2 focus:ring-accent"
                onBlur={saveAuthor}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    saveAuthor()
                  }
                  if (e.key === 'Escape') {
                    setEditingAuthor(false)
                  }
                }}
                autoFocus
              />
            </div>
          ) : (
            <>
              {author && (
                <div
                  onClick={() => setEditingAuthor(true)}
                  className="mt-3 pt-3 border-t border-accent/20 text-sm text-text-secondary hover:text-text-primary cursor-pointer transition-colors"
                >
                  — {author}
                </div>
              )}
            </>
          )}

          {/* Floating controls (visible on hover) */}
          <div className="absolute top-2 right-2 opacity-0 hover:opacity-100 focus-within:opacity-100 transition-opacity flex gap-1">
            <button
              onClick={toggleItalic}
              className={cn(
                'px-2 py-1 text-xs rounded transition-colors',
                italic
                  ? 'bg-accent text-white'
                  : 'bg-surface border border-border text-text-secondary hover:text-text-primary'
              )}
              title="Toggle italic"
            >
              <em>I</em>
            </button>
            {!editingAuthor && (
              <button
                onClick={() => setEditingAuthor(true)}
                className="px-2 py-1 text-xs rounded bg-surface border border-border text-text-secondary hover:text-text-primary transition-colors"
                title="Edit author"
              >
                {author ? 'Editar autor' : '+ Autor'}
              </button>
            )}
          </div>
        </blockquote>
      </div>
    </NodeViewWrapper>
  )
}

// TipTap extension
export const QuoteBlock = Node.create({
  name: 'quoteBlock',

  group: 'block',

  content: 'block+',

  defining: true,

  addAttributes() {
    return {
      author: {
        default: null,
      },
      italic: {
        default: true,
      },
    }
  },

  parseHTML() {
    return [
      {
        tag: 'blockquote[data-type="quote-block"]',
      },
    ]
  },

  renderHTML({ HTMLAttributes }) {
    return ['blockquote', mergeAttributes({ 'data-type': 'quote-block' }, HTMLAttributes), 0]
  },

  addNodeView() {
    return ReactNodeViewRenderer(QuoteComponent)
  },

  addCommands() {
    return {
      setQuoteBlock:
        (attrs = {}) =>
        ({ commands }: any) => {
          return commands.wrapIn(this.name, attrs)
        },
      toggleQuoteBlock:
        () =>
        ({ commands }: any) => {
          return commands.toggleWrap(this.name)
        },
    } as any
  },

  addKeyboardShortcuts() {
    return {
      'Mod-Shift-q': () => (this.editor.commands as any).toggleQuoteBlock(),
    }
  },
})
