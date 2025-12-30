import { Node, mergeAttributes } from '@tiptap/core'
import { ReactNodeViewRenderer } from '@tiptap/react'
import { NodeViewWrapper } from '@tiptap/react'
import { useNotesStore } from '@/store/useNotesStore'
import { useAppStore } from '@/store/useAppStore'

export interface VariableOptions {
  HTMLAttributes: Record<string, any>
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    variable: {
      /**
       * Insert a variable
       */
      insertVariable: (attrs: { variableId: string; variableName: string }) => ReturnType
      /**
       * Update variable value
       */
      updateVariableValue: (variableId: string, value: string | number) => ReturnType
    }
  }
}

/**
 * Variable Component for rendering inline variables
 */
const VariableNodeView = ({ node }: any) => {
  const { variableId, variableName } = node.attrs
  const selectedNoteId = useNotesStore((state) => state.selectedNoteId)
  const notes = useNotesStore((state) => state.notes)
  const setEditingVariableId = useAppStore((state) => state.setEditingVariableId)
  const setShowVariableModal = useAppStore((state) => state.setShowVariableModal)

  // Find the variable value from the current note
  const currentNote = notes.find((n) => n.id === selectedNoteId)
  const variable = currentNote?.variables?.find((v) => v.id === variableId)
  const displayValue = variable?.value ?? variableName

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()

    // Ctrl/Cmd + Click to edit
    if (e.ctrlKey || e.metaKey) {
      setEditingVariableId(variableId)
      setShowVariableModal(true)
    }
  }

  return (
    <NodeViewWrapper as="span" className="variable-node">
      <span
        onClick={handleClick}
        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 cursor-pointer hover:bg-blue-200 dark:hover:bg-blue-800/40 transition-colors border border-blue-200 dark:border-blue-700/50"
        data-variable-id={variableId}
        data-variable-name={variableName}
        title={`Variable: ${variableName}${variable?.description ? `\n${variable.description}` : ''}\nCtrl/Cmd + Click para editar`}
      >
        <span className="text-xs">📌</span>
        <span className="text-sm font-medium">{displayValue}</span>
      </span>
    </NodeViewWrapper>
  )
}

/**
 * Variable Extension (HU-028 to HU-031)
 * Allows users to create and insert reusable variables in documents
 */
export const VariableExtension = Node.create<VariableOptions>({
  name: 'variable',
  group: 'inline',
  inline: true,
  atom: true,

  addOptions() {
    return {
      HTMLAttributes: {},
    }
  },

  addAttributes() {
    return {
      variableId: {
        default: null,
        parseHTML: (element) => element.getAttribute('data-variable-id'),
        renderHTML: (attributes) => {
          if (!attributes.variableId) {
            return {}
          }
          return {
            'data-variable-id': attributes.variableId,
          }
        },
      },
      variableName: {
        default: null,
        parseHTML: (element) => element.getAttribute('data-variable-name'),
        renderHTML: (attributes) => {
          if (!attributes.variableName) {
            return {}
          }
          return {
            'data-variable-name': attributes.variableName,
          }
        },
      },
    }
  },

  parseHTML() {
    return [
      {
        tag: 'span[data-variable-id]',
      },
    ]
  },

  renderHTML({ HTMLAttributes }) {
    // ✅ No content hole (0) because this is an atom node (no children allowed)
    return ['span', mergeAttributes(this.options.HTMLAttributes, HTMLAttributes)]
  },

  addNodeView() {
    return ReactNodeViewRenderer(VariableNodeView)
  },

  addCommands() {
    return {
      insertVariable:
        (attrs) =>
        ({ commands }) => {
          return commands.insertContent({
            type: this.name,
            attrs,
          })
        },
      updateVariableValue:
        () =>
        ({ tr, dispatch }) => {
          // This will trigger a re-render of all variable nodes with this ID
          // The actual update happens in the store, this just forces a refresh
          if (dispatch) {
            dispatch(tr)
          }
          return true
        },
    }
  },
})
