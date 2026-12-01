import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { colors, typography } from '../theme/palette';
import { AccessibleText as Text } from './AccessibleText';
import { useAccessibility } from '../contexts/AccessibilityContext';

export function MemoraBrand() {
  const { highContrast } = useAccessibility();
  return (
    <View style={styles.brand}>
      <View style={[styles.mark, highContrast && styles.contrast]} accessible={false} importantForAccessibility="no-hide-descendants" aria-hidden>
        <Svg width={26} height={26} viewBox="0 0 32 32">
          <Path d="M12 10V7q0-2 2-2h4q2 0 2 2v3" stroke="#FFF" strokeWidth={2.3} fill="none" />
          <Rect x={5} y={10} width={22} height={17} rx={5} stroke="#FFF" strokeWidth={2.3} fill="none" />
          <Path d="M13 19c1.4 2.6 4.6 2.6 6 0" stroke="#FFF" strokeWidth={2} strokeLinecap="round" fill="none" />
          <Circle cx={11} cy={16} r={1.2} fill="#FFF" />
          <Circle cx={21} cy={16} r={1.2} fill="#FFF" />
        </Svg>
      </View>
      <Text style={styles.name}>Memora</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  brand: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  mark: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.mossDark, transform: [{ rotate: '-8deg' }] },
  contrast: { backgroundColor: '#000' },
  name: { color: colors.ink, fontFamily: typography.editorial, fontSize: 30, fontWeight: '900', letterSpacing: -1.5 },
});
