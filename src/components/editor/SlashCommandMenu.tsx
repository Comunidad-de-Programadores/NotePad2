import React, { useState, useEffect, useCallback, useRef } from 'react'
import { type BlockType, blockCategories } from '../../lib/blockTypes'
import { cn } from '../../lib/utils'

interface SlashCommandMenuProps {
  items: BlockType[]
  query: string
  recentBlocks: string[]
  onSelect: (blockId: string) => void
  onClose: () => void
}

export const SlashCommandMenu = React.forwardRef<
  HTMLDivElement,
  SlashCommandMenuProps
>(({ items, recentBlocks, onSelect, onClose }, ref) => {
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [searchQuery, setSearchQuery] = useState('')
  const searchInputRef = useRef<HTMLInputElement>(null)
  const itemRefs = useRef<(HTMLDivElement | null)[]>([])

  // Organize blocks by category
  const organizedBlocks = React.useMemo(() => {
    // Filter items by search query first
    const filteredItems = searchQuery.trim()
      ? items.filter((block) =>
          block.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
          block.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
          block.keywords.some((keyword) => keyword.toLowerCase().includes(searchQuery.toLowerCase()))
        )
      : items

    const categories = blockCategories.map((category) => ({
      ...category,
      blocks: filteredItems.filter((block) => block.category === category.id),
    })).filter((category) => category.blocks.length > 0)

    // If we have recent blocks, add them as the first category (only when no search)
    if (recentBlocks.length > 0 && !searchQuery.trim()) {
      const recentBlockItems = recentBlocks
        .map((id) => filteredItems.find((block) => block.id === id))
        .filter((block): block is BlockType => block !== undefined)
        .slice(0, 5) // Show max 5 recent blocks

      if (recentBlockItems.length > 0) {
        categories.unshift({
          id: 'recent',
          label: 'RECIENTES',
          icon: '🕐',
          blocks: recentBlockItems,
        } as any)
      }
    }

    return categories
  }, [items, recentBlocks, searchQuery])

  // Flatten blocks for keyboard navigation
  const flattenedBlocks = React.useMemo(() => {
    return organizedBlocks.flatMap((category) => category.blocks)
  }, [organizedBlocks])

  // Reset selected index when items change
  useEffect(() => {
    setSelectedIndex(0)
  }, [items])

  // Focus search input on mount
  useEffect(() => {
    searchInputRef.current?.focus()
  }, [])

  // Scroll selected item into view
  useEffect(() => {
    const selectedElement = itemRefs.current[selectedIndex]
    if (selectedElement) {
      selectedElement.scrollIntoView({
        block: 'nearest',
        behavior: 'smooth',
      })
    }
  }, [selectedIndex])

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setSelectedIndex((prev) =>
          prev < flattenedBlocks.length - 1 ? prev + 1 : prev
        )
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setSelectedIndex((prev) => (prev > 0 ? prev - 1 : prev))
      } else if (e.key === 'Enter') {
        e.preventDefault()
        const selectedBlock = flattenedBlocks[selectedIndex]
        if (selectedBlock) {
          onSelect(selectedBlock.id)
        }
      } else if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      }
    },
    [flattenedBlocks, selectedIndex, onSelect, onClose]
  )

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [handleKeyDown])

  if (flattenedBlocks.length === 0) {
    return (
      <div
        ref={ref}
        className="w-[360px] max-h-[400px] bg-white dark:bg-zinc-900 rounded-lg shadow-lg border border-zinc-200 dark:border-zinc-800 overflow-hidden"
      >
        <div className="p-3 border-b border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center gap-2 px-3 py-2 bg-zinc-50 dark:bg-zinc-800 rounded-md">
            <span className="text-zinc-400">🔍</span>
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar tipo de bloque..."
              className="flex-1 bg-transparent outline-none text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400"
            />
          </div>
        </div>
        <div className="p-8 text-center text-sm text-zinc-500">
          No se encontraron bloques
        </div>
      </div>
    )
  }

  return (
    <div
      ref={ref}
      className="w-[360px] max-h-[400px] bg-white dark:bg-zinc-900 rounded-lg shadow-lg border border-zinc-200 dark:border-zinc-800 overflow-hidden flex flex-col"
    >
      {/* Search Input */}
      <div className="p-3 border-b border-zinc-200 dark:border-zinc-800">
        <div className="flex items-center gap-2 px-3 py-2 bg-zinc-50 dark:bg-zinc-800 rounded-md">
          <span className="text-zinc-400">🔍</span>
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar tipo de bloque..."
            className="flex-1 bg-transparent outline-none text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400"
          />
        </div>
      </div>

      {/* Block Categories */}
      <div className="overflow-y-auto flex-1">
        {organizedBlocks.map((category, categoryIndex) => {
          const categoryStartIndex = organizedBlocks
            .slice(0, categoryIndex)
            .reduce((sum, cat) => sum + cat.blocks.length, 0)

          return (
            <div key={category.id} className="py-2">
              {/* Category Header */}
              <div className="px-3 py-1 text-xs font-semibold text-zinc-500 dark:text-zinc-400 flex items-center gap-2">
                <span>{category.icon}</span>
                <span>{category.label}</span>
              </div>

              {/* Category Items */}
              <div>
                {category.blocks.map((block, blockIndex) => {
                  const globalIndex = categoryStartIndex + blockIndex
                  const isSelected = globalIndex === selectedIndex

                  return (
                    <div
                      key={block.id}
                      ref={(el) => {
                        itemRefs.current[globalIndex] = el
                      }}
                      onClick={() => onSelect(block.id)}
                      onMouseEnter={() => {
                        setSelectedIndex(globalIndex)
                      }}
                      className={cn(
                        'mx-2 px-3 py-2 rounded-md cursor-pointer flex items-start gap-3 transition-colors',
                        isSelected
                          ? 'bg-blue-500 text-white'
                          : 'hover:bg-zinc-100 dark:hover:bg-zinc-800'
                      )}
                    >
                      <span className="text-lg mt-0.5">{block.icon}</span>
                      <div className="flex-1 min-w-0">
                        <div
                          className={cn(
                            'text-sm font-medium',
                            isSelected
                              ? 'text-white'
                              : 'text-zinc-900 dark:text-zinc-100'
                          )}
                        >
                          {block.label}
                        </div>
                        <div
                          className={cn(
                            'text-xs mt-0.5',
                            isSelected
                              ? 'text-blue-100'
                              : 'text-zinc-500 dark:text-zinc-400'
                          )}
                        >
                          {block.description}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>

      {/* Footer hint */}
      <div className="px-3 py-2 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between text-xs text-zinc-500">
        <div className="flex items-center gap-3">
          <span>↑↓ Navegar</span>
          <span>↵ Seleccionar</span>
        </div>
        <span>Esc Cerrar</span>
      </div>
    </div>
  )
})

SlashCommandMenu.displayName = 'SlashCommandMenu'
