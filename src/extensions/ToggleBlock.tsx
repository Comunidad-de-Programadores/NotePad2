import { Node, mergeAttributes } from '@tiptap/core'
import { ReactNodeViewRenderer, type NodeViewProps } from '@tiptap/react'
import { NodeViewContent, NodeViewWrapper } from '@tiptap/react'
import { useRef } from 'react'
import { ChevronRight, ChevronDown } from 'lucide-react'

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    toggleBlock: {
      setToggleBlock: (attributes?: { title?: string; isOpen?: boolean; level?: number }) => ReturnType
      toggleToggleBlock: () => ReturnType
    }
  }
}

function ToggleBlockComponent({ node, updateAttributes }: NodeViewProps) {
  const title   = node.attrs.title   as string
  const isOpen  = node.attrs.isOpen  as boolean
  const level   = Math.min((node.attrs.level as number) || 0, 5)
  const inputRef = useRef<HTMLInputElement>(null)

  const toggle = () => updateAttributes({ isOpen: !isOpen })

  const saveTitle = () => {
    if (inputRef.current) {
      updateAttributes({ title: inputRef.current.value })
    }
  }

  return (
    <NodeViewWrapper className="toggle-block-wrapper my-2">
      <div
        className="toggle-block rounded-lg border border-border bg-surface overflow-hidden"
        style={{ marginLeft: `${level * 1.5}rem` }}
      >
        {/* ── Header ──────────────────────────────────────────────── */}
        <div
          className="toggle-header flex items-center gap-2 p-3 cursor-pointer hover:bg-surface-secondary transition-colors"
          onClick={toggle}
        >
          <button
            className="toggle-icon flex-shrink-0 text-text-secondary hover:text-text-primary transition-colors"
            onClick={(e) => { e.stopPropagation(); toggle() }}
            aria-label={isOpen ? 'Colapsar' : 'Expandir'}
          >
            {isOpen
              ? <ChevronDown  className="w-5 h-5" />
              : <ChevronRight className="w-5 h-5" />
            }
          </button>

          {/* Título: uncontrolled para no disparar transacciones en cada tecla */}
          <input
            ref={inputRef}
            type="text"
            key={title}               /* reinicia el input si el attr cambia externamente */
            defaultValue={title}
            placeholder="Título del toggle…"
            className="flex-1 bg-transparent border-none outline-none font-medium text-text-primary placeholder:text-text-secondary/50"
            onClick={(e) => e.stopPropagation()}
            onBlur={saveTitle}
            onKeyDown={(e) => {
              if (e.key === 'Enter') { e.preventDefault(); saveTitle() }
            }}
          />
        </div>

        {/* ── Contenido ───────────────────────────────────────────── */}
        {/*
          IMPORTANTE: NodeViewContent SIEMPRE debe estar en el DOM.
          Si se desmonta, ProseMirror pierde el contentDOM y corrompe el documento.
          Ocultamos visualmente con CSS en lugar de condicionar el render.
        */}
        <div
          className="toggle-content overflow-hidden transition-all duration-200 ease-in-out"
          style={{
            maxHeight:  isOpen ? '2000px' : '0px',
            opacity:    isOpen ? 1        : 0,
            visibility: isOpen ? 'visible' : 'hidden',
          }}
        >
          <div className="p-3 pt-0">
            <NodeViewContent className="toggle-content-inner outline-none" />
          </div>
        </div>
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
        parseHTML:  (el) => el.getAttribute('data-title') ?? '',
        renderHTML: (attrs) => ({ 'data-title': attrs.title ?? '' }),
      },
      isOpen: {
        default: false,
        parseHTML:  (el) => el.getAttribute('data-is-open') === 'true',
        renderHTML: (attrs) => ({ 'data-is-open': String(attrs.isOpen) }),
      },
      level: {
        default: 0,
        parseHTML: (el) => {
          const v = el.getAttribute('data-level')
          return v ? parseInt(v, 10) : 0
        },
        renderHTML: (attrs) => ({ 'data-level': attrs.level }),
      },
    }
  },

  parseHTML() {
    return [{ tag: 'div[data-type="toggle-block"]' }]
  },

  // ⚠️  Un ÚNICO slot de contenido (0).
  // El título se persiste como atributo data-title, no en el DOM de contenido.
  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, { 'data-type': 'toggle-block' }),
      0,
    ]
  },

  addNodeView() {
    return ReactNodeViewRenderer(ToggleBlockComponent)
  },

  addCommands() {
    return {
      setToggleBlock:
        (attributes: any) =>
        ({ commands }: any) =>
          commands.insertContent({
            type: this.name,
            attrs: attributes,
            content: [{ type: 'paragraph' }],
          }),

      toggleToggleBlock:
        () =>
        ({ commands }: any) =>
          commands.setToggleBlock({ title: '', isOpen: true, level: 0 }),
    }
  },

  addKeyboardShortcuts() {
    return {
      'Mod-Alt-t': () => this.editor.commands.toggleToggleBlock(),
    }
  },
})
