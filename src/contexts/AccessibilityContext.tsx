import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface AccessibilityValue {
  largeText: boolean;
  highContrast: boolean;
  setLargeText: (value: boolean) => Promise<void>;
  setHighContrast: (value: boolean) => Promise<void>;
}
const AccessibilityContext = createContext<AccessibilityValue | null>(null);

export function AccessibilityProvider({ children }: React.PropsWithChildren) {
  const [largeText, setLargeTextState] = useState(false);
  const [highContrast, setHighContrastState] = useState(false);
  useEffect(() => {
    let active = true;
    AsyncStorage.multiGet(['memora-large-text', 'memora-high-contrast']).then((items) => {
      if (!active) return;
      setLargeTextState(items[0][1] === '1');
      setHighContrastState(items[1][1] === '1');
    }).catch(() => undefined);
    return () => { active = false; };
  }, []);
  const setLargeText = useCallback(async (value: boolean) => {
    setLargeTextState(value);
    await AsyncStorage.setItem('memora-large-text', value ? '1' : '0');
  }, []);
  const setHighContrast = useCallback(async (value: boolean) => {
    setHighContrastState(value);
    await AsyncStorage.setItem('memora-high-contrast', value ? '1' : '0');
  }, []);
  const value = useMemo(() => ({ largeText, highContrast, setLargeText, setHighContrast }), [largeText, highContrast, setLargeText, setHighContrast]);
  return <AccessibilityContext.Provider value={value}>{children}</AccessibilityContext.Provider>;
}
export function useAccessibility() {
  const value = useContext(AccessibilityContext);
  if (!value) throw new Error('useAccessibility deve ser usado dentro de AccessibilityProvider.');
  return value;
}
