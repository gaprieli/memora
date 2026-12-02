import { Platform } from 'react-native';

export const colors = {
  paper: '#F6F0FF', paperLight: '#FFFCF6', paperDark: '#EAE0F8', ink: '#251738',
  inkSoft: '#574666', moss: '#3C6126', mossDark: '#28441C', sage: '#D8EBBE',
  terracotta: '#91412C', wine: '#743B71', mustard: '#FFD66B', antiqueGold: '#725019',
  petrol: '#494178', danger: '#A72F41', success: '#315E30', line: '#CDBDDF',
  purple: '#4C2784', lavender: '#E4CFFF', lime: '#D4F582',
  white: '#FFFFFF', overlay: 'rgba(37, 23, 56, 0.54)',
} as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 18, xl: 24, xxl: 32 } as const;
export const typography = { body: 'sans-serif', editorial: Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia' }), handwritten: 'cursive' } as const;
export const shadows = {
  paper: {
    shadowColor: colors.ink,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.14,
    shadowRadius: 6,
    elevation: 3,
  },
} as const;
