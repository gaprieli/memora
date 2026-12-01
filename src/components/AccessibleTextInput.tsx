import React from 'react';
import { TextInput as NativeTextInput, StyleSheet, type TextInputProps, type TextStyle } from 'react-native';
import { useAccessibility } from '../contexts/AccessibilityContext';

export function AccessibleTextInput({ style, placeholderTextColor, ...props }: TextInputProps) {
  const { largeText, highContrast } = useAccessibility();
  const flat = StyleSheet.flatten(style);
  const adjusted: TextStyle = {
    ...(largeText && typeof flat?.fontSize === 'number' ? { fontSize: Math.round(flat.fontSize * 1.22) } : {}),
    ...(largeText && typeof flat?.lineHeight === 'number' ? { lineHeight: Math.round(flat.lineHeight * 1.22) } : {}),
    ...(highContrast ? { color: '#000000', backgroundColor: '#FFFFFF', borderColor: '#000000' } : {}),
  };
  return <NativeTextInput {...props} placeholderTextColor={highContrast ? '#333333' : placeholderTextColor} style={[style, adjusted]} />;
}
