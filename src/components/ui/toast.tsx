/**
 * HU-053: Toast notification system
 * User-friendly notifications with different types
 */

import * as React from 'react'
import { useTranslation } from 'react-i18next'
import { motion, AnimatePresence } from 'framer-motion'
import { X, CheckCircle, Info, AlertTriangle, AlertCircle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { slideUpVariants } from '@/lib/animations'

export type ToastType = 'success' | 'info' | 'warning' | 'error'

export interface Toast {
  id: string
  type: ToastType
  title: string
  description?: string
  action?: {
    label: string
    onClick: () => void
  }
  duration?: number // Auto-dismiss time in ms, 0 for manual dismiss only
  dismissible?: boolean
}

interface ToastProps {
  toast: Toast
  onDismiss: (id: string) => void
}

const toastConfig = {
  success: {
    icon: CheckCircle,
    className: 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800',
    iconClassName: 'text-green-600 dark:text-green-400',
  },
  info: {
    icon: Info,
    className: 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800',
    iconClassName: 'text-blue-600 dark:text-blue-400',
  },
  warning: {
    icon: AlertTriangle,
    className: 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800',
    iconClassName: 'text-yellow-600 dark:text-yellow-400',
  },
  error: {
    icon: AlertCircle,
    className: 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800',
    iconClassName: 'text-red-600 dark:text-red-400',
  },
}

export function ToastComponent({ toast, onDismiss }: ToastProps) {
  const { t } = useTranslation()
  const config = toastConfig[toast.type]
  const Icon = config.icon
  const dismissible = toast.dismissible !== false

  React.useEffect(() => {
    if (toast.duration && toast.duration > 0) {
      const timer = setTimeout(() => {
        onDismiss(toast.id)
      }, toast.duration)

      return () => clearTimeout(timer)
    }
  }, [toast.id, toast.duration, onDismiss])

  return (
    <motion.div
      layout
      initial="hidden"
      animate="visible"
      exit="hidden"
      variants={slideUpVariants}
      className={cn(
        'pointer-events-auto w-full max-w-sm rounded-lg border shadow-lg p-4',
        'bg-surface',
        config.className
      )}
    >
      <div className="flex gap-3">
        <Icon className={cn('w-5 h-5 flex-shrink-0 mt-0.5', config.iconClassName)} />

        <div className="flex-1 space-y-1">
          <p className="text-sm font-semibold text-text-primary">{toast.title}</p>
          {toast.description && (
            <p className="text-sm text-text-secondary">{toast.description}</p>
          )}
          {toast.action && (
            <button
              onClick={() => {
                toast.action!.onClick()
                onDismiss(toast.id)
              }}
              className="text-sm font-medium text-accent hover:text-accent-hover transition-colors"
            >
              {toast.action.label}
            </button>
          )}
        </div>

        {dismissible && (
          <button
            onClick={() => onDismiss(toast.id)}
            className="flex-shrink-0 text-text-secondary hover:text-text-primary transition-colors"
            aria-label={t('ui.close')}
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {toast.duration && toast.duration > 0 && (
        <div className="mt-2 h-1 bg-border/30 rounded-full overflow-hidden">
          <motion.div
            className={cn('h-full', config.iconClassName.replace('text-', 'bg-'))}
            initial={{ width: '100%' }}
            animate={{ width: '0%' }}
            transition={{ duration: toast.duration / 1000, ease: 'linear' }}
          />
        </div>
      )}
    </motion.div>
  )
}

interface ToastContainerProps {
  toasts: Toast[]
  onDismiss: (id: string) => void
  position?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left' | 'top-center' | 'bottom-center'
}

const positionClasses = {
  'top-right': 'top-0 right-0',
  'top-left': 'top-0 left-0',
  'bottom-right': 'bottom-0 right-0',
  'bottom-left': 'bottom-0 left-0',
  'top-center': 'top-0 left-1/2 -translate-x-1/2',
  'bottom-center': 'bottom-0 left-1/2 -translate-x-1/2',
}

export function ToastContainer({ toasts, onDismiss, position = 'top-right' }: ToastContainerProps) {
  return (
    <div
      className={cn(
        'fixed z-50 p-4 flex flex-col gap-2 pointer-events-none',
        positionClasses[position]
      )}
      aria-live="polite"
      aria-atomic="true"
    >
      <AnimatePresence mode="popLayout">
        {toasts.map((toast) => (
          <ToastComponent key={toast.id} toast={toast} onDismiss={onDismiss} />
        ))}
      </AnimatePresence>
    </div>
  )
}
