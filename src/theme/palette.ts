export const colors = {
  paper: '#F6F0FF', paperLight: '#FFFFFF', paperDark: '#DEF4E9', ink: '#30204D',
  inkSoft: '#55496B', moss: '#6243AE', mossDark: '#493087', sage: '#A9EBCF',
  terracotta: '#963E60', wine: '#832F69', mustard: '#FFD67E', antiqueGold: '#7D5421',
  petrol: '#24635D', danger: '#A4354B', success: '#21663F', line: '#A89ABB',
  white: '#FFFFFF', overlay: 'rgba(48, 32, 77, 0.48)',
} as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 18, xl: 24, xxl: 32 } as const;
export const typography = { body: 'sans-serif', editorial: 'serif', handwritten: 'cursive' } as const;
export const shadows = {
  paper: {
    shadowColor: colors.ink,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.14,
    shadowRadius: 6,
    elevation: 3,
  },
} as const;
