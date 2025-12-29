import { Extension } from '@tiptap/core'
import { Plugin, PluginKey } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import { ReactRenderer } from '@tiptap/react'
import tippy, { type Instance as TippyInstance } from 'tippy.js'
import { VariableSuggestionMenu } from '../components/editor/VariableSuggestionMenu'
import type { Variable } from '@/types/variable'

interface PluginState {
  active: boolean
  range: { from: number; to: number } | null
  query: string
}

export interface VariableSuggestionOptions {
  variables: Variable[]
  onSelect?: (variableId: string) => void
}

/**
 * Variable Suggestion Extension (HU-029)
 * Provides autocomplete for variables when typing @
 */
export const VariableSuggestion = Extension.create<VariableSuggestionOptions>({
  name: 'variableSuggestion',

  addOptions() {
    return {
      variables: [],
      onSelect: () => {},
    }
  },

  addProseMirrorPlugins() {
    const pluginKey = new PluginKey<PluginState>('variableSuggestion')
    const editor = this.editor
    const options = this.options

    return [
      new Plugin<PluginState>({
        key: pluginKey,

        state: {
          init(): PluginState {
            return {
              active: false,
              range: null,
              query: '',
            }
          },

          apply(tr): PluginState {
            const { selection } = tr
            const { empty, from } = selection

            // Check if selection is empty (cursor position)
            if (!empty) {
              return { active: false, range: null, query: '' }
            }

            // Get text before cursor
            const textBefore = tr.doc.textBetween(
              Math.max(0, from - 100),
              from,
              '\n',
              '\ufffc'
            )

            // Match "@" followed by optional alphanumeric/underscore characters
            const match = textBefore.match(/(?:^|\s)(@[\w]*)$/)

            if (match) {
              const query = match[1]
              const start = from - query.length
              const end = from

              return {
                active: true,
                range: { from: start, to: end },
                query,
              }
            }

            return { active: false, range: null, query: '' }
          },
        },

        props: {
          decorations(state) {
            const pluginState = pluginKey.getState(state)

            if (!pluginState?.active || !pluginState?.range) {
              return DecorationSet.empty
            }

            return DecorationSet.create(state.doc, [
              Decoration.inline(pluginState.range.from, pluginState.range.to, {
                class: 'variable-suggestion-active',
              }),
            ])
          },

          handleKeyDown(view, event) {
            const pluginState = pluginKey.getState(view.state)

            if (!pluginState?.active) {
              return false
            }

            // Let the React component handle arrow keys and Enter
            if (['ArrowUp', 'ArrowDown', 'Enter', 'Escape'].includes(event.key)) {
              return true
            }

            return false
          },
        },

        view() {
          let component: ReactRenderer | null = null
          let popup: TippyInstance[] | null = null

          return {
            update: (view, prevState) => {
              const pluginState = pluginKey.getState(view.state)
              const prevPluginState = pluginKey.getState(prevState)

              const active = pluginState?.active || false
              const range = pluginState?.range || null
              const query = pluginState?.query || ''
              const prevActive = prevPluginState?.active || false

              // Close menu if becoming inactive
              if (!active && prevActive) {
                if (popup && popup[0]) {
                  popup[0].destroy()
                }
                component?.destroy()
                popup = null
                component = null
                return
              }

              // Create menu if becoming active
              if (active && !prevActive && range) {
                const searchQuery = query.replace('@', '').toLowerCase()
                const filteredVariables = options.variables.filter((v) =>
                  v.name.toLowerCase().includes(searchQuery)
                )

                component = new ReactRenderer(VariableSuggestionMenu, {
                  props: {
                    variables: filteredVariables,
                    query: searchQuery,
                    onSelect: (variable: Variable) => {
                      if (range) {
                        // Delete the @ and search text
                        view.dispatch(
                          view.state.tr.deleteRange(range.from, range.to)
                        )

                        // Insert the variable node
                        editor
                          .chain()
                          .focus()
                          .insertVariable({
                            variableId: variable.id,
                            variableName: variable.name,
                          })
                          .run()

                        // Callback
                        options.onSelect?.(variable.id)

                        // Close menu
                        if (popup && popup[0]) {
                          popup[0].destroy()
                        }
                        component?.destroy()
                        popup = null
                        component = null
                      }
                    },
                    onClose: () => {
                      if (popup && popup[0]) {
                        popup[0].destroy()
                      }
                      component?.destroy()
                      popup = null
                      component = null
                    },
                  },
                  editor,
                })

                popup = tippy('body', {
                  getReferenceClientRect: () => {
                    const { from } = range
                    const coords = view.coordsAtPos(from)
                    return new DOMRect(coords.left, coords.top, 0, coords.bottom - coords.top)
                  },
                  appendTo: () => document.body,
                  content: component.element,
                  showOnCreate: true,
                  interactive: true,
                  trigger: 'manual',
                  placement: 'bottom-start',
                  maxWidth: 'none',
                })
              }

              // Update menu if query changed
              if (active && component) {
                const searchQuery = query.replace('@', '').toLowerCase()
                const filteredVariables = options.variables.filter((v) =>
                  v.name.toLowerCase().includes(searchQuery)
                )
                component.updateProps({
                  variables: filteredVariables,
                  query: searchQuery,
                })
              }
            },

            destroy: () => {
              if (popup && popup[0]) {
                popup[0].destroy()
              }
              component?.destroy()
            },
          }
        },
      }),
    ]
  },
})
