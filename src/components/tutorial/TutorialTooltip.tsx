import { useTranslation } from 'react-i18next'
import { motion } from 'framer-motion'
import { Button } from '@/components/ui/Button'
import { X } from 'lucide-react'

interface TutorialTooltipProps {
  title: string
  description: string
  currentStep: number
  totalSteps: number
  position?: {
    top?: string
    left?: string
    right?: string
    bottom?: string
  }
  arrowPosition?: 'top' | 'bottom' | 'left' | 'right'
  onNext: () => void
  onSkip: () => void
  onPrev?: () => void
  showPrev?: boolean
}

export function TutorialTooltip({
  title,
  description,
  currentStep,
  totalSteps,
  position = { top: '50%', left: '50%' },
  arrowPosition = 'left',
  onNext,
  onSkip,
  onPrev,
  showPrev = false,
}: TutorialTooltipProps) {
  const { t } = useTranslation()

  const arrowStyles = {
    top: 'left-1/2 -translate-x-1/2 -top-2 border-l-8 border-r-8 border-b-8 border-l-transparent border-r-transparent border-b-background',
    bottom:
      'left-1/2 -translate-x-1/2 -bottom-2 border-l-8 border-r-8 border-t-8 border-l-transparent border-r-transparent border-t-background',
    left: 'top-1/2 -translate-y-1/2 -left-2 border-t-8 border-b-8 border-r-8 border-t-transparent border-b-transparent border-r-background',
    right:
      'top-1/2 -translate-y-1/2 -right-2 border-t-8 border-b-8 border-l-8 border-t-transparent border-b-transparent border-l-background',
  }

  const positionStyle = {
    top: position.top,
    left: position.left,
    right: position.right,
    bottom: position.bottom,
    transform:
      position.left === '50%' && position.top === '50%' ? 'translate(-50%, -50%)' : undefined,
  }

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 bg-overlay backdrop-blur-sm z-[60]" />

      {/* Tooltip */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.2 }}
        className="fixed z-[70] bg-background border border-border rounded-lg shadow-xl p-6 w-full max-w-md"
        style={positionStyle}
      >
        {/* Arrow */}
        <div className={`absolute w-0 h-0 ${arrowStyles[arrowPosition]}`} />

        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex-1">
            <h3 className="text-xl font-semibold text-text-primary mb-1">{title}</h3>
            <p className="text-sm text-accent font-medium">
              {t('tutorial.progress', { current: currentStep, total: totalSteps })}
            </p>
          </div>
          <Button variant="ghost" size="icon" onClick={onSkip} className="shrink-0">
            <X className="w-5 h-5" />
          </Button>
        </div>

        {/* Description */}
        <p className="text-text-secondary mb-6">{description}</p>

        {/* Progress bar */}
        <div className="flex gap-1 mb-6">
          {Array.from({ length: totalSteps }).map((_, index) => (
            <div
              key={index}
              className={`h-1 flex-1 rounded-full transition-colors ${
                index < currentStep ? 'bg-accent' : 'bg-border'
              }`}
            />
          ))}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between">
          <Button variant="ghost" onClick={onSkip}>
            {t('tutorial.skip')}
          </Button>

          <div className="flex gap-2">
            {showPrev && onPrev && (
              <Button variant="outline" onClick={onPrev}>
                {t('tutorial.prev')}
              </Button>
            )}
            <Button onClick={onNext}>
              {currentStep === totalSteps ? t('tutorial.finish') : t('tutorial.next')}
            </Button>
          </div>
        </div>
      </motion.div>
    </>
  )
}
