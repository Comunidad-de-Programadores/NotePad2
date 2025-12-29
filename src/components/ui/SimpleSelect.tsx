import React from 'react'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem as BaseSelectItem } from './select'

interface SimpleSelectProps {
  value: string
  onValueChange: (value: string) => void
  children: React.ReactNode
  className?: string
  placeholder?: string
}

export function SimpleSelect({
  value,
  onValueChange,
  children,
  className,
  placeholder,
}: SimpleSelectProps) {
  return (
    <Select value={value} onValueChange={onValueChange}>
      <SelectTrigger className={className}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>{children}</SelectContent>
    </Select>
  )
}

// Re-export SelectItem for convenience
export { BaseSelectItem as SelectItem }
