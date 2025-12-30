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

// Store search state globally
let globalSearchState: SearchOptions = {
  searchTerm: '',
  caseSensitive: false,
  wholeWord: false,
  useRegex: false,
  currentIndex: 0,
}

// Store search results globally (evita problemas de referencia con extension.storage)
let globalSearchResults: SearchResult[] = []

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
          globalSearchState.searchTerm = searchTerm
          const tr = editor.state.tr
          tr.setMeta('searchUpdate', globalSearchState)
          editor.view.dispatch(tr)
          return true
        },
      setSearchOptions:
        (options: Partial<SearchOptions>) =>
        ({ editor }: { editor: any }) => {
          Object.assign(globalSearchState, options)
          console.log('[SearchExtension] setSearchOptions called with:', options)
          console.log('[SearchExtension] globalSearchState now:', globalSearchState)
          const tr = editor.state.tr
          tr.setMeta('searchUpdate', { ...globalSearchState })
          editor.view.dispatch(tr)
          return true
        },
      getSearchResults:
        () =>
        () => {
          console.log('[SearchExtension] getSearchResults called, returning:', globalSearchResults.length, 'results')
          return globalSearchResults
        },
      goToNextResult:
        () =>
        ({ editor }: { editor: any }) => {
          if (globalSearchResults.length === 0) return false

          const nextIndex = (globalSearchState.currentIndex + 1) % globalSearchResults.length
          globalSearchState.currentIndex = nextIndex

          const result = globalSearchResults[nextIndex]
          const tr = editor.state.tr
          tr.setSelection(editor.state.selection.constructor.create(editor.state.doc, result.from, result.to))
          tr.setMeta('searchUpdate', { ...globalSearchState })
          editor.view.dispatch(tr)

          editor.commands.focus()
          return true
        },
      goToPreviousResult:
        () =>
        ({ editor }: { editor: any }) => {
          if (globalSearchResults.length === 0) return false

          const prevIndex = globalSearchState.currentIndex === 0 ? globalSearchResults.length - 1 : globalSearchState.currentIndex - 1
          globalSearchState.currentIndex = prevIndex

          const result = globalSearchResults[prevIndex]
          const tr = editor.state.tr
          tr.setSelection(editor.state.selection.constructor.create(editor.state.doc, result.from, result.to))
          tr.setMeta('searchUpdate', { ...globalSearchState })
          editor.view.dispatch(tr)

          editor.commands.focus()
          return true
        },
      replaceCurrentResult:
        (replacement: string) =>
        ({ editor }: { editor: any }) => {
          if (globalSearchResults.length === 0) return false

          const result = globalSearchResults[globalSearchState.currentIndex]

          const tr = editor.state.tr
          tr.insertText(replacement, result.from, result.to)
          tr.setMeta('searchUpdate', { ...globalSearchState })
          editor.view.dispatch(tr)

          return true
        },
      replaceAllResults:
        (replacement: string) =>
        ({ editor }: { editor: any }) => {
          if (globalSearchResults.length === 0) return false

          const sortedResults = [...globalSearchResults].sort((a, b) => b.from - a.from)

          const tr = editor.state.tr
          sortedResults.forEach((result) => {
            tr.insertText(replacement, result.from, result.to)
          })

          globalSearchState.searchTerm = ''
          globalSearchResults = []
          tr.setMeta('searchUpdate', { ...globalSearchState })
          editor.view.dispatch(tr)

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
          apply(tr, oldState) {
            // Check if there's a search update
            const searchUpdate = tr.getMeta('searchUpdate') as SearchOptions | undefined

            console.log('[SearchExtension] apply() called:', {
              hasSearchUpdate: !!searchUpdate,
              docChanged: tr.docChanged,
              searchUpdate,
              globalSearchState
            })

            // Only recompute if there's a search update or document changed
            if (!searchUpdate && !tr.docChanged) {
              console.log('[SearchExtension] Skipping - no update')
              return oldState
            }

            // Use the search state from metadata or global state
            const searchState = searchUpdate || globalSearchState

            console.log('[SearchExtension] Using search state:', searchState)

            const { searchTerm, caseSensitive, wholeWord, useRegex, currentIndex } = searchState

            if (!searchTerm || searchTerm.trim() === '') {
              console.log('[SearchExtension] Empty search term')
              extension.storage.results = []
              globalSearchResults = []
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
            } catch (e) {
              console.warn('[SearchExtension] Invalid pattern:', searchTerm, e)
              extension.storage.results = []
              return DecorationSet.empty
            }

            console.log('[SearchExtension] Searching with pattern:', pattern)

            // Search through document
            doc.descendants((node, pos) => {
              if (node.isText && node.text) {
                const text = node.text
                pattern.lastIndex = 0
                let match: RegExpExecArray | null

                while ((match = pattern.exec(text)) !== null) {
                  const from = pos + match.index
                  const to = from + match[0].length

                  console.log('[SearchExtension] Match found:', match[0], 'at', from, '-', to)

                  results.push({ from, to, text: match[0] })

                  if (match[0].length === 0) {
                    pattern.lastIndex++
                  }
                }
              }
            })

            console.log('[SearchExtension] Total results:', results.length)

            // Create decorations
            results.forEach((result, index) => {
              const isActive = index === currentIndex
              const decoration = Decoration.inline(result.from, result.to, {
                class: isActive ? 'search-result-active' : 'search-result',
              })
              decorations.push(decoration)
            })

            extension.storage.results = results
            globalSearchResults = results

            console.log('[SearchExtension] Created', decorations.length, 'decorations')
            console.log('[SearchExtension] Stored in globalSearchResults:', globalSearchResults.length, 'results')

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
