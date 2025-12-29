/**
 * Table of Contents utilities
 * Module 11: HU-041
 */

import type { HeadingEntry, TocSettings } from '@/types/note'

/**
 * Generate a URL-safe anchor from heading text
 */
export function generateAnchor(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '') // Remove special characters
    .replace(/\s+/g, '-') // Replace spaces with hyphens
    .replace(/-+/g, '-') // Replace multiple hyphens with single
    .replace(/^-|-$/g, '') // Remove leading/trailing hyphens
}

/**
 * Extract headings from HTML content
 */
export function extractHeadings(content: string, maxLevel: 1 | 2 | 3 = 3): HeadingEntry[] {
  const parser = new DOMParser()
  const doc = parser.parseFromString(content, 'text/html')

  const headings: HeadingEntry[] = []
  const headingTags = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6']
  const maxLevelIndex = maxLevel // maxLevel 1 = h1, 2 = h1-h2, 3 = h1-h3

  // Track anchors to ensure uniqueness
  const usedAnchors = new Set<string>()

  headingTags.slice(0, maxLevelIndex).forEach(tag => {
    const elements = doc.querySelectorAll(tag)

    elements.forEach((element, index) => {
      const text = element.textContent?.trim() || ''
      if (!text) return

      let anchor = element.getAttribute('id') || generateAnchor(text)

      // Ensure anchor is unique
      let counter = 1
      let uniqueAnchor = anchor
      while (usedAnchors.has(uniqueAnchor)) {
        uniqueAnchor = `${anchor}-${counter}`
        counter++
      }
      usedAnchors.add(uniqueAnchor)

      const level = parseInt(tag.charAt(1)) as 1 | 2 | 3 | 4 | 5 | 6

      headings.push({
        id: `${tag}-${index}-${uniqueAnchor}`,
        level,
        text,
        anchor: uniqueAnchor
      })
    })
  })

  return headings
}

/**
 * Add anchor IDs to heading elements in HTML content
 */
export function addAnchorsToContent(content: string): string {
  const parser = new DOMParser()
  const doc = parser.parseFromString(content, 'text/html')

  const headingTags = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6']
  const usedAnchors = new Set<string>()

  headingTags.forEach(tag => {
    const elements = doc.querySelectorAll(tag)

    elements.forEach(element => {
      const text = element.textContent?.trim() || ''
      if (!text) return

      // Skip if already has an ID
      if (element.id) {
        usedAnchors.add(element.id)
        return
      }

      let anchor = generateAnchor(text)

      // Ensure uniqueness
      let counter = 1
      let uniqueAnchor = anchor
      while (usedAnchors.has(uniqueAnchor)) {
        uniqueAnchor = `${anchor}-${counter}`
        counter++
      }
      usedAnchors.add(uniqueAnchor)

      element.id = uniqueAnchor
    })
  })

  return doc.body.innerHTML
}

/**
 * Get default TOC settings
 */
export function getDefaultTocSettings(): TocSettings {
  return {
    enabled: false,
    maxLevel: 3,
    style: 'list',
    position: 'sidebar'
  }
}

/**
 * Smooth scroll to anchor
 */
export function scrollToAnchor(anchor: string, behavior: ScrollBehavior = 'smooth') {
  const element = document.getElementById(anchor)
  if (element) {
    element.scrollIntoView({ behavior, block: 'start' })
  }
}

/**
 * Generate TOC HTML for insertion into document
 */
export function generateTocHtml(headings: HeadingEntry[], style: TocSettings['style']): string {
  if (headings.length === 0) {
    return '<p class="toc-empty">No hay encabezados en este documento</p>'
  }

  const isNumbered = style === 'numbered'
  const isMinimal = style === 'minimal'

  let html = isNumbered ? '<ol class="toc-list toc-numbered">' : '<ul class="toc-list">'

  headings.forEach(heading => {
    const indent = (heading.level - 1) * 20
    const itemClass = isMinimal ? 'toc-item toc-minimal' : 'toc-item'

    html += `
      <li class="${itemClass}" style="margin-left: ${indent}px">
        <a href="#${heading.anchor}" class="toc-link" data-level="${heading.level}">
          ${heading.text}
        </a>
      </li>
    `
  })

  html += isNumbered ? '</ol>' : '</ul>'

  return html
}

/**
 * Check if content has any headings
 */
export function hasHeadings(content: string): boolean {
  const headings = extractHeadings(content, 3)
  return headings.length > 0
}

/**
 * Get heading counts by level
 */
export function getHeadingCounts(content: string): Record<number, number> {
  const parser = new DOMParser()
  const doc = parser.parseFromString(content, 'text/html')

  const counts: Record<number, number> = {}

  for (let i = 1; i <= 6; i++) {
    counts[i] = doc.querySelectorAll(`h${i}`).length
  }

  return counts
}
