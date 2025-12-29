/**
 * HU-053: Toast Provider and Hook
 * Global toast notification system
 */

import * as React from 'react'
import { ToastContainer } from '@/components/ui/toast'
import type { Toast, ToastType } from '@/components/ui/toast'

interface ToastContextType {
  toasts: Toast[]
  addToast: (toast: Omit<Toast, 'id'>) => string
  removeToast: (id: string) => void
  success: (title: string, description?: string, options?: Partial<Toast>) => string
  error: (title: string, description?: string, options?: Partial<Toast>) => string
  info: (title: string, description?: string, options?: Partial<Toast>) => string
  warning: (title: string, description?: string, options?: Partial<Toast>) => string
  clearAll: () => void
}

const ToastContext = React.createContext<ToastContextType | undefined>(undefined)

export function ToastProvider({
  children,
  position = 'top-right',
}: {
  children: React.ReactNode
  position?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left' | 'top-center' | 'bottom-center'
}) {
  const [toasts, setToasts] = React.useState<Toast[]>([])

  const addToast = React.useCallback((toast: Omit<Toast, 'id'>) => {
    const id = Math.random().toString(36).substring(2, 9)
    const newToast: Toast = {
      id,
      dismissible: true,
      duration: toast.type === 'error' ? 0 : 5000, // Errors don't auto-dismiss
      ...toast,
    }

    setToasts((prev) => [...prev, newToast])
    return id
  }, [])

  const removeToast = React.useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const createToastHelper = React.useCallback(
    (type: ToastType) => (title: string, description?: string, options?: Partial<Toast>) => {
      return addToast({
        type,
        title,
        description,
        ...options,
      })
    },
    [addToast]
  )

  const success = React.useMemo(() => createToastHelper('success'), [createToastHelper])
  const error = React.useMemo(() => createToastHelper('error'), [createToastHelper])
  const info = React.useMemo(() => createToastHelper('info'), [createToastHelper])
  const warning = React.useMemo(() => createToastHelper('warning'), [createToastHelper])

  const clearAll = React.useCallback(() => {
    setToasts([])
  }, [])

  const value = React.useMemo(
    () => ({
      toasts,
      addToast,
      removeToast,
      success,
      error,
      info,
      warning,
      clearAll,
    }),
    [toasts, addToast, removeToast, success, error, info, warning, clearAll]
  )

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastContainer toasts={toasts} onDismiss={removeToast} position={position} />
    </ToastContext.Provider>
  )
}

export function useToast() {
  const context = React.useContext(ToastContext)
  if (!context) {
    throw new Error('useToast must be used within ToastProvider')
  }
  return context
}

// Helper hook for common toast patterns
export function useLoadingToast() {
  const toast = useToast()

  const withLoading = React.useCallback(
    async <T,>(
      promise: Promise<T>,
      messages: {
        loading: string
        success: string
        error?: string
      }
    ): Promise<T> => {
      const loadingId = toast.info(messages.loading, undefined, { duration: 0 })

      try {
        const result = await promise
        toast.removeToast(loadingId)
        toast.success(messages.success)
        return result
      } catch (error) {
        toast.removeToast(loadingId)
        toast.error(
          messages.error || 'Operación fallida',
          error instanceof Error ? error.message : 'Error desconocido',
          {
            action: {
              label: 'Ver detalles',
              onClick: () => console.error('Error details:', error),
            },
          }
        )
        throw error
      }
    },
    [toast]
  )

  return { withLoading, ...toast }
}
