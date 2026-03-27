import { Platform } from 'react-native';

export const lightColors = {
  bg: '#FFFFFF',
  surface: '#FFFFFF',
  textPrimary: '#121212',
  textSecondary: '#6F737A',
  line: '#E5E7EB',
  accent: '#121212',
  muted: '#F5F6F8',
  glassLight: 'rgba(255, 255, 255, 0.72)',
  glassDark: 'rgba(16, 16, 16, 0.74)',
  glassBorder: 'rgba(18, 18, 18, 0.14)',
  glassTextOnDark: '#FFFFFF'
} as const;

export const darkColors = {
  bg: '#0F1110',
  surface: '#171A18',
  textPrimary: '#F4F3EE',
  textSecondary: '#A3A8A2',
  line: '#2A2E2B',
  accent: '#F4F3EE',
  muted: '#1F2321',
  glassLight: 'rgba(255, 255, 255, 0.08)',
  glassDark: 'rgba(255, 255, 255, 0.16)',
  glassBorder: 'rgba(255, 255, 255, 0.22)',
  glassTextOnDark: '#F4F3EE'
} as const;

export const colors = lightColors;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 40,
  xxxxl: 56
} as const;

export const radius = {
  sm: 8,
  md: 14,
  lg: 20,
  xl: 32,
  pill: 999
} as const;

const titleFamily = Platform.select({ ios: 'Didot', android: 'serif', default: 'serif' });

export const typography = {
  title: {
    fontFamily: titleFamily,
    fontSize: 36,
    lineHeight: 42,
    letterSpacing: 0.2
  },
  section: {
    fontSize: 18,
    lineHeight: 25,
    fontWeight: '500' as const,
    letterSpacing: 0.2
  },
  body: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '400' as const
  },
  caption: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '400' as const,
    letterSpacing: 0.9
  }
} as const;
