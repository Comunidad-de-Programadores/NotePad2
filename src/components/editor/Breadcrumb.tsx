/**
 * Breadcrumb Navigation Component
 * Shows hierarchical navigation for the current page
 * Module 19: HU-089
 */

import { useMemo } from 'react'
import { ChevronRight, Home } from 'lucide-react'
import { useNotesStore } from '@/store/useNotesStore'
import type { Note } from '@/types/note'

interface BreadcrumbProps {
  currentPage: Note
  onNavigate?: (pageId: string) => void
}

interface BreadcrumbItem {
  id: string
  title: string
  icon?: string
}

export function Breadcrumb({ currentPage, onNavigate }: BreadcrumbProps) {
  const { notes, projects } = useNotesStore()

  const breadcrumbs = useMemo(() => {
    const items: BreadcrumbItem[] = []

    // Get project if this is a page
    const project = projects.find(p =>
      notes.some(n => n.id === currentPage.id && n.projectId === p.id)
    )

    if (project) {
      items.push({
        id: project.id,
        title: project.name,
        icon: project.icon,
      })
    }

    // Build parent chain
    const buildParentChain = (page: Note): BreadcrumbItem[] => {
      const chain: BreadcrumbItem[] = []

      if (page.parentId) {
        const parent = notes.find(n => n.id === page.parentId)
        if (parent) {
          chain.push(...buildParentChain(parent))
          chain.push({
            id: parent.id,
            title: parent.title,
            icon: parent.icon,
          })
        }
      }

      return chain
    }

    items.push(...buildParentChain(currentPage))

    // Add current page
    items.push({
      id: currentPage.id,
      title: currentPage.title,
      icon: currentPage.icon,
    })

    return items
  }, [currentPage, notes, projects])

  const handleClick = (item: BreadcrumbItem) => {
    if (item.id !== currentPage.id && onNavigate) {
      onNavigate(item.id)
    }
  }

  // Truncate if breadcrumb is too long (>5 levels)
  const displayBreadcrumbs = useMemo(() => {
    if (breadcrumbs.length <= 5) {
      return breadcrumbs
    }

    // Show first item, ellipsis, last 3 items
    return [
      breadcrumbs[0],
      { id: 'ellipsis', title: '...', icon: undefined },
      ...breadcrumbs.slice(-3),
    ]
  }, [breadcrumbs])

  if (breadcrumbs.length === 0) {
    return null
  }

  return (
    <nav className="flex items-center gap-2 px-4 py-2 bg-background-secondary border-b border-border text-sm overflow-x-auto">
      <Home className="w-4 h-4 text-text-secondary flex-shrink-0" />

      {displayBreadcrumbs.map((item, index) => (
        <div key={item.id} className="flex items-center gap-2 flex-shrink-0">
          {index > 0 && <ChevronRight className="w-4 h-4 text-text-secondary" />}

          {item.id === 'ellipsis' ? (
            <span className="text-text-secondary">...</span>
          ) : (
            <button
              onClick={() => handleClick(item)}
              disabled={item.id === currentPage.id}
              className={`flex items-center gap-1.5 px-2 py-1 rounded transition-colors ${
                item.id === currentPage.id
                  ? 'text-text-primary font-medium bg-background-hover cursor-default'
                  : 'text-text-secondary hover:text-accent hover:bg-background-hover'
              }`}
            >
              {item.icon && <span>{item.icon}</span>}
              <span className="truncate max-w-[150px]">{item.title}</span>
            </button>
          )}
        </div>
      ))}
    </nav>
  )
}
