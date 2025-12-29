import { useState, useMemo, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { useDropzone } from 'react-dropzone'
import {
  Bug,
  Lightbulb,
  HelpCircle,
  AlertCircle,
  Upload,
  X,
  ExternalLink,
  Github,
  Mail,
  Info,
  CheckCircle2
} from 'lucide-react'
import { Button } from '@/components/ui/Button'

type IssueType = 'bug' | 'feature' | 'question'

interface SystemInfo {
  appVersion: string
  platform: string
  userAgent: string
  language: string
  screenResolution: string
  timestamp: string
}

export function FeedbackTab() {
  const { t } = useTranslation()

  // Form state
  const [issueType, setIssueType] = useState<IssueType>('bug')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [stepsToReproduce, setStepsToReproduce] = useState('')
  const [screenshots, setScreenshots] = useState<File[]>([])
  const [submitAttempted, setSubmitAttempted] = useState(false)
  const [submitSuccess, setSubmitSuccess] = useState(false)

  // Capture system information
  const systemInfo: SystemInfo = useMemo(() => ({
    appVersion: '0.1.0',
    platform: navigator.platform,
    userAgent: navigator.userAgent,
    language: navigator.language,
    screenResolution: `${window.screen.width}x${window.screen.height}`,
    timestamp: new Date().toISOString()
  }), [])

  // Validation
  const errors = useMemo(() => {
    const newErrors: { title?: string; description?: string; stepsToReproduce?: string } = {}

    if (submitAttempted && !title.trim()) {
      newErrors.title = t('feedback.errors.titleRequired')
    } else if (title.length > 100) {
      newErrors.title = t('feedback.errors.titleTooLong')
    }

    if (submitAttempted && !description.trim()) {
      newErrors.description = t('feedback.errors.descriptionRequired')
    } else if (description.length > 2000) {
      newErrors.description = t('feedback.errors.descriptionTooLong')
    }

    if (issueType === 'bug' && submitAttempted && !stepsToReproduce.trim()) {
      newErrors.stepsToReproduce = t('feedback.errors.stepsRequired')
    }

    return newErrors
  }, [title, description, stepsToReproduce, issueType, submitAttempted, t])

  // Dropzone for screenshots
  const onDrop = useCallback((acceptedFiles: File[]) => {
    setScreenshots((prev) => [...prev, ...acceptedFiles].slice(0, 5)) // Max 5 images
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.png', '.jpg', '.jpeg', '.gif', '.webp']
    },
    maxFiles: 5,
    multiple: true
  })

  const removeScreenshot = (index: number) => {
    setScreenshots((prev) => prev.filter((_, i) => i !== index))
  }

  // Generate GitHub issue URL
  const generateGitHubIssueURL = () => {
    const labels = {
      bug: 'bug',
      feature: 'enhancement',
      question: 'question'
    }

    const issueTitle = encodeURIComponent(title)

    let body = `## ${t('feedback.issueType')}\n${t(`feedback.types.${issueType}`)}\n\n`
    body += `## ${t('feedback.description')}\n${description}\n\n`

    if (issueType === 'bug' && stepsToReproduce) {
      body += `## ${t('feedback.stepsToReproduce')}\n${stepsToReproduce}\n\n`
    }

    body += `## ${t('feedback.systemInfo')}\n`
    body += `- **${t('feedback.systemInfo.version')}**: ${systemInfo.appVersion}\n`
    body += `- **${t('feedback.systemInfo.platform')}**: ${systemInfo.platform}\n`
    body += `- **${t('feedback.systemInfo.browser')}**: ${systemInfo.userAgent}\n`
    body += `- **${t('feedback.systemInfo.language')}**: ${systemInfo.language}\n`
    body += `- **${t('feedback.systemInfo.screen')}**: ${systemInfo.screenResolution}\n`
    body += `- **${t('feedback.systemInfo.timestamp')}**: ${systemInfo.timestamp}\n`

    if (screenshots.length > 0) {
      body += `\n## ${t('feedback.screenshots')}\n`
      body += `${t('feedback.screenshotsNote')}\n`
    }

    const encodedBody = encodeURIComponent(body)
    const label = labels[issueType]

    return `https://github.com/Tech-Code1/BlocNotas2/issues/new?title=${issueTitle}&body=${encodedBody}&labels=${label}`
  }

  // Generate email content
  const generateEmailURL = () => {
    const subject = encodeURIComponent(`[${t(`feedback.types.${issueType}`)}] ${title}`)

    let body = `${t('feedback.issueType')}: ${t(`feedback.types.${issueType}`)}\n\n`
    body += `${t('feedback.description')}:\n${description}\n\n`

    if (issueType === 'bug' && stepsToReproduce) {
      body += `${t('feedback.stepsToReproduce')}:\n${stepsToReproduce}\n\n`
    }

    body += `--- ${t('feedback.systemInfo')} ---\n`
    body += `${t('feedback.systemInfo.version')}: ${systemInfo.appVersion}\n`
    body += `${t('feedback.systemInfo.platform')}: ${systemInfo.platform}\n`
    body += `${t('feedback.systemInfo.browser')}: ${systemInfo.userAgent}\n`
    body += `${t('feedback.systemInfo.language')}: ${systemInfo.language}\n`
    body += `${t('feedback.systemInfo.screen')}: ${systemInfo.screenResolution}\n`
    body += `${t('feedback.systemInfo.timestamp')}: ${systemInfo.timestamp}\n`

    const encodedBody = encodeURIComponent(body)

    return `mailto:support@blocnotas2.com?subject=${subject}&body=${encodedBody}`
  }

  const handleSubmit = () => {
    setSubmitAttempted(true)

    if (Object.keys(errors).length === 0) {
      // Open GitHub issues in new tab
      window.open(generateGitHubIssueURL(), '_blank')
      setSubmitSuccess(true)

      // Reset form after 3 seconds
      setTimeout(() => {
        setSubmitSuccess(false)
        setTitle('')
        setDescription('')
        setStepsToReproduce('')
        setScreenshots([])
        setSubmitAttempted(false)
      }, 3000)
    }
  }

  const issueTypes = [
    {
      id: 'bug' as IssueType,
      icon: Bug,
      iconColor: 'text-red-500',
      bgColor: 'bg-red-500/10',
      borderColor: 'border-red-500/20',
      hoverBg: 'hover:bg-red-500/20'
    },
    {
      id: 'feature' as IssueType,
      icon: Lightbulb,
      iconColor: 'text-yellow-500',
      bgColor: 'bg-yellow-500/10',
      borderColor: 'border-yellow-500/20',
      hoverBg: 'hover:bg-yellow-500/20'
    },
    {
      id: 'question' as IssueType,
      icon: HelpCircle,
      iconColor: 'text-blue-500',
      bgColor: 'bg-blue-500/10',
      borderColor: 'border-blue-500/20',
      hoverBg: 'hover:bg-blue-500/20'
    }
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-text-primary mb-2">
          {t('feedback.title')}
        </h2>
        <p className="text-text-secondary">
          {t('feedback.description.main')}
        </p>
      </div>

      {/* Success Message */}
      {submitSuccess && (
        <div className="p-4 bg-green-500/10 border border-green-500/20 rounded-lg flex items-start gap-3 animate-fade-in">
          <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <h4 className="text-sm font-medium text-text-primary mb-1">
              {t('feedback.success.title')}
            </h4>
            <p className="text-sm text-text-secondary">
              {t('feedback.success.message')}
            </p>
          </div>
        </div>
      )}

      {/* Link to existing issues */}
      <div className="p-4 bg-accent/5 border border-accent/20 rounded-lg">
        <div className="flex items-start gap-3">
          <Info className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <h4 className="text-sm font-medium text-text-primary mb-1">
              {t('feedback.checkExisting.title')}
            </h4>
            <p className="text-sm text-text-secondary mb-3">
              {t('feedback.checkExisting.message')}
            </p>
            <a
              href="https://github.com/Tech-Code1/BlocNotas2/issues"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-sm text-accent hover:underline"
            >
              <Github className="w-4 h-4" />
              {t('feedback.checkExisting.link')}
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </div>

      {/* Issue Type Selection */}
      <div className="space-y-3">
        <label className="block text-sm font-medium text-text-primary">
          {t('feedback.issueType')} *
        </label>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {issueTypes.map((type) => {
            const Icon = type.icon
            const isSelected = issueType === type.id

            return (
              <button
                key={type.id}
                onClick={() => setIssueType(type.id)}
                className={`p-4 border-2 rounded-lg transition-all text-left ${
                  isSelected
                    ? `${type.bgColor} ${type.borderColor} shadow-sm`
                    : `border-border ${type.hoverBg} hover:border-border-hover`
                }`}
              >
                <Icon className={`w-6 h-6 mb-2 ${isSelected ? type.iconColor : 'text-text-secondary'}`} />
                <div className="font-medium text-text-primary mb-1">
                  {t(`feedback.types.${type.id}`)}
                </div>
                <div className="text-xs text-text-secondary">
                  {t(`feedback.types.${type.id}Description`)}
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {/* Title */}
      <div className="space-y-2">
        <label htmlFor="feedback-title" className="block text-sm font-medium text-text-primary">
          {t('feedback.titleLabel')} *
        </label>
        <input
          id="feedback-title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={t('feedback.titlePlaceholder')}
          maxLength={100}
          className={`w-full px-4 py-2 bg-surface border rounded-lg text-text-primary placeholder:text-text-secondary focus:outline-none focus:ring-2 focus:ring-accent ${
            errors.title ? 'border-red-500' : 'border-border'
          }`}
        />
        <div className="flex items-center justify-between">
          {errors.title && (
            <div className="flex items-center gap-1 text-xs text-red-500 animate-fade-in">
              <AlertCircle className="w-3 h-3" />
              <span>{errors.title}</span>
            </div>
          )}
          <div className={`text-xs ml-auto ${title.length > 90 ? 'text-red-500' : 'text-text-secondary'}`}>
            {title.length}/100
          </div>
        </div>
      </div>

      {/* Description */}
      <div className="space-y-2">
        <label htmlFor="feedback-description" className="block text-sm font-medium text-text-primary">
          {t('feedback.descriptionLabel')} *
        </label>
        <textarea
          id="feedback-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={t('feedback.descriptionPlaceholder')}
          rows={6}
          maxLength={2000}
          className={`w-full px-4 py-2 bg-surface border rounded-lg text-text-primary placeholder:text-text-secondary focus:outline-none focus:ring-2 focus:ring-accent resize-none ${
            errors.description ? 'border-red-500' : 'border-border'
          }`}
        />
        <div className="flex items-center justify-between">
          {errors.description && (
            <div className="flex items-center gap-1 text-xs text-red-500 animate-fade-in">
              <AlertCircle className="w-3 h-3" />
              <span>{errors.description}</span>
            </div>
          )}
          <div className={`text-xs ml-auto ${description.length > 1900 ? 'text-red-500' : 'text-text-secondary'}`}>
            {description.length}/2000
          </div>
        </div>
      </div>

      {/* Steps to Reproduce (only for bugs) */}
      {issueType === 'bug' && (
        <div className="space-y-2">
          <label htmlFor="feedback-steps" className="block text-sm font-medium text-text-primary">
            {t('feedback.stepsToReproduce')} *
          </label>
          <textarea
            id="feedback-steps"
            value={stepsToReproduce}
            onChange={(e) => setStepsToReproduce(e.target.value)}
            placeholder={t('feedback.stepsPlaceholder')}
            rows={4}
            maxLength={1000}
            className={`w-full px-4 py-2 bg-surface border rounded-lg text-text-primary placeholder:text-text-secondary focus:outline-none focus:ring-2 focus:ring-accent resize-none ${
              errors.stepsToReproduce ? 'border-red-500' : 'border-border'
            }`}
          />
          {errors.stepsToReproduce && (
            <div className="flex items-center gap-1 text-xs text-red-500 animate-fade-in">
              <AlertCircle className="w-3 h-3" />
              <span>{errors.stepsToReproduce}</span>
            </div>
          )}
          <div className={`text-xs text-text-secondary text-right`}>
            {stepsToReproduce.length}/1000
          </div>
        </div>
      )}

      {/* Screenshots Upload */}
      <div className="space-y-2">
        <label className="block text-sm font-medium text-text-primary">
          {t('feedback.screenshots')} {t('feedback.optional')}
        </label>
        <div
          {...getRootProps()}
          className={`p-6 border-2 border-dashed rounded-lg text-center cursor-pointer transition-colors ${
            isDragActive
              ? 'border-accent bg-accent/5'
              : 'border-border hover:border-accent/50 hover:bg-surface'
          }`}
        >
          <input {...getInputProps()} />
          <Upload className="w-8 h-8 text-text-secondary mx-auto mb-2" />
          <p className="text-sm text-text-primary mb-1">
            {isDragActive ? t('feedback.dropHere') : t('feedback.dragDrop')}
          </p>
          <p className="text-xs text-text-secondary">
            {t('feedback.imageFormats')} ({t('feedback.maxFiles', { count: 5 })})
          </p>
        </div>

        {/* Screenshot Previews */}
        {screenshots.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mt-3">
            {screenshots.map((file, index) => (
              <div key={index} className="relative group">
                <div className="aspect-video bg-surface border border-border rounded-lg overflow-hidden">
                  <img
                    src={URL.createObjectURL(file)}
                    alt={`Screenshot ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                </div>
                <button
                  onClick={() => removeScreenshot(index)}
                  className="absolute top-2 right-2 p-1 bg-red-500 hover:bg-red-600 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <X className="w-3 h-3" />
                </button>
                <div className="mt-1 text-xs text-text-secondary truncate">
                  {file.name}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* System Information Preview */}
      <div className="space-y-3">
        <label className="block text-sm font-medium text-text-primary">
          {t('feedback.systemInfo')} ({t('feedback.autoIncluded')})
        </label>
        <div className="p-4 bg-surface/50 rounded-lg border border-border space-y-2">
          <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
            <div>
              <span className="text-text-secondary">{t('feedback.systemInfo.version')}:</span>
              <span className="ml-2 text-text-primary font-mono">{systemInfo.appVersion}</span>
            </div>
            <div>
              <span className="text-text-secondary">{t('feedback.systemInfo.platform')}:</span>
              <span className="ml-2 text-text-primary font-mono">{systemInfo.platform}</span>
            </div>
            <div className="col-span-2">
              <span className="text-text-secondary">{t('feedback.systemInfo.browser')}:</span>
              <span className="ml-2 text-text-primary font-mono text-[10px] break-all">
                {systemInfo.userAgent}
              </span>
            </div>
            <div>
              <span className="text-text-secondary">{t('feedback.systemInfo.language')}:</span>
              <span className="ml-2 text-text-primary font-mono">{systemInfo.language}</span>
            </div>
            <div>
              <span className="text-text-secondary">{t('feedback.systemInfo.screen')}:</span>
              <span className="ml-2 text-text-primary font-mono">{systemInfo.screenResolution}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Submit Buttons */}
      <div className="space-y-3 pt-4 border-t border-border">
        <div className="flex flex-col sm:flex-row gap-3">
          <Button
            onClick={handleSubmit}
            variant="default"
            className="flex-1 gap-2"
            disabled={submitSuccess}
          >
            <Github className="w-4 h-4" />
            {t('feedback.submitViaGitHub')}
            <ExternalLink className="w-3 h-3" />
          </Button>
          <Button
            variant="outline"
            className="flex-1 gap-2"
            asChild
            disabled={submitSuccess}
          >
            <a href={generateEmailURL()}>
              <Mail className="w-4 h-4" />
              {t('feedback.submitViaEmail')}
            </a>
          </Button>
        </div>
        <p className="text-xs text-text-secondary text-center">
          {t('feedback.submitNote')}
        </p>
      </div>
    </div>
  )
}
