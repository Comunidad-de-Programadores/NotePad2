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
          'w-5 h-6',
          'flex items-center justify-center',
          'rounded',
          'text-text-secondary hover:text-text-primary',
          'hover:bg-surface-hover',
          'cursor-grab active:cursor-grabbing',
          'transition-all duration-150',
          className
        )}
        aria-label="Arrastrar bloque"
        {...props}
      >
        <GripVertical className="w-4 h-4" />
      </button>
    )
  }
)

DragHandle.displayName = 'DragHandle'
