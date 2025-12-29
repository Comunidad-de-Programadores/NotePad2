/**
 * HU-052: Skeleton screen component
 * Loading placeholder for content
 */

import { cn } from '@/lib/utils'
import { prefersReducedMotion } from '@/lib/animations'

interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'text' | 'circular' | 'rectangular'
  width?: string | number
  height?: string | number
  animate?: boolean
}

export function Skeleton({
  className,
  variant = 'rectangular',
  width,
  height,
  animate = true,
  ...props
}: SkeletonProps) {
  const shouldAnimate = animate && !prefersReducedMotion()

  const variantClasses = {
    text: 'rounded',
    circular: 'rounded-full',
    rectangular: 'rounded-md',
  }

  const style: React.CSSProperties = {
    width: width,
    height: height,
  }

  return (
    <div
      className={cn(
        'bg-border',
        variantClasses[variant],
        shouldAnimate && 'animate-pulse',
        className
      )}
      style={style}
      {...props}
    />
  )
}

// Componentes predefinidos para casos comunes

export function SkeletonText({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <div className={cn('space-y-2', className)}>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton
          key={i}
          variant="text"
          height={16}
          width={i === lines - 1 ? '80%' : '100%'}
        />
      ))}
    </div>
  )
}

export function SkeletonCard({ className }: { className?: string }) {
  return (
    <div className={cn('space-y-3 p-4 border border-border rounded-lg', className)}>
      <Skeleton variant="rectangular" height={120} />
      <div className="space-y-2">
        <Skeleton variant="text" height={20} width="60%" />
        <Skeleton variant="text" height={16} width="100%" />
        <Skeleton variant="text" height={16} width="80%" />
      </div>
    </div>
  )
}

export function SkeletonAvatar({ size = 40, className }: { size?: number; className?: string }) {
  return (
    <Skeleton
      variant="circular"
      width={size}
      height={size}
      className={className}
    />
  )
}

export function SkeletonList({ items = 5, className }: { items?: number; className?: string }) {
  return (
    <div className={cn('space-y-3', className)}>
      {Array.from({ length: items }).map((_, i) => (
        <div key={i} className="flex items-center gap-3">
          <SkeletonAvatar size={40} />
          <div className="flex-1 space-y-2">
            <Skeleton variant="text" height={16} width="40%" />
            <Skeleton variant="text" height={14} width="60%" />
          </div>
        </div>
      ))}
    </div>
  )
}

export function SkeletonProjectsList({ items = 3 }: { items?: number }) {
  return (
    <div className="space-y-2 px-4">
      {Array.from({ length: items }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 px-3 py-2">
          <Skeleton variant="circular" width={20} height={20} />
          <Skeleton variant="text" height={16} className="flex-1" />
        </div>
      ))}
    </div>
  )
}

export function SkeletonPageContent({ className }: { className?: string }) {
  return (
    <div className={cn('space-y-4 p-6', className)}>
      {/* Title */}
      <Skeleton variant="text" height={32} width="50%" />

      {/* Metadata */}
      <div className="flex gap-4">
        <Skeleton variant="text" height={14} width={100} />
        <Skeleton variant="text" height={14} width={100} />
      </div>

      {/* Content blocks */}
      <div className="space-y-6 pt-6">
        <SkeletonText lines={4} />
        <Skeleton variant="rectangular" height={200} />
        <SkeletonText lines={3} />
      </div>
    </div>
  )
}
