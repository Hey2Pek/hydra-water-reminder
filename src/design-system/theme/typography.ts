import { Platform } from 'react-native';

export const typography = {
  // Using standard system fonts if custom ones aren't loaded,
  // but architected to support 'Inter' or 'Outfit' later.
  family: {
    primary: Platform.OS === 'ios' ? 'San Francisco' : 'Roboto',
    heading: Platform.OS === 'ios' ? 'San Francisco' : 'Roboto',
  },
  sizes: {
    display: 48,
    progressValue: 58,
    tabLabel: 11,
    h1: 32,
    h2: 24,
    h3: 20,
    body: 16,
    caption: 13,
  },
  weights: {
    regular: '400',
    medium: '500',
    semiBold: '600',
    bold: '700',
  }
} as const;
