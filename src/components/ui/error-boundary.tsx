/**
 * HU-053: Error Boundary Component
 * Catches unhandled errors and displays fallback UI
 */

import * as React from 'react'
import { useTranslation } from 'react-i18next'
import { AlertTriangle, RefreshCw, Home } from 'lucide-react'
import { Button } from './Button'

interface ErrorBoundaryProps {
  children: React.ReactNode
  fallback?: React.ComponentType<{ error: Error; resetError: () => void }>
  onError?: (error: Error, errorInfo: React.ErrorInfo) => void
}

interface ErrorBoundaryState {
  hasError: boolean
  error: Error | null
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    // Log error to console for debugging
    console.error('Error Boundary caught an error:', error, errorInfo)

    // Call optional error handler
    this.props.onError?.(error, errorInfo)

    // You can also log to an error reporting service here
    // Example: logErrorToService(error, errorInfo)
  }

  resetError = () => {
    this.setState({ hasError: false, error: null })
  }

  render() {
    if (this.state.hasError && this.state.error) {
      const FallbackComponent = this.props.fallback

      if (FallbackComponent) {
        return <FallbackComponent error={this.state.error} resetError={this.resetError} />
      }

      return <DefaultErrorFallback error={this.state.error} resetError={this.resetError} />
    }

    return this.props.children
  }
}

interface ErrorFallbackProps {
  error: Error
  resetError: () => void
}

function DefaultErrorFallback({ error, resetError }: ErrorFallbackProps) {
  const { t } = useTranslation()
  const isDevelopment = import.meta.env.DEV

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-background">
      <div className="max-w-md w-full space-y-6 text-center">
        <div className="flex justify-center">
          <div className="w-16 h-16 rounded-full bg-red-100 dark:bg-red-900/20 flex items-center justify-center">
            <AlertTriangle className="w-8 h-8 text-red-600 dark:text-red-400" />
          </div>
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-text-primary">{t('ui.error.title')}</h1>
          <p className="text-text-secondary">
            {t('ui.error.description')}
          </p>
        </div>

        {isDevelopment && (
          <details className="text-left">
            <summary className="cursor-pointer text-sm font-medium text-text-secondary hover:text-text-primary mb-2">
              {t('ui.error.detailsTitle')}
            </summary>
            <div className="p-4 bg-surface border border-border rounded-lg text-xs font-mono text-text-primary overflow-auto max-h-60">
              <p className="font-semibold text-red-600 dark:text-red-400 mb-2">{error.name}</p>
              <p className="mb-4">{error.message}</p>
              {error.stack && (
                <pre className="whitespace-pre-wrap text-text-secondary text-[10px]">{error.stack}</pre>
              )}
            </div>
          </details>
        )}

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button onClick={resetError} variant="outline" className="gap-2">
            <RefreshCw className="w-4 h-4" />
            {t('ui.error.retry')}
          </Button>
          <Button
            onClick={() => {
              window.location.href = '/'
            }}
            variant="default"
            className="gap-2"
          >
            <Home className="w-4 h-4" />
            {t('ui.error.goHome')}
          </Button>
        </div>

        <p className="text-sm text-text-secondary">
          {t('ui.error.persistsText')}{' '}
          <a
            href="https://github.com/Tech-Code1/BlocNotas2/issues"
            target="_blank"
            rel="noopener noreferrer"
            className="text-accent hover:text-accent-hover underline"
          >
            {t('ui.error.reportIssue')}
          </a>
          .
        </p>
      </div>
    </div>
  )
}

// Wrapper component for functional error boundaries using React 19's error handling
export function ErrorBoundaryWrapper({
  children,
  fallback,
}: {
  children: React.ReactNode
  fallback?: React.ComponentType<{ error: Error; resetError: () => void }>
}) {
  return (
    <ErrorBoundary
      fallback={fallback}
      onError={(error, errorInfo) => {
        // Log to error monitoring service
        console.error('Application Error:', {
          error,
          errorInfo,
          timestamp: new Date().toISOString(),
          userAgent: navigator.userAgent,
          url: window.location.href,
        })
      }}
    >
      {children}
    </ErrorBoundary>
  )
}
