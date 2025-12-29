import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/Button'
import { Link2, ExternalLink } from 'lucide-react'

interface LinkModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (url: string, text: string, openInNewTab: boolean) => void
  onRemove?: () => void
  initialUrl?: string
  initialText?: string
  mode?: 'create' | 'edit'
}

export function LinkModal({
  isOpen,
  onClose,
  onSave,
  onRemove,
  initialUrl = '',
  initialText = '',
  mode = 'create',
}: LinkModalProps) {
  const { t } = useTranslation()
  const [url, setUrl] = useState(initialUrl)
  const [text, setText] = useState(initialText)
  const [openInNewTab, setOpenInNewTab] = useState(true)
  const [urlError, setUrlError] = useState('')

  useEffect(() => {
    if (isOpen) {
      setUrl(initialUrl)
      setText(initialText)
      setUrlError('')
    }
  }, [isOpen, initialUrl, initialText])

  const validateUrl = (input: string): boolean => {
    if (!input.trim()) {
      setUrlError(t('editor.linkUrlRequired'))
      return false
    }

    // Allow various URL types
    const patterns = [
      /^https?:\/\/.+/i, // HTTP(S) URLs
      /^mailto:.+@.+\..+/i, // Email links
      /^#.+/, // Anchor links
      /^\/\/.+/, // Protocol-relative URLs
      /^[a-zA-Z0-9-]+:\/\/.+/, // Other protocols
    ]

    const isValid = patterns.some((pattern) => pattern.test(input))
    if (!isValid) {
      setUrlError(t('editor.linkUrlInvalid'))
      return false
    }

    setUrlError('')
    return true
  }

  const handleSave = () => {
    if (validateUrl(url)) {
      onSave(url, text, openInNewTab)
      onClose()
    }
  }

  const handleRemove = () => {
    if (onRemove) {
      onRemove()
      onClose()
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      handleSave()
    } else if (e.key === 'Escape') {
      onClose()
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Link2 className="w-5 h-5" />
            {mode === 'create' ? t('editor.createLink') : t('editor.editLink')}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Text Input */}
          <div className="space-y-2">
            <label htmlFor="link-text" className="text-sm font-medium text-text-primary">
              {t('editor.linkText')}
            </label>
            <input
              id="link-text"
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={t('editor.linkTextPlaceholder')}
              className="w-full px-3 py-2 bg-surface border border-border rounded-md text-text-primary placeholder:text-text-secondary focus:outline-none focus:ring-2 focus:ring-accent"
              autoFocus={mode === 'create' && !initialText}
            />
          </div>

          {/* URL Input */}
          <div className="space-y-2">
            <label htmlFor="link-url" className="text-sm font-medium text-text-primary">
              {t('editor.linkUrl')}
            </label>
            <input
              id="link-url"
              type="text"
              value={url}
              onChange={(e) => {
                setUrl(e.target.value)
                setUrlError('')
              }}
              onKeyDown={handleKeyDown}
              onBlur={() => url && validateUrl(url)}
              placeholder="https://example.com"
              className="w-full px-3 py-2 bg-surface border border-border rounded-md text-text-primary placeholder:text-text-secondary focus:outline-none focus:ring-2 focus:ring-accent"
              autoFocus={mode === 'edit' || (mode === 'create' && !!initialText)}
            />
            {urlError && <p className="text-xs text-red-500">{urlError}</p>}
          </div>

          {/* Open in new tab checkbox */}
          <div className="flex items-center gap-2">
            <input
              id="open-new-tab"
              type="checkbox"
              checked={openInNewTab}
              onChange={(e) => setOpenInNewTab(e.target.checked)}
              className="w-4 h-4 rounded border-border text-accent focus:ring-2 focus:ring-accent"
            />
            <label htmlFor="open-new-tab" className="text-sm text-text-primary flex items-center gap-1">
              {t('editor.openInNewTab')}
              <ExternalLink className="w-3 h-3" />
            </label>
          </div>

          {/* URL Type Hints */}
          <div className="text-xs text-text-secondary space-y-1">
            <p className="font-medium">{t('editor.linkTypes')}:</p>
            <ul className="list-disc list-inside space-y-0.5 ml-2">
              <li>{t('editor.linkTypeExternal')}: https://example.com</li>
              <li>{t('editor.linkTypeAnchor')}: #heading-id</li>
              <li>{t('editor.linkTypeEmail')}: mailto:email@example.com</li>
            </ul>
          </div>
        </div>

        <DialogFooter className="flex justify-between sm:justify-between">
          <div>
            {mode === 'edit' && onRemove && (
              <Button onClick={handleRemove} variant="destructive" size="sm">
                {t('editor.removeLink')}
              </Button>
            )}
          </div>
          <div className="flex gap-2">
            <Button onClick={onClose} variant="outline" size="sm">
              {t('common.cancel')}
            </Button>
            <Button onClick={handleSave} size="sm">
              {mode === 'create' ? t('common.create') : t('common.save')}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
