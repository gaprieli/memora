import React, { useState } from 'react';
import { TextInput as NativeTextInput, StyleSheet, type TextInputProps, type TextStyle } from 'react-native';
import { useAccessibility } from '../contexts/AccessibilityContext';

export function AccessibleTextInput({ style, placeholderTextColor, onFocus, onBlur, ...props }: TextInputProps) {
  const { largeText, highContrast, highlightFocus } = useAccessibility();
  const [focused, setFocused] = useState(false);
  const flat = StyleSheet.flatten(style);
  const adjusted: TextStyle = {
    ...(largeText && typeof flat?.fontSize === 'number' ? { fontSize: Math.round(flat.fontSize * 1.22) } : {}),
    ...(largeText && typeof flat?.lineHeight === 'number' ? { lineHeight: Math.round(flat.lineHeight * 1.22) } : {}),
    ...(highContrast ? { color: '#000000', backgroundColor: '#FFFFFF', borderColor: '#000000' } : {}),
  };
  const focusStyle: TextStyle | undefined = highlightFocus && focused
    ? { borderColor: highContrast ? '#000000' : '#354B26', borderWidth: 3, borderBottomWidth: 3 }
    : undefined;
  return <NativeTextInput {...props} onFocus={(event) => { setFocused(true); onFocus?.(event); }} onBlur={(event) => { setFocused(false); onBlur?.(event); }} placeholderTextColor={highContrast ? '#333333' : placeholderTextColor} style={[style, adjusted, focusStyle]} />;
}
