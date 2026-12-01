export const colors = {
  paper: '#F4F6F5', paperLight: '#FFFFFF', paperDark: '#E2EBE7', ink: '#152C39',
  inkSoft: '#485F6A', moss: '#06655C', mossDark: '#07544D', sage: '#B8E1D2',
  terracotta: '#9A442B', wine: '#8B3F49', mustard: '#EBC270', antiqueGold: '#76501D',
  petrol: '#224D60', danger: '#A72F41', success: '#21663F', line: '#CCD8D5',
  white: '#FFFFFF', overlay: 'rgba(21, 44, 57, 0.48)',
} as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 18, xl: 24, xxl: 32 } as const;
export const typography = { body: 'sans-serif', editorial: 'System', handwritten: 'cursive' } as const;
export const shadows = {
  paper: {
    shadowColor: colors.ink,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.14,
    shadowRadius: 6,
    elevation: 3,
  },
} as const;
