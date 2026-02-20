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

  const menuClasses = "w-[340px] max-h-[420px] bg-background border border-border rounded-xl shadow-2xl overflow-hidden flex flex-col"
  const searchSection = (
    <div className="p-2.5 border-b border-border bg-surface/60">
      <div className="flex items-center gap-2 px-3 py-2 bg-background rounded-lg border border-border/60 focus-within:border-accent/60 transition-colors">
        <span className="text-text-secondary text-sm">🔍</span>
        <input
          ref={searchInputRef}
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Buscar tipo de bloque..."
          className="flex-1 bg-transparent outline-none text-sm text-text-primary placeholder:text-text-secondary/50"
        />
      </div>
    </div>
  )

  if (flattenedBlocks.length === 0) {
    return (
      <div ref={ref} className={cn(menuClasses, 'animate-in slide-in-from-bottom-2 duration-150')}>
        {searchSection}
        <div className="p-8 text-center text-sm text-text-secondary">
          <span className="block text-2xl mb-2">🔎</span>
          No se encontraron bloques
        </div>
      </div>
    )
  }

  // Category accent colors for visual variety
  const categoryColors: Record<string, string> = {
    recent: 'text-amber-500',
    basicos: 'text-blue-500',
    multimedia: 'text-orange-500',
    especial: 'text-purple-500',
    avanzados: 'text-green-500',
  }

  return (
    <div
      ref={ref}
      className={cn(menuClasses, 'animate-in slide-in-from-bottom-2 duration-150')}
    >
      {searchSection}

      {/* Block Categories */}
      <div className="overflow-y-auto flex-1">
        {organizedBlocks.map((category, categoryIndex) => {
          const categoryStartIndex = organizedBlocks
            .slice(0, categoryIndex)
            .reduce((sum, cat) => sum + cat.blocks.length, 0)
          const accentColor = categoryColors[category.id] || 'text-text-secondary'

          return (
            <div key={category.id} className="pb-1">
              {/* Category Header — translucent background */}
              <div className={cn(
                'sticky top-0 px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest flex items-center gap-1.5',
                'bg-surface/80 backdrop-blur-sm border-b border-border/40',
                accentColor
              )}>
                <span className="text-xs">{category.icon}</span>
                <span>{category.label}</span>
                {category.id === 'recent' && (
                  <span className="ml-auto px-1.5 py-0.5 rounded text-[9px] bg-amber-500/15 text-amber-600 dark:text-amber-400 font-semibold tracking-normal">
                    RECIENTE
                  </span>
                )}
              </div>

              {/* Category Items */}
              <div className="py-1">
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
                      onMouseEnter={() => setSelectedIndex(globalIndex)}
                      className={cn(
                        'mx-2 px-3 py-2 rounded-lg cursor-pointer flex items-start gap-3 transition-all',
                        isSelected
                          ? 'bg-accent text-text-on-accent shadow-sm'
                          : 'hover:bg-accent/8 text-text-primary'
                      )}
                    >
                      <span className={cn(
                        'text-base mt-0.5 flex-shrink-0 w-7 h-7 rounded-lg flex items-center justify-center',
                        isSelected ? 'bg-white/20' : 'bg-border/50'
                      )}>
                        {block.icon}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className={cn(
                          'text-sm font-medium leading-tight',
                          isSelected ? 'text-text-on-accent' : 'text-text-primary'
                        )}>
                          {block.label}
                        </div>
                        <div className={cn(
                          'text-xs mt-0.5 leading-tight',
                          isSelected ? 'text-text-on-accent/70' : 'text-text-secondary'
                        )}>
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
      <div className="px-3 py-2 border-t border-border/60 bg-surface/60 flex items-center justify-between text-[11px] text-text-secondary">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1"><kbd className="px-1 py-0.5 rounded border border-border bg-background font-mono text-[10px]">↑↓</kbd> Navegar</span>
          <span className="flex items-center gap-1"><kbd className="px-1 py-0.5 rounded border border-border bg-background font-mono text-[10px]">↵</kbd> Insertar</span>
        </div>
        <span className="flex items-center gap-1"><kbd className="px-1 py-0.5 rounded border border-border bg-background font-mono text-[10px]">Esc</kbd> Cerrar</span>
      </div>
    </div>
  )
})

SlashCommandMenu.displayName = 'SlashCommandMenu'
