import { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useDraggable, useDroppable } from '@dnd-kit/core'
import { Editor } from '@tiptap/react'
import { DragHandle } from './DragHandle'
import { AddBlockButton } from './AddBlockButton'
import { cn } from '@/lib/utils'

interface BlockControlsProps {
  editor: Editor
  activeIndex: number | null
  overIndex: number | null
  dragDirection?: 'up' | 'down' | null
}

interface BlockInfo {
  element: Element
  index: number
  rect: DOMRect
}

/**
 * Sistema de overlay para controles de bloques (+, grip)
 * Detecta hover y renderiza controles en posición absoluta
 * Integra con @dnd-kit para drag and drop
 */
export function BlockControls({ editor, activeIndex, overIndex, dragDirection }: BlockControlsProps) {
  const [hoveredBlock, setHoveredBlock] = useState<BlockInfo | null>(null)
  const [allBlocks, setAllBlocks] = useState<BlockInfo[]>([])
  const [controlsPosition, setControlsPosition] = useState({ top: 0, left: 0 })
  const [isHoveringControls, setIsHoveringControls] = useState(false)
  const hideTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  /**
   * Detectar todos los bloques del editor
   */
  useEffect(() => {
    const editorElement = document.querySelector('.ProseMirror')
    if (!editorElement) return

    const updateBlocks = () => {
      const blocks = Array.from(editorElement.children)
      const blockInfos: BlockInfo[] = blocks.map((element, index) => ({
        element,
        index,
        rect: element.getBoundingClientRect(),
      }))
      setAllBlocks(blockInfos)
    }

    updateBlocks()

    // Actualizar cuando cambia el contenido
    const observer = new MutationObserver(updateBlocks)
    observer.observe(editorElement, { childList: true, subtree: true })

    // Actualizar posiciones en scroll (para position: fixed)
    const handleScroll = () => {
      updateBlocks()
    }
    window.addEventListener('scroll', handleScroll, true)

    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', handleScroll, true)
    }
  }, [editor])

  /**
   * Detectar hover sobre bloques
   * CRÍTICO: Un solo event listener en el editor, no en cada bloque
   */
  useEffect(() => {
    const editorElement = document.querySelector('.ProseMirror')

    // ✅ Robust null check with warning
    if (!editorElement) {
      console.warn('[BlockControls] ProseMirror element not found')
      return // No cleanup needed if no element
    }

    // ✅ Type assertion for safety
    const element = editorElement as HTMLElement

    // Handler de mousemove (detecta hover)
    const handleMouseMove = (e: MouseEvent) => {
      const target = e.target as HTMLElement

      // Verificar si el mouse está sobre los controles
      const isOverControls = target.closest('.block-controls')
      if (isOverControls) {
        setIsHoveringControls(true)
        // Cancelar cualquier timeout de ocultar
        if (hideTimeoutRef.current) {
          clearTimeout(hideTimeoutRef.current)
          hideTimeoutRef.current = null
        }
        return
      }

      setIsHoveringControls(false)

      // Buscar el bloque más cercano
      const blockElement = target.closest('.ProseMirror > *')

      if (blockElement) {
        // Cancelar timeout si estamos sobre un bloque
        if (hideTimeoutRef.current) {
          clearTimeout(hideTimeoutRef.current)
          hideTimeoutRef.current = null
        }

        if (blockElement !== hoveredBlock?.element) {
          // Obtener índice del bloque
          const index = getBlockIndex(blockElement)

          if (index !== null) {
            setHoveredBlock({
              element: blockElement,
              index,
              rect: blockElement.getBoundingClientRect(),
            })
          }
        }
      } else if (!isOverControls) {
        // Solo ocultar si no estamos sobre los controles
        // Usar un pequeño delay para evitar parpadeo
        if (hideTimeoutRef.current) {
          clearTimeout(hideTimeoutRef.current)
        }
        hideTimeoutRef.current = setTimeout(() => {
          setHoveredBlock(null)
        }, 100)
      }
    }

    // Handler de mouseleave (limpiar hover)
    const handleMouseLeave = () => {
      if (!isHoveringControls) {
        if (hideTimeoutRef.current) {
          clearTimeout(hideTimeoutRef.current)
        }
        hideTimeoutRef.current = setTimeout(() => {
          setHoveredBlock(null)
        }, 100)
      }
    }

    // Registrar event listeners
    element.addEventListener('mousemove', handleMouseMove)
    element.addEventListener('mouseleave', handleMouseLeave)

    // ✅ CLEANUP CRÍTICO - Previene memory leaks
    return () => {
      element.removeEventListener('mousemove', handleMouseMove)
      element.removeEventListener('mouseleave', handleMouseLeave)
      if (hideTimeoutRef.current) {
        clearTimeout(hideTimeoutRef.current)
        hideTimeoutRef.current = null
      }
    }
  }, [hoveredBlock?.element, isHoveringControls])

  /**
   * Actualizar posición de los controles cuando cambia el bloque hover
   */
  useEffect(() => {
    if (!hoveredBlock) return

    const updatePosition = () => {
      const rect = hoveredBlock.element.getBoundingClientRect()
      setControlsPosition({
        top: rect.top, // position: fixed usa coordenadas del viewport
        left: rect.left - 52, // Margen para controles
      })
    }

    updatePosition()

    // Actualizar en scroll para mantener posición correcta
    const handleScroll = () => {
      updatePosition()
    }

    window.addEventListener('scroll', handleScroll, true)

    // ✅ CLEANUP - Previene memory leaks
    return () => {
      window.removeEventListener('scroll', handleScroll, true)
    }
  }, [hoveredBlock])

  /**
   * Configurar draggable para el bloque hover
   */
  const blockId = hoveredBlock ? `block-${hoveredBlock.index}` : null

  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: blockId || 'none',
    disabled: !blockId,
    data: {
      index: hoveredBlock?.index,
    },
  })

  /**
   * Aplicar clase de dragging al bloque
   */
  useEffect(() => {
    if (!hoveredBlock) return

    if (isDragging) {
      hoveredBlock.element.classList.add('dragging-block')
    } else {
      hoveredBlock.element.classList.remove('dragging-block')
    }

    // ✅ CLEANUP
    return () => {
      hoveredBlock.element.classList.remove('dragging-block')
    }
  }, [isDragging, hoveredBlock])

  return createPortal(
    <>
      {/* Renderizar droppables para TODOS los bloques */}
      {allBlocks.map((block) => (
        <DroppableBlock
          key={block.index}
          block={block}
          isOver={overIndex === block.index}
          isDragging={activeIndex === block.index}
          dragDirection={dragDirection}
        />
      ))}

      {/* Controles (+ y grip) solo para el bloque hover */}
      {hoveredBlock && !isDragging && (
        <div
          className={cn('block-controls visible')}
          style={{
            position: 'fixed',
            top: controlsPosition.top,
            left: controlsPosition.left,
            pointerEvents: 'auto',
            zIndex: 200, // Más alto que todo
          }}
          onMouseEnter={(e) => {
            e.stopPropagation()
            setIsHoveringControls(true)
            if (hideTimeoutRef.current) {
              clearTimeout(hideTimeoutRef.current)
              hideTimeoutRef.current = null
            }
          }}
          onMouseLeave={(e) => {
            e.stopPropagation()
            setIsHoveringControls(false)
            if (hideTimeoutRef.current) {
              clearTimeout(hideTimeoutRef.current)
            }
            hideTimeoutRef.current = setTimeout(() => {
              setHoveredBlock(null)
            }, 150)
          }}
        >
          <AddBlockButton blockIndex={hoveredBlock.index} editor={editor} />
          <DragHandle ref={setNodeRef} {...attributes} {...listeners} />
        </div>
      )}
    </>,
    document.body
  )
}

