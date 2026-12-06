import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface AccessibilityValue {
  largeText: boolean;
  highContrast: boolean;
  highlightFocus: boolean;
  simplifiedInterface: boolean;
  setLargeText: (value: boolean) => Promise<void>;
  setHighContrast: (value: boolean) => Promise<void>;
  setHighlightFocus: (value: boolean) => Promise<void>;
  setSimplifiedInterface: (value: boolean) => Promise<void>;
}
const AccessibilityContext = createContext<AccessibilityValue | null>(null);

export function AccessibilityProvider({ children }: React.PropsWithChildren) {
  const [largeText, setLargeTextState] = useState(false);
  const [highContrast, setHighContrastState] = useState(false);
  const [highlightFocus, setHighlightFocusState] = useState(false);
  const [simplifiedInterface, setSimplifiedInterfaceState] = useState(false);
  useEffect(() => {
    let active = true;
    AsyncStorage.multiGet(['memora-large-text', 'memora-high-contrast', 'memora-highlight-focus', 'memora-simplified-interface']).then((items) => {
      if (!active) return;
      setLargeTextState(items[0][1] === '1');
      setHighContrastState(items[1][1] === '1');
      setHighlightFocusState(items[2][1] === '1');
      setSimplifiedInterfaceState(items[3][1] === '1');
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
  const setHighlightFocus = useCallback(async (value: boolean) => {
    setHighlightFocusState(value);
    await AsyncStorage.setItem('memora-highlight-focus', value ? '1' : '0');
  }, []);
  const setSimplifiedInterface = useCallback(async (value: boolean) => {
    setSimplifiedInterfaceState(value);
    await AsyncStorage.setItem('memora-simplified-interface', value ? '1' : '0');
  }, []);
  const value = useMemo(() => ({
    largeText, highContrast, highlightFocus, simplifiedInterface,
    setLargeText, setHighContrast, setHighlightFocus, setSimplifiedInterface,
  }), [largeText, highContrast, highlightFocus, simplifiedInterface, setLargeText, setHighContrast, setHighlightFocus, setSimplifiedInterface]);
  return <AccessibilityContext.Provider value={value}>{children}</AccessibilityContext.Provider>;
}
export function useAccessibility() {
  const value = useContext(AccessibilityContext);
  if (!value) throw new Error('useAccessibility deve ser usado dentro de AccessibilityProvider.');
  return value;
}
