/**
 * Feature Tour Component
 * HU-106: Interactive Feature Tour
 * Module 24: Enhanced Onboarding
 */

import { useState } from 'react'
import Joyride, { STATUS, EVENTS } from 'react-joyride'
import type { Step, CallBackProps } from 'react-joyride'
import { useAppStore } from '@/store/useAppStore'

export function FeatureTour() {
  const tourActive = useAppStore((state) => state.tourActive);
  const setTourActive = useAppStore((state) => state.setTourActive);
  const [steps] = useState<Step[]>([
    {
      target: '.sidebar',
      content: 'Welcome to BlocNotas2! This is the sidebar where you can see all your projects and pages.',
      disableBeacon: true,
    },
    {
      target: '[data-tour="new-project"]',
      content: 'Click here to create a new project to organize your notes.',
    },
    {
      target: '[data-tour="new-page"]',
      content: 'Create new pages within your projects by clicking this button.',
    },
    {
      target: '.editor-toolbar',
      content: 'Use the toolbar to format your text with bold, italic, headings, and more.',
    },
    {
      target: '[data-tour="slash-command"]',
      content: 'Type "/" in the editor to open the slash command menu for inserting blocks like images, code, and tables.',
    },
    {
      target: '[data-tour="variables"]',
      content: 'Use variables to create reusable text snippets. Click here to manage variables.',
    },
    {
      target: '[data-tour="command-palette"]',
      content: 'Press Cmd/Ctrl+K to open the command palette and quickly access any feature.',
    },
    {
      target: '[data-tour="search"]',
      content: 'Search within your current page using Cmd/Ctrl+F.',
    },
    {
      target: '[data-tour="git-panel"]',
      content: 'If you have Git enabled, you can version control your notes here.',
    },
    {
      target: '[data-tour="export"]',
      content: 'Export your pages to various formats like Markdown, HTML, or PDF.',
    },
  ])

  const handleJoyrideCallback = (data: CallBackProps) => {
    const { status, type } = data
    const finishedStatuses: string[] = [STATUS.FINISHED, STATUS.SKIPPED]

    if (finishedStatuses.includes(status) || type === EVENTS.TOUR_END) {
      setTourActive(false)
      // Mark tour as completed
      localStorage.setItem('tour-completed', 'true')
    }
  }

  return (
    <Joyride
      steps={steps}
      run={tourActive}
      continuous
      showProgress
      showSkipButton
      callback={handleJoyrideCallback}
      styles={{
        options: {
          primaryColor: 'hsl(var(--accent))',
          textColor: 'hsl(var(--text-primary))',
          backgroundColor: 'hsl(var(--surface))',
          arrowColor: 'hsl(var(--surface))',
          zIndex: 10000,
        },
      }}
      locale={{
        back: 'Back',
        close: 'Close',
        last: 'Finish',
        next: 'Next',
        skip: 'Skip Tour',
      }}
    />
  )
}
