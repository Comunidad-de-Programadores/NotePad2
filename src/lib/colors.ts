/**
 * Color constants for text and background formatting (HU-023)
 * Following Notion's color palette approach
 */

export interface ColorOption {
  id: string
  name: string
  textLight: string
  textDark: string
  bgLight: string
  bgDark: string
}

export const TEXT_COLORS: ColorOption[] = [
  {
    id: 'default',
    name: 'Default',
    textLight: 'inherit',
    textDark: 'inherit',
    bgLight: 'transparent',
    bgDark: 'transparent',
  },
  {
    id: 'gray',
    name: 'Gray',
    textLight: '#6B6B6B',
    textDark: '#9B9B9B',
    bgLight: 'rgba(107, 107, 107, 0.1)',
    bgDark: 'rgba(155, 155, 155, 0.1)',
  },
  {
    id: 'brown',
    name: 'Brown',
    textLight: '#9F6B53',
    textDark: '#C9A386',
    bgLight: 'rgba(159, 107, 83, 0.1)',
    bgDark: 'rgba(201, 163, 134, 0.1)',
  },
  {
    id: 'orange',
    name: 'Orange',
    textLight: '#D9730D',
    textDark: '#FFA344',
    bgLight: 'rgba(217, 115, 13, 0.1)',
    bgDark: 'rgba(255, 163, 68, 0.1)',
  },
  {
    id: 'yellow',
    name: 'Yellow',
    textLight: '#CB912F',
    textDark: '#FFD666',
    bgLight: 'rgba(203, 145, 47, 0.1)',
    bgDark: 'rgba(255, 214, 102, 0.1)',
  },
  {
    id: 'green',
    name: 'Green',
    textLight: '#448361',
    textDark: '#6FBFA8',
    bgLight: 'rgba(68, 131, 97, 0.1)',
    bgDark: 'rgba(111, 191, 168, 0.1)',
  },
  {
    id: 'blue',
    name: 'Blue',
    textLight: '#337EA9',
    textDark: '#67B5E8',
    bgLight: 'rgba(51, 126, 169, 0.1)',
    bgDark: 'rgba(103, 181, 232, 0.1)',
  },
  {
    id: 'purple',
    name: 'Purple',
    textLight: '#9065B0',
    textDark: '#B896D6',
    bgLight: 'rgba(144, 101, 176, 0.1)',
    bgDark: 'rgba(184, 150, 214, 0.1)',
  },
  {
    id: 'pink',
    name: 'Pink',
    textLight: '#C14C8A',
    textDark: '#E985BC',
    bgLight: 'rgba(193, 76, 138, 0.1)',
    bgDark: 'rgba(233, 133, 188, 0.1)',
  },
  {
    id: 'red',
    name: 'Red',
    textLight: '#D44C47',
    textDark: '#FF7C78',
    bgLight: 'rgba(212, 76, 71, 0.1)',
    bgDark: 'rgba(255, 124, 120, 0.1)',
  },
]

/**
 * Get the appropriate color value based on theme and type
 */
export function getColorValue(
  colorId: string,
  type: 'text' | 'background',
  isDark: boolean
): string {
  const color = TEXT_COLORS.find((c) => c.id === colorId)
  if (!color) return 'inherit'

  if (type === 'text') {
    return isDark ? color.textDark : color.textLight
  } else {
    return isDark ? color.bgDark : color.bgLight
  }
}
