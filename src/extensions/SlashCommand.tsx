import { Extension } from '@tiptap/core'
import { Plugin, PluginKey } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import { ReactRenderer } from '@tiptap/react'
import tippy, { type Instance as TippyInstance } from 'tippy.js'
import { SlashCommandMenu } from '../components/editor/SlashCommandMenu'
import { blockTypes, searchBlocks } from '../lib/blockTypes'

interface PluginState {
  active: boolean
  range: { from: number; to: number } | null
  query: string
}

export interface SlashCommandOptions {
  onRecentBlockUsed?: (blockId: string) => void
  recentBlocks?: string[]
}

export const SlashCommand = Extension.create<SlashCommandOptions>({
  name: 'slashCommand',

  addOptions() {
    return {
      onRecentBlockUsed: () => {},
      recentBlocks: [],
    }
  },

  addProseMirrorPlugins() {
    const pluginKey = new PluginKey<PluginState>('slashCommand')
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

            // Check if we're at the start of a line or after whitespace
            const lines = textBefore.split('\n')
            const currentLine = lines[lines.length - 1]

            // Match "/" at the start of a line or after whitespace
            const match = currentLine.match(/(?:^|\s)(\/[\w]*)$/)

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
                class: 'slash-command-active',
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
                const filteredBlocks = searchBlocks(query)

                component = new ReactRenderer(SlashCommandMenu, {
                  props: {
                    items: filteredBlocks,
                    query,
                    recentBlocks: options.recentBlocks || [],
                    onSelect: (blockId: string) => {
                      const block = blockTypes.find((b) => b.id === blockId)
                      if (block && range) {
                        // Delete the slash command text
                        view.dispatch(
                          view.state.tr.deleteRange(range.from, range.to)
                        )

                        // Execute block action
                        block.action(editor)

                        // Track recent block usage
                        options.onRecentBlockUsed?.(blockId)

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
                const filteredBlocks = searchBlocks(query)
                component.updateProps({
                  items: filteredBlocks,
                  query,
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
