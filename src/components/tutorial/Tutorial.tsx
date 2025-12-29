import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { AnimatePresence } from 'framer-motion'
import { useAppStore } from '@/store/useAppStore'
import { useNotesStore } from '@/store/useNotesStore'
import { TutorialTooltip } from './TutorialTooltip'
import { createWelcomeProject, TUTORIAL_STEPS } from '@/utils/tutorial'

const STEP_IDS = [
  'welcome',
  'create-project',
  'create-page',
  'add-blocks',
  'format-text',
  'create-variable',
  'explore-settings',
  'finish',
] as const

export function Tutorial() {
  const { t } = useTranslation()
  const { showTutorial, tutorialStep, setShowTutorial, setTutorialStep } = useAppStore()
  const { addProject, addNote, selectProject } = useNotesStore()

  const currentStepId = STEP_IDS[tutorialStep]
  const currentStepConfig = TUTORIAL_STEPS[tutorialStep]
  const totalSteps = STEP_IDS.length

  // Auto-create welcome project on first step
  useEffect(() => {
    if (showTutorial && tutorialStep === 0) {
      // Create welcome project with sample content
      const projectId = createWelcomeProject(addProject, addNote)
      // Auto-select the project
      selectProject(projectId)
    }
  }, [showTutorial, tutorialStep, addProject, addNote, selectProject])

  const handleNext = () => {
    if (tutorialStep === totalSteps - 1) {
      // Finished
      setShowTutorial(false)
      setTutorialStep(0)
    } else {
      setTutorialStep(tutorialStep + 1)
    }
  }

  const handlePrev = () => {
    if (tutorialStep > 0) {
      setTutorialStep(tutorialStep - 1)
    }
  }

  const handleSkip = () => {
    setShowTutorial(false)
    setTutorialStep(0)
  }

  if (!showTutorial) {
    return null
  }

  return (
    <AnimatePresence mode="wait">
      {showTutorial && (
        <TutorialTooltip
          key={currentStepId}
          title={t(`tutorial.steps.${currentStepId}.title`)}
          description={t(`tutorial.steps.${currentStepId}.description`)}
          currentStep={tutorialStep + 1}
          totalSteps={totalSteps}
          position={currentStepConfig.position}
          arrowPosition={currentStepConfig.arrowPosition}
          onNext={handleNext}
          onSkip={handleSkip}
          onPrev={handlePrev}
          showPrev={tutorialStep > 0}
        />
      )}
    </AnimatePresence>
  )
}
