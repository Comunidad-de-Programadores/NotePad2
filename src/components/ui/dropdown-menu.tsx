import React, { useState, useRef, useEffect } from 'react'

interface DropdownMenuProps {
  children: React.ReactNode
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

export function DropdownMenu({ children, open, onOpenChange }: DropdownMenuProps) {
  const [internalOpen, setInternalOpen] = useState(false)
  const isControlled = open !== undefined
  const isOpen = isControlled ? open : internalOpen
  const setIsOpen = (newOpen: boolean) => {
    if (isControlled) {
      onOpenChange?.(newOpen)
    } else {
      setInternalOpen(newOpen)
    }
  }
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen])

  return (
    <div ref={menuRef} className="relative inline-block">
      {React.Children.map(children, (child) => {
        if (React.isValidElement(child)) {
          if (child.type === DropdownMenuTrigger) {
            return React.cloneElement(child as React.ReactElement<any>, {
              onClick: () => setIsOpen(!isOpen),
            })
          }
          if (child.type === DropdownMenuContent) {
            return isOpen
              ? React.cloneElement(child as React.ReactElement<any>, {
                  onClose: () => setIsOpen(false),
                })
              : null
          }
        }
        return child
      })}
    </div>
  )
}

interface DropdownMenuTriggerProps {
  asChild?: boolean
  children: React.ReactNode
  onClick?: () => void
}

export function DropdownMenuTrigger({
  asChild = false,
  children,
  onClick,
}: DropdownMenuTriggerProps) {
  if (asChild && React.isValidElement(children)) {
    return React.cloneElement(children as React.ReactElement<any>, {
      onClick,
    })
  }

  return <div onClick={onClick}>{children}</div>
}

interface DropdownMenuContentProps {
  children: React.ReactNode
  onClose?: () => void
  align?: 'start' | 'center' | 'end'
  className?: string
}

export function DropdownMenuContent({ children, onClose, align = 'end', className = '' }: DropdownMenuContentProps) {
  const alignmentClass = align === 'start' ? 'left-0' : align === 'center' ? 'left-1/2 -translate-x-1/2' : 'right-0'

  return (
    <div className={`absolute ${alignmentClass} mt-2 w-56 rounded-md shadow-xl bg-surface-secondary border-2 border-border z-50 ${className}`}>
      <div className="py-1" onClick={onClose}>
        {children}
      </div>
    </div>
  )
}

interface DropdownMenuItemProps {
  onClick?: () => void
  className?: string
  children: React.ReactNode
}

export function DropdownMenuItem({ onClick, className = '', children }: DropdownMenuItemProps) {
  return (
    <button
      onClick={onClick}
      className={`w-full text-left px-4 py-2 text-sm text-text-primary hover:bg-accent-light hover:text-accent-text transition-colors flex items-center ${className}`}
    >
      {children}
    </button>
  )
}

export function DropdownMenuSeparator() {
  return <div className="h-px bg-border my-1" />
}

interface DropdownMenuLabelProps {
  children: React.ReactNode
  className?: string
}

export function DropdownMenuLabel({ children, className = '' }: DropdownMenuLabelProps) {
  return (
    <div className={`px-4 py-2 text-xs font-semibold text-text-tertiary ${className}`}>
      {children}
    </div>
  )
}
