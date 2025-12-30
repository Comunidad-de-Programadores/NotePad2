import React, { useState, useEffect, useCallback, useRef } from 'react'
import type { Variable } from '@/types/variable'
import { cn } from '@/lib/utils'
import { DEFAULT_CATEGORIES } from '@/types/variable'

interface VariableSuggestionMenuProps {
  variables: Variable[]
  query: string
  onSelect: (variable: Variable) => void
  onClose: () => void
}

/**
 * Variable Suggestion Menu Component (HU-029)
 * Shows autocomplete menu for variables when typing @
 */
export const VariableSuggestionMenu = React.forwardRef<
  HTMLDivElement,
  VariableSuggestionMenuProps
>(({ variables, query, onSelect, onClose }, ref) => {
  const [selectedIndex, setSelectedIndex] = useState(0)
  const itemRefs = useRef<(HTMLDivElement | null)[]>([])

  // Organize variables by category
  const organizedVariables = React.useMemo(() => {
    const categoriesWithVariables = DEFAULT_CATEGORIES.map((category) => ({
      ...category,
      variables: variables.filter((v) => v.category === category.id),
    })).filter((category) => category.variables.length > 0)

    // Add uncategorized variables
    const uncategorizedVars = variables.filter((v) => !v.category || v.category === '')
    if (uncategorizedVars.length > 0) {
      categoriesWithVariables.push({
        id: 'other',
        name: 'OTRAS',
        icon: '📋',
        variables: uncategorizedVars,
      })
    }

    return categoriesWithVariables
  }, [variables])

  // Flatten variables for keyboard navigation
  const flattenedVariables = React.useMemo(() => {
    return organizedVariables.flatMap((category) => category.variables)
  }, [organizedVariables])

  // Reset selected index when variables change
  useEffect(() => {
    setSelectedIndex(0)
  }, [variables])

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

  // Use ref to maintain stable reference for event handler
  const handleKeyDownRef = useRef<(e: KeyboardEvent) => void>()

  // Update the ref with current values
  useEffect(() => {
    handleKeyDownRef.current = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setSelectedIndex((prev) =>
          prev < flattenedVariables.length - 1 ? prev + 1 : prev
        )
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setSelectedIndex((prev) => (prev > 0 ? prev - 1 : prev))
      } else if (e.key === 'Enter') {
        e.preventDefault()
        const selectedVariable = flattenedVariables[selectedIndex]
        if (selectedVariable) {
          onSelect(selectedVariable)
        }
      } else if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      }
    }
  })

  // Add event listener only once with stable handler
  useEffect(() => {
    const stableHandler = (e: KeyboardEvent) => {
      handleKeyDownRef.current?.(e)
    }

    document.addEventListener('keydown', stableHandler)
    return () => {
      document.removeEventListener('keydown', stableHandler)
    }
  }, []) // ✅ Only runs once on mount/unmount

  // Format variable value for display
  const formatValue = (variable: Variable): string => {
    if (typeof variable.value === 'number') {
      if (variable.type === 'number') {
        return variable.value.toLocaleString()
      }
      return variable.value.toString()
    }
    return variable.value.toString()
  }

  if (flattenedVariables.length === 0) {
    return (
      <div
        ref={ref}
        className="w-[320px] max-h-[300px] bg-white dark:bg-zinc-900 rounded-lg shadow-lg border border-zinc-200 dark:border-zinc-800 overflow-hidden"
      >
        <div className="p-6 text-center text-sm text-zinc-500">
          <div className="text-2xl mb-2">📌</div>
          <div>No se encontraron variables</div>
          <div className="text-xs mt-1">
            {query ? 'Prueba con otro nombre' : 'Crea una variable primero'}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div
      ref={ref}
      className="w-[320px] max-h-[400px] bg-white dark:bg-zinc-900 rounded-lg shadow-lg border border-zinc-200 dark:border-zinc-800 overflow-hidden flex flex-col"
    >
      {/* Header */}
      <div className="px-3 py-2 border-b border-zinc-200 dark:border-zinc-800">
        <div className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 flex items-center gap-2">
          <span>📌</span>
          <span>VARIABLES</span>
          {query && (
            <span className="text-zinc-400">
              · buscando "{query}"
            </span>
          )}
        </div>
      </div>

      {/* Variable Categories */}
      <div className="overflow-y-auto flex-1">
        {organizedVariables.map((category, categoryIndex) => {
          const categoryStartIndex = organizedVariables
            .slice(0, categoryIndex)
            .reduce((sum, cat) => sum + cat.variables.length, 0)

          return (
            <div key={category.id} className="py-2">
              {/* Category Header */}
              <div className="px-3 py-1 text-xs font-semibold text-zinc-500 dark:text-zinc-400 flex items-center gap-2">
                <span>{category.icon}</span>
                <span>{category.name}</span>
              </div>

              {/* Category Items */}
              <div>
                {category.variables.map((variable, variableIndex) => {
                  const globalIndex = categoryStartIndex + variableIndex
                  const isSelected = globalIndex === selectedIndex
                  const displayValue = formatValue(variable)

                  return (
                    <div
                      key={variable.id}
                      ref={(el) => {
                        itemRefs.current[globalIndex] = el
                      }}
                      onClick={() => onSelect(variable)}
                      onMouseEnter={() => {
                        setSelectedIndex(globalIndex)
                      }}
                      className={cn(
                        'mx-2 px-3 py-2 rounded-md cursor-pointer flex items-start gap-3 transition-colors',
                        isSelected
                          ? 'bg-blue-600 dark:bg-blue-500 text-white'
                          : 'hover:bg-zinc-100 dark:hover:bg-zinc-800'
                      )}
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <div
                            className={cn(
                              'text-sm font-medium font-mono',
                              isSelected
                                ? 'text-white'
                                : 'text-zinc-900 dark:text-zinc-100'
                            )}
                          >
                            @{variable.name}
                          </div>
                          <div
                            className={cn(
                              'text-xs px-1.5 py-0.5 rounded',
                              isSelected
                                ? 'bg-white/20 text-white'
                                : 'bg-zinc-200 dark:bg-zinc-700 text-zinc-600 dark:text-zinc-400'
                            )}
                          >
                            {variable.type}
                          </div>
                          {/* HU-101: Scope indicator */}
                          {variable.scope === 'global' && (
                            <div
                              className={cn(
                                'text-xs px-1.5 py-0.5 rounded',
                                isSelected
                                  ? 'bg-white/20 text-white'
                                  : 'bg-blue-500/10 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400'
                              )}
                              title="Variable global (disponible en todo el proyecto)"
                            >
                              🌐 Global
                            </div>
                          )}
                        </div>
                        <div
                          className={cn(
                            'text-xs mt-1 truncate',
                            isSelected
                              ? 'text-white/80'
                              : 'text-zinc-500 dark:text-zinc-400'
                          )}
                        >
                          {displayValue}
                        </div>
                        {variable.description && (
                          <div
                            className={cn(
                              'text-xs mt-0.5 truncate',
                              isSelected
                                ? 'text-white/60'
                                : 'text-zinc-400 dark:text-zinc-500'
                            )}
                          >
                            {variable.description}
                          </div>
                        )}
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
          <span>↵ Insertar</span>
        </div>
        <span>Esc Cerrar</span>
      </div>
    </div>
  )
})

VariableSuggestionMenu.displayName = 'VariableSuggestionMenu'
