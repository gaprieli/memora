import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import { colors } from '../theme/palette';

export function PasswordEye({ visible, onPress }: { visible: boolean; onPress: () => void }) {
  const reducedMotion = useReducedMotion();
  const openness = useRef(new Animated.Value(visible ? 1 : 0)).current;

  useEffect(() => {
    const target = visible ? 1 : 0;
    if (reducedMotion) {
      openness.setValue(target);
      return;
    }
    const animation = Animated.timing(openness, {
      toValue: target, duration: 230, easing: Easing.inOut(Easing.cubic), useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [openness, reducedMotion, visible]);

  const closedOpacity = openness.interpolate({ inputRange: [0, 0.4, 1], outputRange: [1, 0, 0] });
  const openOpacity = openness.interpolate({ inputRange: [0, 0.25, 1], outputRange: [0, 0.8, 1] });
  const scaleY = openness.interpolate({ inputRange: [0, 1], outputRange: [0.06, 1] });

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={visible ? 'Ocultar senha' : 'Mostrar senha'}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <View style={styles.icon} pointerEvents="none" aria-hidden>
        <Animated.View style={[styles.layer, { opacity: openOpacity, transform: [{ scaleY }] }]}>
          <Svg width={24} height={24} viewBox="0 0 24 24">
            <Path d="M2.5 12c2.2-3.8 5.5-6 9.5-6s7.3 2.2 9.5 6c-2.2 3.8-5.5 6-9.5 6s-7.3-2.2-9.5-6Z" fill="none" stroke={colors.ink} strokeWidth={1.7} />
            <Circle cx={12} cy={12} r={2.6} fill={colors.ink} />
          </Svg>
        </Animated.View>
        <Animated.View style={[styles.layer, { opacity: closedOpacity }]}>
          <Svg width={24} height={24} viewBox="0 0 24 24">
            <Path d="M3.5 10c4.2 5.1 12.8 5.1 17 0M6.8 12.7l-2 2.8M12 14v3M17.2 12.7l2 2.8" fill="none" stroke={colors.ink} strokeWidth={1.7} strokeLinecap="round" />
          </Svg>
        </Animated.View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { width: 50, height: 50, backgroundColor: colors.lavender, borderRadius: 12, borderWidth: 1, borderColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  pressed: { backgroundColor: colors.lime },
  icon: { width: 24, height: 24 },
  layer: { ...StyleSheet.absoluteFill },
});
