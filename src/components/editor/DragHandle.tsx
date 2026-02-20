import { forwardRef, HTMLAttributes } from 'react'
import { GripVertical } from 'lucide-react'
import { cn } from '@/lib/utils'

interface DragHandleProps extends HTMLAttributes<HTMLButtonElement> {
  // Props adicionales de @dnd-kit se pasarán via spread
}

/**
 * Botón de grip para arrastrar bloques
 * Compatible con @dnd-kit/core usando forwardRef
 */
export const DragHandle = forwardRef<HTMLButtonElement, DragHandleProps>(
  ({ className, ...props }, ref) => {
    return (
      <button
        ref={ref}
        type="button"
        className={cn(
          'drag-handle-button',
          'w-5 h-7',
          'flex items-center justify-center',
          'rounded-md',
          'text-text-secondary/50 hover:text-text-primary',
          'hover:bg-accent/10',
          'cursor-grab active:cursor-grabbing',
          'transition-all duration-150',
          'hover:scale-110',
          className
        )}
        aria-label="Arrastrar bloque"
        title="Arrastrar para reordenar"
        {...props}
      >
        <GripVertical className="w-3.5 h-3.5" />
      </button>
    )
  }
)

DragHandle.displayName = 'DragHandle'
