import React, { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { AccessibleText as Text } from './AccessibleText';
import { useAccessibility } from '../contexts/AccessibilityContext';
import { colors, typography } from '../theme/palette';

const neutral = { x: 0, y: 0 };
const outline = '#30204D';
const mascotId = 'memora-login-mascot';

export function TravelPostcard() {
  const { highContrast } = useAccessibility();
  const [look, setLook] = useState(neutral);
  const [sunglasses, setSunglasses] = useState(false);

  useEffect(() => {
    if (Platform.OS !== 'web' || sunglasses || highContrast) return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    const follow = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || reducedMotion.matches) return;
      const bounds = document.getElementById(mascotId)?.getBoundingClientRect();
      if (!bounds) return;
      const x = event.clientX - (bounds.left + bounds.width / 2);
      const y = event.clientY - (bounds.top + bounds.height * 0.54);
      const distance = Math.max(Math.hypot(x, y), 65);
      setLook({ x: Math.round(x / distance * 6), y: Math.round(y / distance * 5) });
    };
    const reset = () => setLook(neutral);
    window.addEventListener('pointermove', follow, { passive: true });
    window.addEventListener('blur', reset);
    document.documentElement.addEventListener('pointerleave', reset);
    reducedMotion.addEventListener('change', reset);
    return () => {
      window.removeEventListener('pointermove', follow);
      window.removeEventListener('blur', reset);
      document.documentElement.removeEventListener('pointerleave', reset);
      reducedMotion.removeEventListener('change', reset);
    };
  }, [highContrast, sunglasses]);

  if (highContrast) return null;

  return (
    <View style={styles.postcard}>
      <View style={styles.route} pointerEvents="none" aria-hidden>
        <Svg width="100%" height="100%" viewBox="0 0 420 240" preserveAspectRatio="none">
          <Path d="M-10 203C47 136 82 244 140 178S186 50 265 92s93-44 160-68" fill="none" stroke="#7155A5" strokeWidth={2} strokeDasharray="5 8" />
          <Path d="m354 46 24-13-9 24-4-8z" fill="#FFF9E7" stroke={outline} strokeWidth={2} strokeLinejoin="round" />
          <Path d="m365 49 13-16" stroke={outline} strokeWidth={2} />
          <Path d="m54 89 6 12 12 6-12 5-6 12-6-12-12-5 12-6zM364 151l4 8 8 4-8 4-4 8-4-8-8-4 8-4z" fill="#FFF0A8" stroke={outline} strokeWidth={2} strokeLinejoin="round" />
        </Svg>
      </View>
      <View style={styles.tape} pointerEvents="none" aria-hidden />
      <Pressable
        nativeID={mascotId}
        accessibilityRole="button"
        accessibilityLabel={sunglasses ? 'Tirar os óculos da Malu' : 'Colocar óculos na Malu'}
        onPress={() => { setLook(neutral); setSunglasses(!sunglasses); }}
        style={({ pressed }) => [styles.mascot, pressed && styles.pressed]}
      >
        <Svg width="100%" height="100%" viewBox="0 0 220 170" aria-hidden>
          <Ellipse cx={111} cy={151} rx={79} ry={11} fill="#8564BE" opacity={0.3} />
          <Path d="M87 43V28q0-12 12-12h22q12 0 12 12v15" fill="none" stroke={outline} strokeWidth={8} />
          <Path d="M98 22h24" stroke="#FFF0A8" strokeWidth={4} strokeLinecap="round" />
          <Rect x={46} y={132} width={19} height={20} rx={6} fill={outline} />
          <Rect x={155} y={132} width={19} height={20} rx={6} fill={outline} />
          <Rect x={26} y={40} width={168} height={101} rx={25} fill="#FFB899" stroke={outline} strokeWidth={3} />
          <Path d="M47 46v88m124-88v88" stroke="#E28A73" strokeWidth={5} />
          <Circle cx={57} cy={109} r={13} fill="#A9EBCF" stroke={outline} strokeWidth={2} />
          <Path d="M50 113l5-9 4 5 3-3 4 7z" fill={outline} />
          <Path d="m165 103 12 6-6 13-12-6z" fill="#FFF0A8" stroke={outline} strokeWidth={2} strokeLinejoin="round" />
          <Path d="M101 109q9 10 18 0" fill="none" stroke={outline} strokeWidth={3} strokeLinecap="round" />
          {sunglasses ? (
            <G fill={outline}>
              <Rect x={66} y={66} width={42} height={31} rx={10} />
              <Rect x={112} y={66} width={42} height={31} rx={10} />
              <Path d="M104 76h12m-38 7 11-9m36 9 11-9" stroke="#FFDCF0" strokeWidth={3} strokeLinecap="round" />
            </G>
          ) : (
            <G>
              <Circle cx={89} cy={80} r={19} fill="#FFF" stroke={outline} strokeWidth={2} />
              <Circle cx={131} cy={80} r={19} fill="#FFF" stroke={outline} strokeWidth={2} />
              <Circle cx={89 + look.x} cy={81 + look.y} r={8} fill={outline} />
              <Circle cx={131 + look.x} cy={81 + look.y} r={8} fill={outline} />
            </G>
          )}
        </Svg>
      </Pressable>
      <Text style={styles.caption}>{sunglasses ? 'Modo férias ativado!' : 'Oi, eu sou a Malu!'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  postcard: { minHeight: 218, marginTop: 12, paddingVertical: 10, backgroundColor: '#DBC8FA', borderColor: colors.ink, borderWidth: 2, borderRadius: 25, justifyContent: 'center', alignItems: 'center' },
  route: { ...StyleSheet.absoluteFill, overflow: 'hidden', borderRadius: 23 },
  tape: { position: 'absolute', width: 76, height: 21, backgroundColor: '#A9EBCF', borderRadius: 3, left: 26, top: -10, transform: [{ rotate: '-9deg' }] },
  mascot: { width: 220, maxWidth: '90%', height: 160, borderRadius: 24, transform: [{ rotate: '-5deg' }] },
  pressed: { transform: [{ scale: 0.95 }] },
  caption: { color: colors.ink, backgroundColor: '#FFF9E7', borderColor: colors.ink, borderWidth: 1, paddingHorizontal: 13, paddingVertical: 5, borderRadius: 12, fontFamily: typography.editorial, fontSize: 15, fontWeight: '700', transform: [{ rotate: '3deg' }] },
});
