import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { colors, typography } from '../theme/palette';
import { AccessibleText as Text } from './AccessibleText';
import { useAccessibility } from '../contexts/AccessibilityContext';

export function MemoraBrand({ inverse = false }: { inverse?: boolean }) {
  const { highContrast } = useAccessibility();
  return (
    <View style={styles.brand}>
      <View style={[styles.mark, inverse && !highContrast && styles.inverseMark, highContrast && styles.contrast]} accessible={false} importantForAccessibility="no-hide-descendants" aria-hidden>
        <Svg width={26} height={26} viewBox="0 0 32 32">
          <Path d="M16 3.5c-5.2 0-9.4 4-9.4 9.1 0 6.3 9.4 14.7 9.4 14.7s9.4-8.4 9.4-14.7c0-5.1-4.2-9.1-9.4-9.1Z" stroke={inverse && !highContrast ? colors.ink : '#FFF'} strokeWidth={2} fill="none" />
          <Circle cx={16} cy={12.5} r={3.1} fill={inverse && !highContrast ? colors.ink : '#FFF'} />
        </Svg>
      </View>
      <Text style={[styles.name, inverse && !highContrast && styles.inverseName]}>Memora</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  brand: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  mark: { width: 40, height: 40, borderRadius: 10, transform: [{ rotate: '-9deg' }], alignItems: 'center', justifyContent: 'center', backgroundColor: colors.mossDark },
  inverseMark: { backgroundColor: colors.lime },
  inverseName: { color: colors.white },
  contrast: { backgroundColor: '#000' },
  name: { color: colors.ink, fontFamily: typography.editorial, fontSize: 31, fontWeight: '900', letterSpacing: -0.9 },
});
