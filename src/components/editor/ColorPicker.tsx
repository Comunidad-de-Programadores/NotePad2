import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { TEXT_COLORS } from '@/lib/colors'
import { cn } from '@/lib/utils'
import { useTheme } from '@/contexts/ThemeProvider'
import { Palette } from 'lucide-react'

interface ColorPickerProps {
  onSelectTextColor?: (colorId: string) => void
  onSelectBackgroundColor?: (colorId: string) => void
  currentTextColor?: string
  currentBackgroundColor?: string
}

export function ColorPicker({
  onSelectTextColor,
  onSelectBackgroundColor,
  currentTextColor,
  currentBackgroundColor,
}: ColorPickerProps) {
  const { t } = useTranslation()
  const { actualTheme } = useTheme()
  const [open, setOpen] = useState(false)
  const isDark = actualTheme === 'dark'

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          className="p-2 rounded transition-colors text-text-secondary hover:bg-border hover:text-text-primary"
          title={t('editor.color')}
        >
          <Palette className="w-4 h-4" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-64 p-3" align="start">
        <div className="space-y-4">
          {/* Text Color Section */}
          {onSelectTextColor && (
            <div>
              <p className="text-xs font-medium text-text-secondary mb-2 uppercase">
                {t('editor.textColor')}
              </p>
              <div className="grid grid-cols-5 gap-2">
                {TEXT_COLORS.map((color) => {
                  const textColor = isDark ? color.textDark : color.textLight
                  const isSelected = currentTextColor === color.id

                  return (
                    <button
                      key={`text-${color.id}`}
                      onClick={() => {
                        onSelectTextColor(color.id)
                        setOpen(false)
                      }}
                      className={cn(
                        'w-8 h-8 rounded flex items-center justify-center transition-all hover:scale-110',
                        isSelected && 'ring-2 ring-accent ring-offset-2 ring-offset-surface'
                      )}
                      style={{
                        backgroundColor:
                          color.id === 'default' ? 'var(--color-border)' : textColor,
                      }}
                      title={color.name}
                    >
                      {color.id === 'default' && (
                        <span className="text-xs text-text-secondary">A</span>
                      )}
                      {isSelected && color.id !== 'default' && (
                        <svg
                          className="w-4 h-4 text-white"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path
                            fillRule="evenodd"
                            d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                            clipRule="evenodd"
                          />
                        </svg>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* Background Color Section */}
          {onSelectBackgroundColor && (
            <div>
              <p className="text-xs font-medium text-text-secondary mb-2 uppercase">
                {t('editor.backgroundColor')}
              </p>
              <div className="grid grid-cols-5 gap-2">
                {TEXT_COLORS.map((color) => {
                  const bgColor = isDark ? color.bgDark : color.bgLight
                  const isSelected = currentBackgroundColor === color.id

                  return (
                    <button
                      key={`bg-${color.id}`}
                      onClick={() => {
                        onSelectBackgroundColor(color.id)
                        setOpen(false)
                      }}
                      className={cn(
                        'w-8 h-8 rounded flex items-center justify-center transition-all hover:scale-110 border border-border',
                        isSelected && 'ring-2 ring-accent ring-offset-2 ring-offset-surface'
                      )}
                      style={{
                        backgroundColor: bgColor,
                      }}
                      title={`${color.name} background`}
                    >
                      {isSelected && (
                        <svg
                          className="w-4 h-4 text-text-primary"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path
                            fillRule="evenodd"
                            d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                            clipRule="evenodd"
                          />
                        </svg>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}
