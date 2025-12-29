import { Node, mergeAttributes } from '@tiptap/core'
import { ReactNodeViewRenderer } from '@tiptap/react'
import { NodeViewWrapper } from '@tiptap/react'
import { useCallback, useState, useRef, useEffect } from 'react'
import { X, Edit2, Check, AlertCircle } from 'lucide-react'
import katex from 'katex'
import 'katex/dist/katex.min.css'

interface MathAttributes {
  latex: string
  displayMode?: boolean // true for block mode ($$...$$), false for inline ($...$)
}

// Common LaTeX commands for autocomplete
const LATEX_COMMANDS = [
  '\\frac{}{}',
  '\\sqrt{}',
  '\\sum',
  '\\int',
  '\\alpha',
  '\\beta',
  '\\gamma',
  '\\delta',
  '\\epsilon',
  '\\theta',
  '\\lambda',
  '\\mu',
  '\\pi',
  '\\sigma',
  '\\infty',
  '\\lim',
  '\\sin',
  '\\cos',
  '\\tan',
  '\\log',
  '\\ln',
  '\\pm',
  '\\times',
  '\\div',
  '\\leq',
  '\\geq',
  '\\neq',
  '\\approx',
  '\\subset',
  '\\supset',
  '\\in',
  '\\notin',
  '\\forall',
  '\\exists',
  '\\partial',
  '\\nabla',
]

// Math editor component
function MathEditor({
  initialLatex,
  displayMode,
  onSave,
  onCancel,
}: {
  initialLatex: string
  displayMode: boolean
  onSave: (latex: string, displayMode: boolean) => void
  onCancel: () => void
}) {
  const [latex, setLatex] = useState(initialLatex)
  const [mode, setMode] = useState<boolean>(displayMode)
  const [error, setError] = useState<string | null>(null)
  const [rendered, setRendered] = useState<string>('')
  const [showAutocomplete, setShowAutocomplete] = useState(false)
  const [autocompleteFilter, setAutocompleteFilter] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // Render LaTeX preview
  useEffect(() => {
    if (!latex.trim()) {
      setRendered('')
      setError(null)
      return
    }

    try {
      const html = katex.renderToString(latex, {
        displayMode: mode,
        throwOnError: true,
        errorColor: '#ef4444',
      })
      setRendered(html)
      setError(null)
    } catch (err: any) {
      setError(err.message || 'Error de sintaxis LaTeX')
      setRendered('')
    }
  }, [latex, mode])

  const handleSave = () => {
    if (error || !latex.trim()) {
      return
    }
    onSave(latex, mode)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault()
      handleSave()
    }
    if (e.key === 'Escape') {
      e.preventDefault()
      onCancel()
    }
    if (e.key === '\\') {
      setShowAutocomplete(true)
      setAutocompleteFilter('')
    }
  }

  const filteredCommands = LATEX_COMMANDS.filter(cmd =>
    cmd.toLowerCase().includes(autocompleteFilter.toLowerCase())
  ).slice(0, 10)

  return (
    <div className="p-4 bg-surface border border-border rounded-lg">
      {/* Mode toggle */}
      <div className="flex items-center gap-2 mb-3">
        <label className="text-sm text-text-secondary">Modo:</label>
        <button
          onClick={() => setMode(false)}
          className={`px-3 py-1 text-sm rounded transition-colors ${
            !mode
              ? 'bg-accent text-white'
              : 'bg-background-hover text-text-secondary hover:bg-background-hover/80'
          }`}
        >
          Inline ($...$)
        </button>
        <button
          onClick={() => setMode(true)}
          className={`px-3 py-1 text-sm rounded transition-colors ${
            mode
              ? 'bg-accent text-white'
              : 'bg-background-hover text-text-secondary hover:bg-background-hover/80'
          }`}
        >
          Block ($$...$$)
        </button>
      </div>

      {/* LaTeX input */}
      <div className="mb-3">
        <label className="block text-sm font-medium text-text-primary mb-2">
          Código LaTeX
        </label>
        <div className="relative">
          <textarea
            ref={textareaRef}
            value={latex}
            onChange={(e) => setLatex(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ejemplo: E = mc^2 o \frac{a}{b} or \int_{0}^{\infty}"
            className="w-full px-3 py-2 border border-border rounded-lg bg-surface text-text-primary focus:outline-none focus:ring-2 focus:ring-accent font-mono text-sm resize-none"
            rows={mode ? 6 : 3}
            autoFocus
          />

          {/* Autocomplete suggestions */}
          {showAutocomplete && filteredCommands.length > 0 && (
            <div className="absolute z-10 mt-1 w-full bg-surface border border-border rounded-lg shadow-lg max-h-48 overflow-y-auto">
              {filteredCommands.map((cmd, index) => (
                <button
                  key={index}
                  onClick={() => {
                    const cursorPos = textareaRef.current?.selectionStart || 0
                    const newLatex = latex.slice(0, cursorPos) + cmd + latex.slice(cursorPos)
                    setLatex(newLatex)
                    setShowAutocomplete(false)
                    textareaRef.current?.focus()
                  }}
                  className="w-full px-3 py-2 text-left text-sm text-text-primary hover:bg-background-hover transition-colors font-mono"
                >
                  {cmd}
                </button>
              ))}
            </div>
          )}
        </div>
        <p className="mt-1 text-xs text-text-secondary">
          Usa comandos LaTeX estándar. Presiona Ctrl+Enter para guardar, Esc para cancelar.
        </p>
      </div>

      {/* Preview */}
      <div className="mb-3">
        <label className="block text-sm font-medium text-text-primary mb-2">
          Vista previa
        </label>
        <div className={`p-4 border border-border rounded-lg bg-background-secondary min-h-[60px] ${mode ? 'text-center' : ''}`}>
          {rendered ? (
            <div dangerouslySetInnerHTML={{ __html: rendered }} />
          ) : error ? (
            <div className="flex items-start gap-2 text-red-500 text-sm">
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          ) : (
            <span className="text-text-secondary text-sm italic">
              La ecuación aparecerá aquí...
            </span>
          )}
        </div>
      </div>

      {/* Common commands helper */}
      <div className="mb-3">
        <label className="block text-sm font-medium text-text-primary mb-2">
          Comandos comunes
        </label>
        <div className="flex flex-wrap gap-1">
          {LATEX_COMMANDS.slice(0, 12).map((cmd, index) => (
            <button
              key={index}
              onClick={() => {
                const cursorPos = textareaRef.current?.selectionStart || latex.length
                const newLatex = latex.slice(0, cursorPos) + cmd + latex.slice(cursorPos)
                setLatex(newLatex)
                textareaRef.current?.focus()
              }}
              className="px-2 py-1 text-xs bg-background-hover hover:bg-background-hover/80 rounded transition-colors font-mono"
            >
              {cmd}
            </button>
          ))}
        </div>
      </div>

      {/* Actions */}
      <div className="flex justify-end gap-2">
        <button
          onClick={onCancel}
          className="px-4 py-2 text-sm text-text-secondary hover:text-text-primary transition-colors"
        >
          Cancelar
        </button>
        <button
          onClick={handleSave}
          disabled={!!error || !latex.trim()}
          className="px-4 py-2 text-sm bg-accent text-white rounded-lg hover:bg-accent/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
        >
          <Check className="w-4 h-4" />
          Guardar
        </button>
      </div>
    </div>
  )
}

// Math display component
function MathDisplay({
  latex,
  displayMode,
  onEdit,
  onDelete,
}: {
  latex: string
  displayMode: boolean
  onEdit: () => void
  onDelete: () => void
}) {
  const [rendered, setRendered] = useState<string>('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    try {
      const html = katex.renderToString(latex, {
        displayMode,
        throwOnError: true,
        errorColor: '#ef4444',
      })
      setRendered(html)
      setError(null)
    } catch (err: any) {
      setError(err.message || 'Error de sintaxis LaTeX')
      setRendered('')
    }
  }, [latex, displayMode])

  return (
    <div className="my-4 group">
      <div className={`relative p-4 bg-surface border border-border rounded-lg ${displayMode ? 'text-center' : ''}`}>
        {rendered ? (
          <div dangerouslySetInnerHTML={{ __html: rendered }} />
        ) : (
          <div className="flex items-start gap-2 text-red-500 text-sm">
            <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Controls overlay */}
        <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
          <button
            onClick={onEdit}
            className="p-2 bg-overlay hover:bg-black/70 text-white rounded-lg transition-colors"
            title="Editar"
          >
            <Edit2 className="w-4 h-4" />
          </button>
          <button
            onClick={onDelete}
            className="p-2 bg-overlay hover:bg-black/70 text-white rounded-lg transition-colors"
            title="Eliminar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Show raw LaTeX on hover */}
        <div className="absolute bottom-2 left-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <span className="text-xs text-text-secondary bg-overlay text-white px-2 py-1 rounded font-mono">
            {displayMode ? '$$' : '$'}{latex}{displayMode ? '$$' : '$'}
          </span>
        </div>
      </div>
    </div>
  )
}

