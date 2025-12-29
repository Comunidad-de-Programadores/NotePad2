import { Extension } from '@tiptap/core'
import { Plugin, PluginKey } from '@tiptap/pm/state'

export interface DragHandleOptions {
  HTMLAttributes: Record<string, any>
}

/**
 * DragHandle Extension
 * Adds visual drag handles to blocks and enhances drag & drop experience
 * HU-046: Drag & Drop de Bloques
 *
 * Note: This extension works with TipTap's built-in drag and drop functionality
 * It adds visual affordances (handles) and enhanced feedback during dragging
 */
export const DragHandle = Extension.create<DragHandleOptions>({
  name: 'dragHandle',

  addOptions() {
    return {
      HTMLAttributes: {},
    }
  },

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey('dragHandle'),
        props: {
          // Add drag handle attribute to block-level elements
          attributes: {
            class: 'drag-handle-enabled',
          },
        },
        view() {
          return {
            update: (view) => {
              // Find all block-level nodes and add drag handles via DOM manipulation
              const editorElement = view.dom as HTMLElement

              // Add drag handle icons to block elements
              editorElement.querySelectorAll('.ProseMirror > *').forEach((element) => {
                if (!element.querySelector('.drag-handle')) {
                  const handle = document.createElement('div')
                  handle.className = 'drag-handle'
                  handle.contentEditable = 'false'
                  handle.setAttribute('data-drag-handle', 'true')
                  handle.innerHTML = `
                    <svg width="10" height="16" viewBox="0 0 10 16" fill="currentColor">
                      <circle cx="2" cy="2" r="1.5"/>
                      <circle cx="7" cy="2" r="1.5"/>
                      <circle cx="2" cy="8" r="1.5"/>
                      <circle cx="7" cy="8" r="1.5"/>
                      <circle cx="2" cy="14" r="1.5"/>
                      <circle cx="7" cy="14" r="1.5"/>
                    </svg>
                  `

                  // On handle mousedown, start dragging the parent element
                  handle.addEventListener('mousedown', () => {
                    const parent = element as HTMLElement
                    parent.setAttribute('draggable', 'true')

                    // Trigger drag on the parent element
                    setTimeout(() => {
                      const dragEvent = new DragEvent('dragstart', {
                        bubbles: true,
                        cancelable: true,
                      })
                      parent.dispatchEvent(dragEvent)
                    }, 0)
                  })

                  element.insertBefore(handle, element.firstChild)
                }
              })
            },
          }
        },
      }),
    ]
  },

  // Ensure blocks are draggable
  addGlobalAttributes() {
    return [
      {
        types: [
          'paragraph',
          'heading',
          'codeBlock',
          'quoteBlock',
          'calloutBlock',
          'toggleBlock',
          'bulletList',
          'orderedList',
          'taskList',
          'horizontalRule',
        ],
        attributes: {
          'data-drag-handle': {
            default: null,
            parseHTML: (element) => element.getAttribute('data-drag-handle'),
            renderHTML: () => {
              return {
                'data-drag-handle': 'true',
              }
            },
          },
        },
      },
    ]
  },
})
