/**
 * HU-036: Dynamic Appearance Styles Hook
 * Applies appearance settings to the document as CSS custom properties
 */

import { useEffect } from 'react'
import { useAppStore } from '@/store/useAppStore'
import { EDITOR_FONTS, PAGE_WIDTHS, LINE_HEIGHTS, ACCENT_COLORS } from '@/types/settings'

export function useAppearanceStyles() {
  const { appearance } = useAppStore()

  useEffect(() => {
    const root = document.documentElement

    // Apply font size
    root.style.setProperty('--editor-font-size', `${appearance.fontSize}px`)

    // Apply font family
    root.style.setProperty('--editor-font-family', EDITOR_FONTS[appearance.editorFont])

    // Apply page width
    const widthValue = PAGE_WIDTHS[appearance.pageWidth]
    root.style.setProperty(
      '--editor-max-width',
      widthValue === 0 ? '100%' : `${widthValue}px`
    )

    // Apply line height
    root.style.setProperty('--editor-line-height', `${LINE_HEIGHTS[appearance.lineHeight]}`)

    // Apply accent color
    const accentHex = ACCENT_COLORS[appearance.accentColor]
    root.style.setProperty('--color-accent', accentHex)

    // Calculate hover color (10% darker for light mode, 10% lighter for dark mode)
    const r = parseInt(accentHex.slice(1, 3), 16)
    const g = parseInt(accentHex.slice(3, 5), 16)
    const b = parseInt(accentHex.slice(5, 7), 16)
    const isDarkMode = document.documentElement.classList.contains('dark')

    const factor = isDarkMode ? 1.1 : 0.9
    const hoverR = Math.min(255, Math.floor(r * factor))
    const hoverG = Math.min(255, Math.floor(g * factor))
    const hoverB = Math.min(255, Math.floor(b * factor))
    const hoverHex = `#${hoverR.toString(16).padStart(2, '0')}${hoverG.toString(16).padStart(2, '0')}${hoverB.toString(16).padStart(2, '0')}`

    root.style.setProperty('--color-accent-hover', hoverHex)

    // Apply line numbers to editor
    const editor = document.querySelector('.ProseMirror')
    if (editor) {
      editor.classList.toggle('show-line-numbers', appearance.showLineNumbers)
    }
  }, [appearance])
}
