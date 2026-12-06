import React, { useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import { colors, typography } from '../theme/palette';
import { AccessibleText as Text } from './AccessibleText';
import { useAccessibility } from '../contexts/AccessibilityContext';

export function MemoraBrand({ inverse = false, animateMarkOnPress = false, onNameLayout }: {
  inverse?: boolean;
  animateMarkOnPress?: boolean;
  onNameLayout?: (layout: { x: number; width: number }) => void;
}) {
  const { highContrast } = useAccessibility();
  const reducedMotion = useReducedMotion();
  const bounce = useRef(new Animated.Value(0)).current;
  const hop = bounce.interpolate({ inputRange: [0, 1], outputRange: [0, -8] });
  const scale = bounce.interpolate({ inputRange: [0, 1], outputRange: [1, 1.18] });
  const playBounce = () => {
    if (reducedMotion) return;
    bounce.setValue(0);
    Animated.sequence([
      Animated.timing(bounce, { toValue: 1, duration: 140, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.spring(bounce, { toValue: 0, speed: 20, bounciness: 14, useNativeDriver: true }),
    ]).start();
  };
  const mark = (
    <Animated.View
      style={[
        styles.mark,
        inverse && !highContrast && styles.inverseMark,
        highContrast && styles.contrast,
        animateMarkOnPress && { transform: [{ rotate: '-9deg' }, { translateY: hop }, { scale }] },
      ]}
      accessible={false}
      importantForAccessibility={animateMarkOnPress ? 'no' : 'no-hide-descendants'}
      aria-hidden
      pointerEvents="none"
    >
      <Svg width={26} height={26} viewBox="0 0 32 32">
        <Path d="M16 3.5c-5.2 0-9.4 4-9.4 9.1 0 6.3 9.4 14.7 9.4 14.7s9.4-8.4 9.4-14.7c0-5.1-4.2-9.1-9.4-9.1Z" stroke={inverse && !highContrast ? colors.ink : '#FFF'} strokeWidth={2} fill="none" />
        <Circle cx={16} cy={12.5} r={3.1} fill={inverse && !highContrast ? colors.ink : '#FFF'} />
      </Svg>
    </Animated.View>
  );
  return (
    <View style={styles.brand}>
      {animateMarkOnPress ? <Pressable onPress={playBounce} accessibilityRole="button" accessibilityLabel="Logo do Memora" accessibilityHint="Toque para animar o ícone.">{mark}</Pressable> : mark}
      <Text onLayout={(event) => onNameLayout?.({ x: event.nativeEvent.layout.x, width: event.nativeEvent.layout.width })} style={[styles.name, inverse && !highContrast && styles.inverseName]}>Memora</Text>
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