// Math block component
function MathComponent(props: any) {
  const { node, updateAttributes, deleteNode } = props
  const { latex, displayMode = true } = node.attrs as MathAttributes
  const [isEditing, setIsEditing] = useState(!latex)

  const handleSave = useCallback(
    (newLatex: string, newDisplayMode: boolean) => {
      updateAttributes({ latex: newLatex, displayMode: newDisplayMode })
      setIsEditing(false)
    },
    [updateAttributes]
  )

  if (isEditing || !latex) {
    return (
      <NodeViewWrapper>
        <MathEditor
          initialLatex={latex || ''}
          displayMode={displayMode}
          onSave={handleSave}
          onCancel={() => {
            if (!latex) {
              deleteNode()
            } else {
              setIsEditing(false)
            }
          }}
        />
      </NodeViewWrapper>
    )
  }

  return (
    <NodeViewWrapper>
      <MathDisplay
        latex={latex}
        displayMode={displayMode}
        onEdit={() => setIsEditing(true)}
        onDelete={deleteNode}
      />
    </NodeViewWrapper>
  )
}

// TipTap extension
export const MathBlock = Node.create({
  name: 'mathBlock',

  group: 'block',

  atom: true,

  draggable: true,

  addAttributes() {
    return {
      latex: {
        default: '',
      },
      displayMode: {
        default: true,
      },
    }
  },

  parseHTML() {
    return [
      {
        tag: 'div[data-type="math-block"]',
      },
    ]
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes({ 'data-type': 'math-block' }, HTMLAttributes)]
  },

  addNodeView() {
    return ReactNodeViewRenderer(MathComponent)
  },

  addCommands() {
    return {
      setMathBlock:
        (attrs: Partial<MathAttributes>) =>
        ({ commands }: any) => {
          return commands.insertContent({
            type: this.name,
            attrs,
          })
        },
    } as any
  },
})
