/**
 * HU-052: Progress Bar component
 * Visual indicator for progress in long operations
 */

import { cn } from '@/lib/utils'
import { cssTransition } from '@/lib/animations'

interface ProgressProps {
  value: number // 0-100
  max?: number
  showLabel?: boolean
  label?: string
  size?: 'sm' | 'md' | 'lg'
  variant?: 'default' | 'success' | 'warning' | 'error'
  className?: string
}

export function Progress({
  value,
  max = 100,
  showLabel = false,
  label,
  size = 'md',
  variant = 'default',
  className,
}: ProgressProps) {
  const percentage = Math.min(Math.max((value / max) * 100, 0), 100)

  const sizeClasses = {
    sm: 'h-1',
    md: 'h-2',
    lg: 'h-3',
  }

  const variantClasses = {
    default: 'bg-accent',
    success: 'bg-green-500',
    warning: 'bg-yellow-500',
    error: 'bg-red-500',
  }

  return (
    <div className={cn('w-full', className)}>
      {(showLabel || label) && (
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm text-text-secondary">{label || 'Progreso'}</span>
          {showLabel && <span className="text-sm font-medium text-text-primary">{Math.round(percentage)}%</span>}
        </div>
      )}
      <div
        className={cn('w-full bg-border rounded-full overflow-hidden', sizeClasses[size])}
        role="progressbar"
        aria-valuenow={percentage}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={cn('h-full rounded-full transition-all', variantClasses[variant])}
          style={{
            width: `${percentage}%`,
            transition: `width ${cssTransition.normal}`,
          }}
        />
      </div>
    </div>
  )
}

// Progress circular para casos específicos
export function CircularProgress({
  value,
  max = 100,
  size = 40,
  strokeWidth = 4,
  showLabel = false,
  className,
}: {
  value: number
  max?: number
  size?: number
  strokeWidth?: number
  showLabel?: boolean
  className?: string
}) {
  const percentage = Math.min(Math.max((value / max) * 100, 0), 100)
  const radius = (size - strokeWidth) / 2
  const circumference = radius * 2 * Math.PI
  const offset = circumference - (percentage / 100) * circumference

  return (
    <div className={cn('relative inline-flex items-center justify-center', className)}>
      <svg width={size} height={size} className="transform -rotate-90">
        {/* Background circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="var(--color-border)"
          strokeWidth={strokeWidth}
          fill="none"
        />
        {/* Progress circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="var(--color-accent)"
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{
            transition: `stroke-dashoffset ${cssTransition.normal}`,
          }}
        />
      </svg>
      {showLabel && (
        <span className="absolute text-xs font-medium text-text-primary">
          {Math.round(percentage)}%
        </span>
      )}
    </div>
  )
}

// Indeterminate progress for unknown duration
export function IndeterminateProgress({ size = 'md', className }: { size?: 'sm' | 'md' | 'lg'; className?: string }) {
  const sizeClasses = {
    sm: 'h-1',
    md: 'h-2',
    lg: 'h-3',
  }

  return (
    <div className={cn('w-full bg-border rounded-full overflow-hidden', sizeClasses[size], className)}>
      <div
        className="h-full bg-accent rounded-full animate-pulse"
        style={{
          width: '30%',
          animation: 'indeterminate 1.5s ease-in-out infinite',
        }}
      />
      <style>{`
        @keyframes indeterminate {
          0% {
            transform: translateX(-100%);
          }
          100% {
            transform: translateX(400%);
          }
        }
      `}</style>
    </div>
  )
}
