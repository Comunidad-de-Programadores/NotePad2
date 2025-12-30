import { useState, useCallback } from 'react'
import { Editor } from '@tiptap/react'
import { moveNode } from '@/lib/prosemirror-utils'

/**
 * Hook para manejar la lógica de drag and drop de bloques
 * Integra @dnd-kit con ProseMirror de forma segura
 */
export function useBlockDragDrop(editor: Editor | null) {
  const [activeId, setActiveId] = useState<string | null>(null)
  const [overId, setOverId] = useState<string | null>(null)
  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  const [overIndex, setOverIndex] = useState<number | null>(null)
  const [activeElement, setActiveElement] = useState<HTMLElement | null>(null)
  const [dragDirection, setDragDirection] = useState<'up' | 'down' | null>(null)

  /**
   * Handler cuando empieza el drag
   */
  const handleDragStart = useCallback((event: any) => {
    const id = event.active.id as string
    const index = event.active.data.current?.index as number | undefined

    setActiveId(id)
    if (index !== undefined) {
      setActiveIndex(index)

      // Capturar elemento DOM del bloque
      const editorElement = document.querySelector('.ProseMirror')
      if (editorElement) {
        const blockElement = editorElement.children[index] as HTMLElement
        setActiveElement(blockElement)
      }
    }
  }, [])

  /**
   * Handler cuando el drag pasa sobre un elemento
   */
  const handleDragOver = useCallback((event: any) => {
    const overId = event.over?.id as string | null
    const overIndex = event.over?.data.current?.index as number | undefined

    setOverId(overId)
    if (overIndex !== undefined) {
      setOverIndex(overIndex)

      // Calcular dirección del drag
      if (activeIndex !== null) {
        if (overIndex > activeIndex) {
          setDragDirection('down')
        } else if (overIndex < activeIndex) {
          setDragDirection('up')
        } else {
          setDragDirection(null)
        }
      }
    }
  }, [activeIndex])

  /**
   * Handler cuando termina el drag (drop)
   */
  const handleDragEnd = useCallback(
    (event: any) => {
      const { active, over } = event

      // Reset state
      setActiveId(null)
      setOverId(null)
      setActiveIndex(null)
      setOverIndex(null)
      setActiveElement(null)
      setDragDirection(null)

      // Verificar que hay destino y editor
      if (!over || !editor || active.id === over.id) {
        return
      }

      try {
        // Extraer índices de los datos
        const fromIndex = active.data.current?.index as number | undefined
        const toIndex = over.data.current?.index as number | undefined

        if (fromIndex === undefined || toIndex === undefined) {
          console.warn('Índices no definidos para drag and drop')
          return
        }

        // No hacer nada si las posiciones son iguales
        if (fromIndex === toIndex) {
          return
        }

        console.log('Moviendo bloque de índice', fromIndex, 'a índice', toIndex)

        // Mover el nodo
        moveNode(editor, fromIndex, toIndex)
      } catch (error) {
        console.error('Error durante drag and drop:', error)
      }
    },
    [editor]
  )

  /**
   * Handler cuando se cancela el drag
   */
  const handleDragCancel = useCallback(() => {
    setActiveId(null)
    setOverId(null)
    setActiveIndex(null)
    setOverIndex(null)
    setActiveElement(null)
    setDragDirection(null)
  }, [])

  return {
    activeId,
    overId,
    activeIndex,
    overIndex,
    activeElement,
    dragDirection,
    handleDragStart,
    handleDragOver,
    handleDragEnd,
    handleDragCancel,
  }
}
