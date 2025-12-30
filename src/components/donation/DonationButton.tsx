import { useEffect, useState } from 'react'
import { Heart } from 'lucide-react'
import { useAppStore } from '@/store/useAppStore'
import { cn } from '@/lib/utils'

/**
 * HU-039: Botón de Donación
 * Discrete donation button in bottom right corner with glassmorphism design
 */
export function DonationButton() {
  const { donation, setShowDonationModal } = useAppStore()
  const [shouldPulse, setShouldPulse] = useState(false)

  // Pulse animation every 30 seconds
  useEffect(() => {
    // ✅ Set to track all active timeouts
    const activeTimeouts = new Set<NodeJS.Timeout>()

    const interval = setInterval(() => {
      setShouldPulse(true)

      const timeout = setTimeout(() => {
        setShouldPulse(false)
        activeTimeouts.delete(timeout) // ✅ Remove when done
      }, 2000) // Pulse for 2 seconds

      activeTimeouts.add(timeout) // ✅ Track timeout
    }, 30000) // Every 30 seconds

    // ✅ Cleanup all timers on unmount
    return () => {
      clearInterval(interval)
      activeTimeouts.forEach(timeout => clearTimeout(timeout))
      activeTimeouts.clear()
    }
  }, [])

  // Don't render if user has hidden the button
  if (!donation.showDonationButton) {
    return null
  }

  return (
    <button
      onClick={() => setShowDonationModal(true)}
      className={cn(
        'fixed bottom-6 right-6 z-40',
        'w-12 h-12 sm:w-10 sm:h-10', // 48px on mobile, 40px on desktop
        'flex items-center justify-center',
        'rounded-full',
        'bg-gradient-to-br from-white/10 to-white/5',
        'dark:from-white/5 dark:to-white/[0.02]',
        'backdrop-blur-md',
        'border border-white/10 dark:border-white/5',
        'shadow-lg shadow-black/5',
        'hover:scale-110 hover:shadow-xl hover:shadow-black/10',
        'active:scale-95',
        'transition-all duration-300 ease-out',
        'group',
        shouldPulse && 'animate-pulse-subtle'
      )}
      aria-label="Apoyar"
      title="Apoyar el desarrollo"
    >
      <Heart
        className={cn(
          'w-5 h-5 text-red-500',
          'group-hover:text-red-400',
          'transition-colors duration-200'
        )}
        fill="currentColor"
      />
    </button>
  )
}
