import { useState, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Plus } from 'lucide-react'
import { Editor } from '@tiptap/react'
import { cn } from '@/lib/utils'
import { SlashCommandMenu } from './SlashCommandMenu'
import { blockTypes } from '@/lib/blockTypes'
import { useAppStore } from '@/store/useAppStore'

interface AddBlockButtonProps {
  blockIndex: number
  editor: Editor
  className?: string
}

/**
 * Botón "+" para insertar bloques
 * Muestra el SlashCommandMenu al hacer click
 */
export function AddBlockButton({ blockIndex, editor, className }: AddBlockButtonProps) {
  const [showMenu, setShowMenu] = useState(false)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const { recentBlocks, addRecentBlock } = useAppStore()

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setShowMenu(true)
  }

  const handleSelect = (blockId: string) => {
    const block = blockTypes.find((b) => b.id === blockId)
    if (!block) return

    try {
      // blockIndex es el índice del bloque (0-based)
      // Convertir índice a posición ProseMirror
      let currentIndex = 0
      let targetPos = -1

      editor.state.doc.descendants((node, pos) => {
        if (node.isBlock && pos > 0) {
          const $pos = editor.state.doc.resolve(pos)
          if ($pos.depth === 1) {
            if (currentIndex === blockIndex) {
              targetPos = pos
            }
            currentIndex++
          }
        }
      })

      if (targetPos === -1) {
        console.warn('No se encontró posición para el índice:', blockIndex)
        return
      }

      // Obtener posición después del bloque actual
      const $pos = editor.state.doc.resolve(targetPos)
      const afterPos = targetPos + $pos.node().nodeSize

      // Insertar un párrafo vacío primero
      editor
        .chain()
        .focus()
        .insertContentAt(afterPos, { type: 'paragraph' })
        .run()

      // Ejecutar acción del bloque
      setTimeout(() => {
        // Posicionar cursor en el nuevo párrafo
        editor.commands.setTextSelection(afterPos)
        block.action(editor)
        addRecentBlock(blockId)
      }, 10)
    } catch (error) {
      console.error('Error al insertar bloque:', error)
    }

    setShowMenu(false)
  }

  const handleClose = () => {
    setShowMenu(false)
  }

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={handleClick}
        className={cn(
          'add-block-button',
          'w-5 h-7',
          'flex items-center justify-center',
          'rounded-md',
          'text-text-secondary/50 hover:text-accent',
          'hover:bg-accent/10',
          'transition-all duration-150',
          'group',
          className
        )}
        aria-label="Añadir bloque"
        title="Añadir bloque (clic)"
      >
        <Plus className="w-3.5 h-3.5 transition-transform duration-200 group-hover:rotate-90" />
      </button>

      {/* Portal para el menú */}
      {showMenu &&
        buttonRef.current &&
        createPortal(
          <div
            className="fixed inset-0 z-50"
            onClick={handleClose}
            onContextMenu={(e) => e.preventDefault()}
          >
            <div
              style={{
                position: 'fixed',
                top: buttonRef.current.getBoundingClientRect().bottom + 4,
                left: buttonRef.current.getBoundingClientRect().left,
                zIndex: 9999,
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <SlashCommandMenu
                items={blockTypes}
                query=""
                recentBlocks={recentBlocks}
                onSelect={handleSelect}
                onClose={handleClose}
              />
            </div>
          </div>,
          document.body
        )}
    </>
  )
}
