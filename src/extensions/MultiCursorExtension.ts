/**
 * MultiCursorExtension - VS Code-style multi-cursor editing with Alt+Click
 *
 * Features:
 * - Alt+Click to add cursors at specific positions
 * - Alt+Ctrl+Up/Down to add cursors above/below
 * - Type to edit at all cursor positions simultaneously
 * - Escape to clear all additional cursors
 * - Visual decorations for each cursor
 */

import { Extension } from '@tiptap/core'
import { Plugin, PluginKey, TextSelection, Transaction } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import type { EditorView } from '@tiptap/pm/view'

export interface MultiCursorState {
  cursors: number[] // Array of cursor positions (document positions)
  isActive: boolean
}

const MULTI_CURSOR_PLUGIN_KEY = new PluginKey<MultiCursorState>('multiCursor')

// Metadata key to mark transactions as multi-cursor operations
const MULTI_CURSOR_META = 'multiCursorOperation'

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    multiCursor: {
      addCursorAtPosition: (pos: number) => ReturnType
      addCursorAbove: () => ReturnType
      addCursorBelow: () => ReturnType
      clearAllCursors: () => ReturnType
      toggleMultiCursor: () => ReturnType
    }
  }
}

export const MultiCursorExtension = Extension.create({
  name: 'multiCursor',

  addOptions() {
    return {
      cursorColor: 'var(--color-accent, #3b82f6)',
      cursorWidth: 2,
    }
  },

  addCommands() {
    return {
      addCursorAtPosition: (pos: number) => ({ editor, tr }) => {
        const pluginState = MULTI_CURSOR_PLUGIN_KEY.getState(editor.state)
        if (!pluginState) return false

        const newCursors = [...pluginState.cursors]

        // Don't add duplicate cursors at the same position
        if (!newCursors.includes(pos)) {
          newCursors.push(pos)
          newCursors.sort((a, b) => a - b)
        }

        tr.setMeta(MULTI_CURSOR_PLUGIN_KEY, {
          cursors: newCursors,
          isActive: true,
        })
        tr.setMeta(MULTI_CURSOR_META, true)

        return true
      },

      addCursorAbove: () => ({ editor, tr, state }) => {
        const { selection } = state
        const $pos = selection.$from

        // Get the position at the same column in the line above
        const currentLine = $pos.parent
        const offsetInLine = $pos.parentOffset

        // Find the start of current line and go up
        const lineStart = $pos.pos - offsetInLine
        if (lineStart <= 1) return false

        // Resolve position before current line
        const $before = state.doc.resolve(lineStart - 1)
        const prevLineStart = $before.pos - $before.parentOffset
        const prevLineLength = $before.parent.content.size

        // Calculate target position in previous line
        const targetOffset = Math.min(offsetInLine, prevLineLength)
        const newPos = prevLineStart + targetOffset

        const pluginState = MULTI_CURSOR_PLUGIN_KEY.getState(editor.state)
        if (!pluginState) return false

        const newCursors = [...pluginState.cursors]
        if (!newCursors.includes(newPos)) {
          newCursors.push(newPos)
          newCursors.sort((a, b) => a - b)
        }

        tr.setMeta(MULTI_CURSOR_PLUGIN_KEY, {
          cursors: newCursors,
          isActive: true,
        })
        tr.setMeta(MULTI_CURSOR_META, true)

        return true
      },

      addCursorBelow: () => ({ editor, tr, state }) => {
        const { selection } = state
        const $pos = selection.$from

        // Get the position at the same column in the line below
        const offsetInLine = $pos.parentOffset
        const lineEnd = $pos.pos + ($pos.parent.content.size - offsetInLine)

        if (lineEnd >= state.doc.content.size - 1) return false

        // Resolve position after current line
        const $after = state.doc.resolve(lineEnd + 1)
        const nextLineStart = $after.pos
        const nextLineLength = $after.parent.content.size

        // Calculate target position in next line
        const targetOffset = Math.min(offsetInLine, nextLineLength)
        const newPos = nextLineStart + targetOffset

        const pluginState = MULTI_CURSOR_PLUGIN_KEY.getState(editor.state)
        if (!pluginState) return false

        const newCursors = [...pluginState.cursors]
        if (!newCursors.includes(newPos)) {
          newCursors.push(newPos)
          newCursors.sort((a, b) => a - b)
        }

        tr.setMeta(MULTI_CURSOR_PLUGIN_KEY, {
          cursors: newCursors,
          isActive: true,
        })
        tr.setMeta(MULTI_CURSOR_META, true)

        return true
      },

      clearAllCursors: () => ({ tr }) => {
        tr.setMeta(MULTI_CURSOR_PLUGIN_KEY, {
          cursors: [],
          isActive: false,
        })
        tr.setMeta(MULTI_CURSOR_META, true)
        return true
      },

      toggleMultiCursor: () => ({ editor, tr }) => {
        const pluginState = MULTI_CURSOR_PLUGIN_KEY.getState(editor.state)
        if (!pluginState) return false

        tr.setMeta(MULTI_CURSOR_PLUGIN_KEY, {
          cursors: [],
          isActive: !pluginState.isActive,
        })
        tr.setMeta(MULTI_CURSOR_META, true)

        return true
      },
    }
  },

  addKeyboardShortcuts() {
    return {
      // Clear all cursors with Escape
      'Escape': ({ editor }) => {
        const pluginState = MULTI_CURSOR_PLUGIN_KEY.getState(editor.state)
        if (pluginState && pluginState.cursors.length > 0) {
          editor.commands.clearAllCursors()
          return true
        }
        return false
      },

      // Alt+Ctrl+Up to add cursor above
      'Alt-Control-ArrowUp': ({ editor }) => {
        return editor.commands.addCursorAbove()
      },
      'Alt-Meta-ArrowUp': ({ editor }) => {
        return editor.commands.addCursorAbove()
      },

      // Alt+Ctrl+Down to add cursor below
      'Alt-Control-ArrowDown': ({ editor }) => {
        return editor.commands.addCursorBelow()
      },
      'Alt-Meta-ArrowDown': ({ editor }) => {
        return editor.commands.addCursorBelow()
      },
    }
  },

  addProseMirrorPlugins() {
    const extension = this

    return [
      new Plugin<MultiCursorState>({
        key: MULTI_CURSOR_PLUGIN_KEY,

        state: {
          init(): MultiCursorState {
            return {
              cursors: [],
              isActive: false,
            }
          },

          apply(tr, state): MultiCursorState {
            // Check if this transaction has multi-cursor metadata
            const meta = tr.getMeta(MULTI_CURSOR_PLUGIN_KEY)
            if (meta) {
              return meta
            }

            // If document changed, update cursor positions
            if (tr.docChanged && state.cursors.length > 0) {
              const newCursors = state.cursors
                .map(pos => tr.mapping.map(pos))
                .filter(pos => pos > 0 && pos <= tr.doc.content.size)

              // Remove duplicates after mapping
              const uniqueCursors = [...new Set(newCursors)]

              return {
                ...state,
                cursors: uniqueCursors,
              }
            }

            return state
          },
        },

        props: {
          // Handle Alt+Click to add cursors
          handleDOMEvents: {
            mousedown(view: EditorView, event: MouseEvent) {
              // Only handle Alt+Click (left button)
              if (!event.altKey || event.button !== 0) {
                return false
              }

              // Get position from click coordinates
              const pos = view.posAtCoords({
                left: event.clientX,
                top: event.clientY,
              })

              if (!pos) return false

              const { state, dispatch } = view
              const pluginState = MULTI_CURSOR_PLUGIN_KEY.getState(state)

              if (!pluginState) return false

              // Get the current cursor position
              const currentPos = state.selection.from

              // Create new cursors array
              let newCursors = [...pluginState.cursors]

              // If this is the first additional cursor, add the main cursor too
              if (newCursors.length === 0) {
                newCursors.push(currentPos)
              }

              // Add or remove the clicked position
              const clickedPos = pos.pos
              const existingIndex = newCursors.findIndex(p => Math.abs(p - clickedPos) < 2)

              if (existingIndex >= 0) {
                // Remove cursor if clicking on existing one
                newCursors.splice(existingIndex, 1)
              } else {
                // Add new cursor
                newCursors.push(clickedPos)
              }

              // Sort cursors by position
              newCursors.sort((a, b) => a - b)

              // Create transaction with new state
              const tr = state.tr
              tr.setMeta(MULTI_CURSOR_PLUGIN_KEY, {
                cursors: newCursors,
                isActive: newCursors.length > 0,
              })
              tr.setMeta(MULTI_CURSOR_META, true)

              // Move main selection to clicked position
              const $pos = state.doc.resolve(clickedPos)
              tr.setSelection(TextSelection.create(state.doc, $pos.pos))

              dispatch(tr)

              // Prevent default to avoid text selection
              event.preventDefault()
              return true
            },
          },

          // Handle text input at all cursor positions
          handleTextInput(view: EditorView, from: number, to: number, text: string) {
            const state = view.state
            const pluginState = MULTI_CURSOR_PLUGIN_KEY.getState(state)

            if (!pluginState || pluginState.cursors.length <= 1) {
              return false
            }

            // Apply text insertion at all cursor positions
            let tr = state.tr

            // Sort cursors in reverse order to prevent position shifting issues
            const sortedCursors = [...pluginState.cursors].sort((a, b) => b - a)

            // Insert text at each cursor position (from end to start)
            for (const cursorPos of sortedCursors) {
              // Skip the main selection position (will be handled by default behavior)
              if (cursorPos === from) continue

              try {
                tr = tr.insertText(text, cursorPos, cursorPos)
              } catch (e) {
                // Position might be invalid, skip it
                console.warn('MultiCursor: Invalid position', cursorPos)
              }
            }

            // Update cursor positions after insertions
            const textLength = text.length
            const newCursors = pluginState.cursors.map(pos => {
              // Count how many insertions happened before this position
              const insertionsBefore = sortedCursors.filter(p => p < pos && p !== from).length
              return pos + (insertionsBefore * textLength)
            })

            tr.setMeta(MULTI_CURSOR_PLUGIN_KEY, {
              cursors: newCursors,
              isActive: true,
            })

            view.dispatch(tr)
            return false // Let default handler also run for the main cursor
          },

          // Handle key events for backspace/delete at all cursors
          handleKeyDown(view: EditorView, event: KeyboardEvent) {
            const state = view.state
            const pluginState = MULTI_CURSOR_PLUGIN_KEY.getState(state)

            if (!pluginState || pluginState.cursors.length <= 1) {
              return false
            }

            // Handle Backspace
            if (event.key === 'Backspace') {
              let tr = state.tr
              const sortedCursors = [...pluginState.cursors].sort((a, b) => b - a)
              const mainPos = state.selection.from

              for (const cursorPos of sortedCursors) {
                if (cursorPos === mainPos) continue
                if (cursorPos <= 1) continue

                try {
                  tr = tr.delete(cursorPos - 1, cursorPos)
                } catch (e) {
                  console.warn('MultiCursor: Invalid delete position', cursorPos)
                }
              }

              // Update cursor positions
              const newCursors = pluginState.cursors
                .map(pos => {
                  const deletionsBefore = sortedCursors.filter(p => p < pos && p !== mainPos && p > 1).length
                  return Math.max(1, pos - deletionsBefore)
                })
                .filter(pos => pos > 0)

              tr.setMeta(MULTI_CURSOR_PLUGIN_KEY, {
                cursors: newCursors,
                isActive: newCursors.length > 1,
              })

              view.dispatch(tr)
              return false // Let default handler also run
            }

            // Handle Delete
            if (event.key === 'Delete') {
              let tr = state.tr
              const sortedCursors = [...pluginState.cursors].sort((a, b) => b - a)
              const mainPos = state.selection.from
              const docSize = state.doc.content.size

              for (const cursorPos of sortedCursors) {
                if (cursorPos === mainPos) continue
                if (cursorPos >= docSize) continue

                try {
                  tr = tr.delete(cursorPos, cursorPos + 1)
                } catch (e) {
                  console.warn('MultiCursor: Invalid delete position', cursorPos)
                }
              }

              // Update cursor positions
              const newCursors = pluginState.cursors
                .map(pos => {
                  const deletionsBefore = sortedCursors.filter(p => p < pos && p !== mainPos).length
                  return pos - deletionsBefore
                })
                .filter(pos => pos > 0 && pos <= tr.doc.content.size)

              tr.setMeta(MULTI_CURSOR_PLUGIN_KEY, {
                cursors: newCursors,
                isActive: newCursors.length > 1,
              })

              view.dispatch(tr)
              return false
            }

            return false
          },

          // Create decorations for visual cursors
          decorations(state) {
            const pluginState = MULTI_CURSOR_PLUGIN_KEY.getState(state)

            if (!pluginState || pluginState.cursors.length <= 1) {
              return DecorationSet.empty
            }

            const decorations: Decoration[] = []
            const mainPos = state.selection.from

            for (const cursorPos of pluginState.cursors) {
              // Skip the main cursor (it's shown by default)
              if (cursorPos === mainPos) continue

              // Validate position
              if (cursorPos < 1 || cursorPos > state.doc.content.size) continue

              try {
                // Create a widget decoration for the cursor
                const cursorWidget = Decoration.widget(cursorPos, () => {
                  const cursor = document.createElement('span')
                  cursor.className = 'multi-cursor'
                  cursor.setAttribute('data-multi-cursor', 'true')
                  return cursor
                }, {
                  side: 0,
                  key: `multi-cursor-${cursorPos}`,
                })

                decorations.push(cursorWidget)
              } catch (e) {
                // Position might be invalid
              }
            }

            return DecorationSet.create(state.doc, decorations)
          },
        },
      }),
    ]
  },
})

export default MultiCursorExtension
