/**
 * HU-051: Animation utilities and constants
 * Provides standardized easing curves, durations, and animation variants
 */

// Easing curves según Material Design
export const easingCurves = {
  // Default: Smooth acceleration and deceleration
  default: [0.4, 0.0, 0.2, 1] as const,
  // Entrada: Element entering the screen
  enter: [0.0, 0.0, 0.2, 1] as const,
  // Salida: Element leaving the screen
  exit: [0.4, 0.0, 1, 1] as const,
  // Sharp: Quick and precise
  sharp: [0.4, 0.0, 0.6, 1] as const,
} as const

// Duraciones estándar en milisegundos
export const animationDuration = {
  fast: 150, // hover, focus
  normal: 250, // open/close, move
  slow: 350, // page transitions
} as const

// Check for reduced motion preference
export const prefersReducedMotion = (): boolean => {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

// Get duration based on reduced motion preference
export const getAnimationDuration = (duration: number): number => {
  return prefersReducedMotion() ? 0 : duration
}

// Framer Motion variants para animaciones comunes

// Sidebar slide in/out
export const sidebarVariants = {
  open: {
    x: 0,
    transition: {
      duration: getAnimationDuration(animationDuration.normal) / 1000,
      ease: easingCurves.enter,
    },
  },
  closed: {
    x: -300,
    transition: {
      duration: getAnimationDuration(animationDuration.normal) / 1000,
      ease: easingCurves.exit,
    },
  },
}

// Modal fade + scale
export const modalVariants = {
  hidden: {
    opacity: 0,
    scale: 0.95,
    transition: {
      duration: getAnimationDuration(animationDuration.fast) / 1000,
      ease: easingCurves.exit,
    },
  },
  visible: {
    opacity: 1,
    scale: 1,
    transition: {
      duration: getAnimationDuration(animationDuration.normal) / 1000,
      ease: easingCurves.enter,
    },
  },
}

// Floating menu fade + translate
export const floatingMenuVariants = {
  hidden: {
    opacity: 0,
    y: -10,
    transition: {
      duration: getAnimationDuration(animationDuration.fast) / 1000,
      ease: easingCurves.exit,
    },
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: getAnimationDuration(animationDuration.fast) / 1000,
      ease: easingCurves.enter,
    },
  },
}

// Fade in/out
export const fadeVariants = {
  hidden: {
    opacity: 0,
    transition: {
      duration: getAnimationDuration(animationDuration.fast) / 1000,
      ease: easingCurves.exit,
    },
  },
  visible: {
    opacity: 1,
    transition: {
      duration: getAnimationDuration(animationDuration.fast) / 1000,
      ease: easingCurves.enter,
    },
  },
}

// Slide up (for notifications/toasts)
export const slideUpVariants = {
  hidden: {
    opacity: 0,
    y: 20,
    scale: 0.95,
    transition: {
      duration: getAnimationDuration(animationDuration.fast) / 1000,
      ease: easingCurves.exit,
    },
  },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: getAnimationDuration(animationDuration.normal) / 1000,
      ease: easingCurves.enter,
    },
  },
}

// Scale in/out
export const scaleVariants = {
  hidden: {
    opacity: 0,
    scale: 0,
    transition: {
      duration: getAnimationDuration(animationDuration.fast) / 1000,
      ease: easingCurves.exit,
    },
  },
  visible: {
    opacity: 1,
    scale: 1,
    transition: {
      duration: getAnimationDuration(animationDuration.normal) / 1000,
      ease: easingCurves.enter,
    },
  },
}

// Collapse/Expand
export const collapseVariants = {
  collapsed: {
    height: 0,
    opacity: 0,
    transition: {
      duration: getAnimationDuration(animationDuration.normal) / 1000,
      ease: easingCurves.exit,
    },
  },
  expanded: {
    height: 'auto',
    opacity: 1,
    transition: {
      duration: getAnimationDuration(animationDuration.normal) / 1000,
      ease: easingCurves.enter,
    },
  },
}

// Skeleton pulse animation keyframes (for CSS)
export const skeletonPulseKeyframes = `
  @keyframes skeleton-pulse {
    0%, 100% {
      opacity: 1;
    }
    50% {
      opacity: 0.5;
    }
  }
`

// CSS transition strings
export const cssTransition = {
  fast: `${animationDuration.fast}ms cubic-bezier(${easingCurves.default.join(',')})`,
  normal: `${animationDuration.normal}ms cubic-bezier(${easingCurves.default.join(',')})`,
  slow: `${animationDuration.slow}ms cubic-bezier(${easingCurves.default.join(',')})`,
} as const
