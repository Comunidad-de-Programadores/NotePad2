import { Extension } from '@tiptap/core'
import { Plugin, PluginKey } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'

export interface SearchOptions {
  searchTerm: string
  caseSensitive: boolean
  wholeWord: boolean
  useRegex: boolean
  currentIndex: number
}

export interface SearchResult {
  from: number
  to: number
  text: string
}

const searchPluginKey = new PluginKey('search')

export const SearchExtension = Extension.create({
  name: 'search',

  addOptions() {
    return {
      searchTerm: '',
      caseSensitive: false,
      wholeWord: false,
      useRegex: false,
      currentIndex: 0,
    }
  },

  addStorage() {
    return {
      results: [] as SearchResult[],
    }
  },

  addCommands() {
    return {
      setSearchTerm:
        (searchTerm: string) =>
        ({ editor }: { editor: any }) => {
          const extension = editor.extensionManager.extensions.find((ext: any) => ext.name === 'search')
          if (extension) {
            extension.options.searchTerm = searchTerm
          }
          editor.view.dispatch(editor.state.tr)
          return true
        },
      setSearchOptions:
        (options: Partial<SearchOptions>) =>
        ({ editor }: { editor: any }) => {
          const extension = editor.extensionManager.extensions.find((ext: any) => ext.name === 'search')
          if (extension) {
            Object.assign(extension.options, options)
          }
          editor.view.dispatch(editor.state.tr)
          return true
        },
      goToNextResult:
        () =>
        ({ editor }: { editor: any }) => {
          const extension = editor.extensionManager.extensions.find((ext: any) => ext.name === 'search')
          if (!extension) return false

          const results = extension.storage.results as SearchResult[]
          if (results.length === 0) return false

          const currentIndex = extension.options.currentIndex
          const nextIndex = (currentIndex + 1) % results.length
          extension.options.currentIndex = nextIndex

          // Scroll to the result
          const result = results[nextIndex]
          editor.commands.setTextSelection({ from: result.from, to: result.to })
          editor.view.dispatch(editor.state.tr)
          return true
        },
      goToPreviousResult:
        () =>
        ({ editor }: { editor: any }) => {
          const extension = editor.extensionManager.extensions.find((ext: any) => ext.name === 'search')
          if (!extension) return false

          const results = extension.storage.results as SearchResult[]
          if (results.length === 0) return false

          const currentIndex = extension.options.currentIndex
          const prevIndex = currentIndex === 0 ? results.length - 1 : currentIndex - 1
          extension.options.currentIndex = prevIndex

          // Scroll to the result
          const result = results[prevIndex]
          editor.commands.setTextSelection({ from: result.from, to: result.to })
          editor.view.dispatch(editor.state.tr)
          return true
        },
      replaceCurrentResult:
        (replacement: string) =>
        ({ editor }: { editor: any }) => {
          const extension = editor.extensionManager.extensions.find((ext: any) => ext.name === 'search')
          if (!extension) return false

          const results = extension.storage.results as SearchResult[]
          if (results.length === 0) return false

          const currentIndex = extension.options.currentIndex
          const result = results[currentIndex]

          // Replace the text
          editor.chain().setTextSelection({ from: result.from, to: result.to }).insertContent(replacement).run()

          // Update search after replacement
          setTimeout(() => {
            editor.view.dispatch(editor.state.tr)
          }, 0)

          return true
        },
      replaceAllResults:
        (replacement: string) =>
        ({ editor }: { editor: any }) => {
          const extension = editor.extensionManager.extensions.find((ext: any) => ext.name === 'search')
          if (!extension) return false

          const results = extension.storage.results as SearchResult[]
          if (results.length === 0) return false

          // Replace all results in reverse order to maintain positions
          const sortedResults = [...results].sort((a, b) => b.from - a.from)

          editor.chain().command(({ tr }: { tr: any }) => {
            sortedResults.forEach((result) => {
              tr.insertText(replacement, result.from, result.to)
            })
            return true
          }).run()

          // Clear search after replace all
          extension.options.searchTerm = ''
          extension.storage.results = []
          editor.view.dispatch(editor.state.tr)

          return true
        },
    } as any
  },

  addProseMirrorPlugins() {
    const extension = this

    return [
      new Plugin({
        key: searchPluginKey,
        state: {
          init() {
            return DecorationSet.empty
          },
          apply(tr) {
            const { searchTerm, caseSensitive, wholeWord, useRegex } = extension.options

            if (!searchTerm) {
              extension.storage.results = []
              return DecorationSet.empty
            }

            const decorations: Decoration[] = []
            const results: SearchResult[] = []
            const doc = tr.doc

            // Build search pattern
            let pattern: RegExp
            try {
              if (useRegex) {
                pattern = new RegExp(searchTerm, caseSensitive ? 'g' : 'gi')
              } else {
                const escapedTerm = searchTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
                const wordBoundary = wholeWord ? '\\b' : ''
                pattern = new RegExp(
                  `${wordBoundary}${escapedTerm}${wordBoundary}`,
                  caseSensitive ? 'g' : 'gi'
                )
              }
            } catch {
              // Invalid regex
              extension.storage.results = []
              return DecorationSet.empty
            }

            // Search through document
            doc.descendants((node, pos) => {
              if (node.isText && node.text) {
                const text = node.text
                let match: RegExpExecArray | null

                while ((match = pattern.exec(text)) !== null) {
                  const from = pos + match.index
                  const to = from + match[0].length

                  results.push({ from, to, text: match[0] })
                }
              }
            })

            // Create decorations
            results.forEach((result, index) => {
              const isActive = index === extension.options.currentIndex
              const decoration = Decoration.inline(result.from, result.to, {
                class: isActive ? 'search-result-active' : 'search-result',
              })
              decorations.push(decoration)
            })

            extension.storage.results = results
            return DecorationSet.create(doc, decorations)
          },
        },
        props: {
          decorations(state) {
            return searchPluginKey.getState(state)
          },
        },
      }),
    ]
  },
})
