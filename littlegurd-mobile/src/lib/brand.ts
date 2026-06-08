// LittleGurd Mobile — Brand color palette & design tokens
import { Platform } from 'react-native';

export const Brand = {
  primary: '#ff6b00',       // Orange
  primaryDark: '#e55e00',
  primaryLight: '#fff4d6',
  yellow: '#ffb703',
  yellowSoft: '#fff8e8',
  white: '#ffffff',
  pageBg: '#f8fafc',
  navy: '#0f172a',
  gray: '#64748b',
  grayLight: '#94a3b8',
  border: '#e2e8f0',
  green: '#22c55e',
  greenBg: '#f0fdf4',
  greenBorder: '#bbf7d0',
  red: '#ef4444',
  redBg: '#fef2f2',
  redBorder: '#fecaca',
  amber: '#f59e0b',
  amberBg: '#fffbeb',
  card: '#ffffff',
  cardShadow: 'rgba(0,0,0,0.07)',
} as const;

export const Radius = {
  sm: 10,
  md: 14,
  lg: 20,
  xl: 24,
  full: 999,
} as const;

export const Shadow = {
  card: Platform.select({
    web: { boxShadow: '0 1px 3px rgba(0,0,0,0.06), 0 4px 16px rgba(0,0,0,0.07)' } as any,
    default: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.07,
      shadowRadius: 8,
      elevation: 3,
    },
  })!,
  cardHeavy: Platform.select({
    web: { boxShadow: '0 4px 12px rgba(0,0,0,0.1), 0 12px 32px rgba(0,0,0,0.1)' } as any,
    default: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.12,
      shadowRadius: 16,
      elevation: 6,
    },
  })!,
} as const;
