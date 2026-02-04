/**
 * HU-052: Spinner component
 * Loading indicator for operations
 */

import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import { prefersReducedMotion } from '@/lib/animations'

interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg'
  className?: string
  label?: string
}

export function Spinner({ size = 'md', className, label }: SpinnerProps) {
  const { t } = useTranslation()
  const shouldAnimate = !prefersReducedMotion()
  const defaultLabel = t('ui.loading')

  const sizeClasses = {
    sm: 'w-4 h-4 border-2',
    md: 'w-6 h-6 border-2',
    lg: 'w-8 h-8 border-3',
  }

  return (
    <div className="inline-flex items-center gap-2">
      <div
        className={cn(
          'rounded-full border-border border-t-accent',
          sizeClasses[size],
          shouldAnimate && 'animate-spin',
          className
        )}
        role="status"
        aria-label={label || defaultLabel}
      >
        <span className="sr-only">{label || `${defaultLabel}...`}</span>
      </div>
      {label && <span className="text-sm text-text-secondary">{label}</span>}
    </div>
  )
}

// Spinner centrado para pantallas completas
export function SpinnerFullScreen({ label }: { label?: string }) {
  return (
    <div className="flex items-center justify-center min-h-[400px]">
      <Spinner size="lg" label={label} />
    </div>
  )
}

// Spinner overlay para operaciones sobre contenido existente
export function SpinnerOverlay({ label, show }: { label?: string; show: boolean }) {
  if (!show) return null

  return (
    <div className="absolute inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center z-50 rounded-lg">
      <Spinner size="lg" label={label} />
    </div>
  )
}