/**
 * Componente droppable para cada bloque
 */
function DroppableBlock({
  block,
  isOver,
  isDragging,
  dragDirection,
}: {
  block: BlockInfo
  isOver: boolean
  isDragging: boolean
  dragDirection?: 'up' | 'down' | null
}) {
  const { setNodeRef } = useDroppable({
    id: `block-${block.index}`,
    data: {
      index: block.index,
    },
  })

  // Si el bloque está siendo arrastrado, no renderizar droppable
  if (isDragging) {
    return null
  }

  return (
    <>
      {/* Área droppable invisible - NO bloquea eventos del mouse */}
      <div
        ref={setNodeRef}
        style={{
          position: 'fixed',
          top: block.rect.top,
          left: block.rect.left,
          width: block.rect.width,
          height: block.rect.height,
          pointerEvents: 'none', // CRÍTICO: No bloquear mouse events
          zIndex: 0,
        }}
      />

      {/* Indicador de drop (línea azul) */}
      {isOver && (
        <div
          className="drop-indicator"
          style={{
            position: 'fixed',
            top: dragDirection === 'down'
              ? block.rect.bottom - 2  // Arrastrando hacia abajo → línea DEBAJO
              : block.rect.top - 2,    // Arrastrando hacia arriba → línea ARRIBA
            left: block.rect.left,
            width: block.rect.width,
            pointerEvents: 'none',
            zIndex: 150,
          }}
        />
      )}
    </>
  )
}

/**
 * Obtiene el índice de un bloque en el documento
 */
function getBlockIndex(blockElement: Element): number | null {
  try {
    const editorElement = document.querySelector('.ProseMirror')
    if (!editorElement) return null

    const blocks = Array.from(editorElement.children)
    const index = blocks.indexOf(blockElement as HTMLElement)

    return index === -1 ? null : index
  } catch (error) {
    console.error('Error al obtener índice del bloque:', error)
    return null
  }
}
