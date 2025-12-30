import { Editor } from '@tiptap/react'
import { Node as ProseMirrorNode } from '@tiptap/pm/model'

/**
 * Mueve un nodo de una posición a otra en el documento ProseMirror
 * @param editor - Instancia del editor TipTap
 * @param fromIndex - Índice del bloque a mover (0-based)
 * @param toIndex - Índice de destino (0-based)
 */
export function moveNode(editor: Editor, fromIndex: number, toIndex: number) {
  const { state } = editor
  const { tr, doc } = state

  try {
    // Obtener todos los bloques de nivel superior
    const topLevelBlocks: { pos: number; node: ProseMirrorNode }[] = []

    // Iterar solo sobre los hijos directos del documento
    doc.forEach((node, offset, index) => {
      topLevelBlocks.push({ pos: offset + 1, node })
    })

    console.log('Total de bloques encontrados:', topLevelBlocks.length)
    console.log('Intentando mover índice', fromIndex, 'a índice', toIndex)

    // Validar índices
    if (fromIndex < 0 || fromIndex >= topLevelBlocks.length) {
      console.warn('Índice de origen fuera de rango:', fromIndex)
      return
    }

    if (toIndex < 0 || toIndex >= topLevelBlocks.length) {
      console.warn('Índice de destino fuera de rango:', toIndex)
      return
    }

    // Obtener posiciones
    const fromBlock = topLevelBlocks[fromIndex]
    const toBlock = topLevelBlocks[toIndex]

    const fromPos = fromBlock.pos
    const toPos = toBlock.pos

    console.log('Posiciones ProseMirror - from:', fromPos, 'to:', toPos)

    // Resolver posiciones
    const $from = doc.resolve(fromPos)

    // Obtener límites del nodo a mover
    const start = $from.before()
    const end = $from.after()

    // Extraer el nodo
    const nodeToMove = fromBlock.node

    if (!nodeToMove) {
      console.warn('No se encontró nodo para mover')
      return
    }

    // Calcular posición de inserción correcta
    let insertPos: number

    if (toIndex > fromIndex) {
      // Mover hacia abajo: insertar después del bloque destino
      const $to = doc.resolve(toPos)
      insertPos = $to.after()
    } else {
      // Mover hacia arriba: insertar antes del bloque destino
      const $to = doc.resolve(toPos)
      insertPos = $to.before()
    }

    console.log('Ejecutando movimiento - delete:', start, '-', end, 'insert:', insertPos)

    // Verificar que las posiciones sean válidas
    if (start < 0 || end > doc.content.size || insertPos < 0 || insertPos > doc.content.size) {
      console.error('❌ Posiciones inválidas - abortando')
      return
    }

    // Crear nueva transacción
    const newTr = state.tr

    // 1. Eliminar el nodo original
    newTr.delete(start, end)

    // 2. Ajustar posición de inserción si es necesario
    let finalInsertPos = insertPos
    if (insertPos > start) {
      // Ajustar por el nodo eliminado
      finalInsertPos = insertPos - (end - start)
    }

    // 3. Insertar el nodo en la nueva posición
    newTr.insert(finalInsertPos, nodeToMove)

    // Verificar que la transacción sea válida
    if (!newTr.steps.length) {
      console.error('❌ Transacción vacía - abortando')
      return
    }

    // Aplicar transacción
    try {
      editor.view.dispatch(newTr)
      console.log('✅ Movimiento completado exitosamente')

      // Comentado para prevenir scroll automático al mover bloques
      // setTimeout(() => {
      //   editor.commands.focus()
      // }, 10)
    } catch (err) {
      console.error('❌ Error al aplicar transacción:', err)
    }
  } catch (error) {
    console.error('❌ Error al mover nodo:', error)
  }
}

/**
 * Obtiene la posición de un bloque dado un elemento DOM
 * @param element - Elemento DOM del bloque
 * @returns Posición del bloque o null si no se encuentra
 */
export function getBlockPosition(element: Element): number | null {
  const pos = element.getAttribute('data-block-pos')
  return pos ? Number(pos) : null
}

/**
 * Verifica si una posición corresponde a un bloque de nivel superior
 * @param doc - Documento ProseMirror
 * @param pos - Posición a verificar
 * @returns true si es un bloque de nivel superior
 */
export function isTopLevelBlock(doc: ProseMirrorNode, pos: number): boolean {
  try {
    const $pos = doc.resolve(pos)
    return $pos.depth === 1
  } catch {
    return false
  }
}

/**
 * Obtiene todos los bloques de nivel superior del documento
 * @param doc - Documento ProseMirror
 * @returns Array de posiciones de bloques de nivel superior
 */
export function getTopLevelBlocks(doc: ProseMirrorNode): number[] {
  const positions: number[] = []

  doc.descendants((node, pos) => {
    if (node.isBlock && pos > 0) {
      const $pos = doc.resolve(pos)
      if ($pos.depth === 1) {
        positions.push(pos)
      }
    }
  })

  return positions
}
