import { Extension } from '@tiptap/core'
import '@tiptap/extension-text-style'

export interface TextColorOptions {
  types: string[]
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    textColor: {
      /**
       * Set the text color
       */
      setColor: (color: string) => ReturnType
      /**
       * Unset the text color
       */
      unsetColor: () => ReturnType
    }
  }
}

/**
 * Custom Text Color Extension (HU-023)
 * Works with our predefined color palette
 */
export const TextColor = Extension.create<TextColorOptions>({
  name: 'textColor',

  addOptions() {
    return {
      types: ['textStyle'],
    }
  },

  addGlobalAttributes() {
    return [
      {
        types: this.options.types,
        attributes: {
          color: {
            default: null,
            parseHTML: (element) => element.getAttribute('data-color'),
            renderHTML: (attributes) => {
              if (!attributes.color) {
                return {}
              }

              return {
                'data-color': attributes.color,
                class: `text-color-${attributes.color}`,
              }
            },
          },
        },
      },
    ]
  },

  addCommands() {
    return {
      setColor:
        (color: string) =>
        ({ chain }) => {
          return chain().setMark('textStyle', { color }).run()
        },
      unsetColor:
        () =>
        ({ chain }) => {
          return chain().setMark('textStyle', { color: null }).unsetMark('textStyle').run()
        },
    }
  },
})
