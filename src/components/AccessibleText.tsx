import React from 'react';
import { Text as NativeText, StyleSheet, type TextProps, type TextStyle } from 'react-native';
import { useAccessibility } from '../contexts/AccessibilityContext';

function isLightColor(color: unknown) {
  if (typeof color !== 'string') return false;
  const value = color.toLowerCase().replace(/\s/g, '');
  return ['#fff', '#ffffff', 'white', '#fffbf2', '#f1e7d3'].includes(value);
}
export function AccessibleText({ style, ...props }: TextProps) {
  const { largeText, highContrast } = useAccessibility();
  const flat = StyleSheet.flatten(style) as TextStyle | undefined;
  const adjusted: TextStyle = {
    ...(largeText && typeof flat?.fontSize === 'number' ? { fontSize: Math.round(flat.fontSize * 1.22) } : {}),
    ...(largeText && typeof flat?.lineHeight === 'number' ? { lineHeight: Math.round(flat.lineHeight * 1.22) } : {}),
    ...(largeText && typeof flat?.letterSpacing === 'number' ? { letterSpacing: flat.letterSpacing * 1.08 } : {}),
    ...(highContrast ? { color: isLightColor(flat?.color) ? '#FFFFFF' : '#111111' } : {}),
  };
  return <NativeText {...props} style={[style, adjusted]}>{props.children}</NativeText>;
}
