import { Node, mergeAttributes } from '@tiptap/core'
import { ReactNodeViewRenderer } from '@tiptap/react'
import { NodeViewWrapper } from '@tiptap/react'
import { useCallback, useState, useEffect } from 'react'
import { List, Settings, ChevronDown, ChevronUp, X } from 'lucide-react'

interface TocAttributes {
  maxLevel?: 1 | 2 | 3
  style?: 'list' | 'numbered' | 'minimal'
}

interface HeadingEntry {
  id: string
  level: number
  text: string
  anchor: string
}

// Extract headings from editor content
function extractHeadingsFromEditor(editor: any, maxLevel: number = 3): HeadingEntry[] {
  const headings: HeadingEntry[] = []

  editor.state.doc.descendants((node: any, pos: number) => {
    if (node.type.name === 'heading' && node.attrs.level <= maxLevel) {
      const text = node.textContent
      const anchor = node.attrs.id || text.toLowerCase().replace(/\s+/g, '-').replace(/[^\w-]/g, '')

      headings.push({
        id: `heading-${pos}`,
        level: node.attrs.level,
        text,
        anchor,
      })
    }
  })

  return headings
}

// TOC component
function TocComponent(props: any) {
  const { node, updateAttributes, deleteNode, editor } = props
  const { maxLevel = 3, style = 'list' } = node.attrs as TocAttributes
  const [showSettings, setShowSettings] = useState(false)
  const [isCollapsed, setIsCollapsed] = useState(false)
  const [headings, setHeadings] = useState<HeadingEntry[]>([])

  // Update headings when editor content changes
  useEffect(() => {
    if (!editor) return

    const updateHeadings = () => {
      const extracted = extractHeadingsFromEditor(editor, maxLevel)
      setHeadings(extracted)
    }

    // Initial extraction
    updateHeadings()

    // Listen to editor updates
    editor.on('update', updateHeadings)

    return () => {
      editor.off('update', updateHeadings)
    }
  }, [editor, maxLevel])

  const handleHeadingClick = useCallback((anchor: string) => {
    // Find the heading element and scroll to it
    const element = document.querySelector(`[id="${anchor}"]`)
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, [])

  const handleMaxLevelChange = useCallback((level: 1 | 2 | 3) => {
    updateAttributes({ maxLevel: level })
  }, [updateAttributes])

  const handleStyleChange = useCallback((newStyle: 'list' | 'numbered' | 'minimal') => {
    updateAttributes({ style: newStyle })
  }, [updateAttributes])

  return (
    <NodeViewWrapper>
      <div className="my-4 group">
        <div className="p-4 bg-surface border border-border rounded-lg">
          {/* Header */}
          <div className="flex items-center justify-between mb-3">
            <button
              onClick={() => setIsCollapsed(!isCollapsed)}
              className="flex items-center gap-2 text-text-primary font-medium hover:text-accent transition-colors"
            >
              {isCollapsed ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
              <List className="w-5 h-5" />
              <span>Tabla de Contenidos</span>
              {headings.length > 0 && (
                <span className="text-xs text-text-secondary">({headings.length})</span>
              )}
            </button>

            <div className="flex items-center gap-1">
              <button
                onClick={() => setShowSettings(!showSettings)}
                className="p-1.5 text-text-secondary hover:text-accent hover:bg-background-hover rounded transition-colors"
                title="Configuración"
              >
                <Settings className="w-4 h-4" />
              </button>
              <button
                onClick={deleteNode}
                className="p-1.5 text-text-secondary hover:text-red-500 hover:bg-background-hover rounded transition-colors opacity-0 group-hover:opacity-100"
                title="Eliminar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Settings panel */}
          {showSettings && (
            <div className="mb-3 p-3 bg-background-secondary rounded-lg border border-border space-y-3">
              <div>
                <label className="text-xs font-medium text-text-primary block mb-2">
                  Niveles de encabezados
                </label>
                <div className="flex gap-2">
                  {[1, 2, 3].map((level) => (
                    <button
                      key={level}
                      onClick={() => handleMaxLevelChange(level as 1 | 2 | 3)}
                      className={`flex-1 px-2 py-1 text-xs rounded transition-colors ${
                        maxLevel === level
                          ? 'bg-accent text-white'
                          : 'bg-background-hover text-text-secondary hover:bg-background-hover/80'
                      }`}
                    >
                      H1-H{level}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-text-primary block mb-2">
                  Estilo
                </label>
                <div className="flex gap-2">
                  {(['list', 'numbered', 'minimal'] as const).map((s) => (
                    <button
                      key={s}
                      onClick={() => handleStyleChange(s)}
                      className={`flex-1 px-2 py-1 text-xs rounded transition-colors ${
                        style === s
                          ? 'bg-accent text-white'
                          : 'bg-background-hover text-text-secondary hover:bg-background-hover/80'
                      }`}
                    >
                      {s === 'list' ? 'Lista' : s === 'numbered' ? 'Numerado' : 'Minimal'}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Headings list */}
          {!isCollapsed && (
            <>
              {headings.length === 0 ? (
                <div className="text-sm text-text-secondary text-center py-4">
                  No hay encabezados en este documento. Agrega títulos (H1, H2, H3) para generar la tabla de contenidos.
                </div>
              ) : (
                <nav className="space-y-0.5">
                  {style === 'numbered' ? (
                    <ol className="space-y-0.5 list-decimal list-inside">
                      {headings.map((heading) => (
                        <li
                          key={heading.id}
                          style={{ marginLeft: `${(heading.level - 1) * 16}px` }}
                        >
                          <button
                            onClick={() => handleHeadingClick(heading.anchor)}
                            className="text-left text-sm hover:text-accent transition-colors text-text-secondary"
                          >
                            {heading.text}
                          </button>
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <ul className="space-y-0.5">
                      {headings.map((heading) => (
                        <li
                          key={heading.id}
                          style={{ marginLeft: `${(heading.level - 1) * 16}px` }}
                        >
                          <button
                            onClick={() => handleHeadingClick(heading.anchor)}
                            className="flex items-start gap-2 text-left text-sm hover:text-accent transition-colors w-full text-text-secondary"
                          >
                            {style === 'list' && (
                              <span className="text-text-secondary">•</span>
                            )}
                            <span className="flex-1">{heading.text}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </nav>
              )}
            </>
          )}
        </div>
      </div>
    </NodeViewWrapper>
  )
}

// TipTap extension
export const TocBlock = Node.create({
  name: 'tocBlock',

  group: 'block',

  atom: true,

  draggable: true,

  addAttributes() {
    return {
      maxLevel: {
        default: 3,
      },
      style: {
        default: 'list',
      },
    }
  },

  parseHTML() {
    return [
      {
        tag: 'div[data-type="toc-block"]',
      },
    ]
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes({ 'data-type': 'toc-block' }, HTMLAttributes)]
  },

  addNodeView() {
    return ReactNodeViewRenderer(TocComponent)
  },

  addCommands() {
    return {
      setTocBlock:
        (attrs: Partial<TocAttributes>) =>
        ({ commands }: any) => {
          return commands.insertContent({
            type: this.name,
            attrs,
          })
        },
    } as any
  },
})
