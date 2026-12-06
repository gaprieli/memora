import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import { AccessibleText as Text } from './AccessibleText';
import { colors } from '../theme/palette';

export function TravelCollage({ passwordVisible = false, focusedField = null, fieldDirection = 'below', compact = false, reaction = null, cursorPosition = 0 }: {
  passwordVisible?: boolean;
  focusedField?: 'email' | 'password' | null;
  fieldDirection?: 'right' | 'below';
  compact?: boolean;
  reaction?: 'success' | 'error' | null;
  cursorPosition?: number;
}) {
  const reducedMotion = useReducedMotion();
  const gaze = useRef(new Animated.Value(0)).current;
  const gazeY = useRef(new Animated.Value(0)).current;
  const turn = useRef(new Animated.Value(0)).current;
  const blink = useRef(new Animated.Value(0)).current;
  const reactionMotion = useRef(new Animated.Value(0)).current;
  const shake = useRef(new Animated.Value(0)).current;
  const sparkle = useRef(new Animated.Value(0)).current;
  const handsUp = useRef(new Animated.Value(passwordVisible ? 1 : 0)).current;

  useEffect(() => {
    if (reducedMotion || compact) return;
    const float = Animated.loop(Animated.sequence([
      Animated.timing(sparkle, { toValue: 1, duration: 1500, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(sparkle, { toValue: 0, duration: 1500, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    float.start();
    return () => float.stop();
  }, [compact, reducedMotion, sparkle]);

  useEffect(() => {
    const target = passwordVisible ? 1 : 0;
    const gazeTarget = passwordVisible
      ? -5
      : focusedField
        ? fieldDirection === 'right' ? 5 : Math.max(-5, Math.min(5, -5 + cursorPosition * 0.45))
        : 0;
    const gazeYTarget = focusedField && !passwordVisible
      ? fieldDirection === 'below' ? 4 : focusedField === 'email' ? -1 : 1
      : 0;
    if (reducedMotion) {
      handsUp.setValue(target);
      gaze.setValue(gazeTarget);
      gazeY.setValue(gazeYTarget);
      return;
    }
    Animated.spring(handsUp, { toValue: target, speed: 22, bounciness: 8, useNativeDriver: true }).start();
    Animated.timing(gaze, { toValue: gazeTarget, duration: 100, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
    Animated.timing(gazeY, { toValue: gazeYTarget, duration: 220, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
  }, [cursorPosition, fieldDirection, focusedField, gaze, gazeY, handsUp, passwordVisible, reducedMotion]);

  useEffect(() => {
    if (!reaction || reducedMotion) return;
    const animation = reaction === 'success'
      ? Animated.sequence([
        Animated.timing(reactionMotion, { toValue: 1, duration: 150, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(reactionMotion, { toValue: 0, duration: 180, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(reactionMotion, { toValue: 1, duration: 130, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(reactionMotion, { toValue: 0, duration: 170, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ])
      : Animated.sequence([
        Animated.timing(shake, { toValue: -4, duration: 45, useNativeDriver: true }),
        Animated.timing(shake, { toValue: 4, duration: 70, useNativeDriver: true }),
        Animated.timing(shake, { toValue: -3, duration: 60, useNativeDriver: true }),
        Animated.timing(shake, { toValue: 0, duration: 70, useNativeDriver: true }),
      ]);
    animation.start();
    return () => animation.stop();
  }, [reaction, reactionMotion, reducedMotion, shake]);

  const look = (x: number) => {
    const target = Math.max(-5, Math.min(5, (x - 45) / 6));
    if (reducedMotion) gaze.setValue(target);
    else Animated.timing(gaze, { toValue: target, duration: 100, useNativeDriver: true }).start();
  };

  const reactToTap = () => {
    if (reducedMotion) return;
    Animated.sequence([
      Animated.spring(turn, { toValue: 1, speed: 20, bounciness: 8, useNativeDriver: true }),
      Animated.spring(turn, { toValue: 0, speed: 20, bounciness: 8, useNativeDriver: true }),
    ]).start();
    Animated.sequence([
      Animated.timing(blink, { toValue: 1, duration: 75, useNativeDriver: true }),
      Animated.timing(blink, { toValue: 0, duration: 125, useNativeDriver: true }),
    ]).start();
  };

  const lift = turn.interpolate({ inputRange: [0, 1], outputRange: [0, -5] });
  const blinkScale = blink.interpolate({ inputRange: [0, 1], outputRange: [1, .08] });
  const cheerLift = reactionMotion.interpolate({ inputRange: [0, 1], outputRange: [0, -7] });
  const cheerTilt = reactionMotion.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-6deg'] });
  const handOffset = handsUp.interpolate({ inputRange: [0, 1], outputRange: [52, 0] });
  const handOpacity = handsUp.interpolate({ inputRange: [0, .35, 1], outputRange: [0, .75, 1] });

  return (
    <View style={[styles.scene, compact && styles.compactScene]}>
      {!compact ? (
        <>
          <View style={styles.route} pointerEvents="none" aria-hidden />
          <View style={styles.offset} pointerEvents="none" aria-hidden />
          <View style={styles.print} pointerEvents="none" aria-hidden>
            <View style={styles.landscape}>
              <View style={styles.sun} />
              <View style={styles.cloud} />
              <View style={styles.hillBack} />
              <View style={styles.hillFront} />
            </View>
          </View>
          <View style={styles.tape} pointerEvents="none" aria-hidden />
          <Animated.View style={[styles.spark, { transform: [{ translateY: sparkle.interpolate({ inputRange: [0, 1], outputRange: [0, -8] }) }] }]} pointerEvents="none" aria-hidden>
            <Text style={styles.sparkText}>✦</Text>
          </Animated.View>
          <View pointerEvents="none" style={styles.stamp} aria-hidden><Text style={styles.stampText}>✦</Text></View>
        </>
      ) : null}
      <Animated.View style={[styles.stickerPosition, compact && styles.compactStickerPosition, { transform: [{ translateY: lift }, { translateY: cheerLift }, { translateX: shake }, { rotate: cheerTilt }] }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Balãozinho de lembrança do Memora. Toque para mudar a expressão."
          onPress={reactToTap}
          onPressIn={(event) => look(event.nativeEvent.locationX)}
          onTouchMove={(event) => look(event.nativeEvent.locationX)}
          style={({ pressed }) => [styles.sticker, compact && styles.compactSticker, pressed && styles.stickerPressed]}
        >
          <Svg width={compact ? 96 : 90} height={compact ? 96 : 90} viewBox="0 0 100 100" style={[styles.bubble, compact && styles.compactBubble]} pointerEvents="none" aria-hidden>
            <Path d="M27 74A17 17 0 0 1 10 57A17 17 0 0 1 19 35A17 17 0 0 1 42 19A17 17 0 0 1 65 19A17 17 0 0 1 88 35A17 17 0 0 1 90 59A17 17 0 0 1 73 76A17 17 0 0 1 50 82A17 17 0 0 1 27 74Z" fill={colors.white} stroke={colors.ink} strokeWidth={2.2} strokeLinejoin="round" />
            <Circle cx={21} cy={81} r={3.5} fill={colors.white} stroke={colors.ink} strokeWidth={1.6} />
            <Circle cx={13} cy={89} r={1.7} fill={colors.white} stroke={colors.ink} strokeWidth={1.2} />
          </Svg>
          <View style={styles.face} pointerEvents="none" aria-hidden>
            <View style={styles.eyes}>
              {[0, 1].map((eye) => (
                <Animated.View key={eye} style={[styles.eye, { transform: [{ scaleY: blinkScale }] }]}>
                  <Animated.View style={[styles.pupil, { transform: [{ translateX: gaze }, { translateY: gazeY }] }]} />
                </Animated.View>
              ))}
            </View>
            {[0, 1].map((hand) => (
              <Animated.View
                key={hand}
                style={[
                  styles.hand,
                  hand === 0 ? styles.leftHand : styles.rightHand,
                  { opacity: handOpacity, transform: [{ translateY: handOffset }, { rotate: hand === 0 ? '12deg' : '-12deg' }, { scaleX: hand === 0 ? -1 : 1 }] },
                ]}
                pointerEvents="none"
                aria-hidden
              >
                <Svg width={50} height={52} viewBox="0 0 48 52">
                  <Path d="M8 28V17a3 3 0 0 1 6 0v7V10a3 3 0 0 1 6 0v14V7a3 3 0 0 1 6 0v17V9a3 3 0 0 1 6 0v18l4-4a3 3 0 0 1 5 3l-6 15a10 10 0 0 1-9 7h-5A13 13 0 0 1 8 35v-7" fill={colors.white} stroke={colors.ink} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
                </Svg>
              </Animated.View>
            ))}
            <Svg width={20} height={12} viewBox="0 0 20 12" style={styles.mouth} pointerEvents="none" aria-hidden>
              <Path
                d={reaction === 'error' ? 'M2 10Q10 2 18 10' : 'M2 2Q10 10 18 2'}
                fill="none"
                stroke={colors.ink}
                strokeWidth={2.2}
                strokeLinecap="round"
              />
            </Svg>
          </View>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  scene: { width: '100%', maxWidth: 355, height: 184, alignSelf: 'center' },
  compactScene: { width: 92, height: 96, alignSelf: 'auto', transform: [{ translateX: -5 }] },
  offset: { position: 'absolute', top: 21, bottom: 18, left: '11%', right: '14%', backgroundColor: colors.lavender, borderWidth: 1, borderColor: colors.ink, borderRadius: 9, transform: [{ rotate: '8deg' }] },
  print: { position: 'absolute', top: 17, bottom: 15, left: '8%', right: '19%', padding: 7, paddingBottom: 16, backgroundColor: '#FFFCF1', transform: [{ rotate: '-7deg' }], borderWidth: 1, borderColor: colors.ink },
  landscape: { flex: 1, backgroundColor: '#B899F3', overflow: 'hidden' },
  sun: { position: 'absolute', width: 42, height: 42, borderRadius: 21, right: 20, top: 9, backgroundColor: colors.mustard },
  hillBack: { position: 'absolute', backgroundColor: '#7A58B3', width: '79%', height: 88, top: 42, left: '-26%', borderTopRightRadius: 90, transform: [{ rotate: '13deg' }] },
  hillFront: { position: 'absolute', backgroundColor: '#557838', width: '104%', height: 75, top: 53, right: '-33%', borderTopLeftRadius: 90, transform: [{ rotate: '-10deg' }] },
  tape: { position: 'absolute', top: 10, left: '28%', width: 66, height: 19, backgroundColor: '#F3D884', opacity: 0.93, transform: [{ rotate: '7deg' }] },
  route: { position: 'absolute', left: '2%', right: '1%', top: 50, bottom: 31, borderTopWidth: 2, borderBottomWidth: 2, borderColor: '#BE9CE8', borderStyle: 'dashed', borderRadius: 62, transform: [{ rotate: '-16deg' }] },
  cloud: { position: 'absolute', width: 45, height: 10, borderRadius: 10, backgroundColor: '#EAD8FF', left: 18, top: 22 },
  stamp: { position: 'absolute', left: '3%', bottom: 7, width: 44, height: 43, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.mustard, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.ink, transform: [{ rotate: '-14deg' }] },
  stampText: { color: colors.purple, fontSize: 20 },
  spark: { position: 'absolute', right: '7%', top: 13 },
  sparkText: { color: colors.mustard, fontSize: 31 },
  stickerPosition: { position: 'absolute', right: '3%', bottom: 7 },
  compactStickerPosition: { right: 0, bottom: 0 },
  sticker: { width: 90, height: 90, alignItems: 'center', justifyContent: 'center' },
  compactSticker: { width: 92, height: 96 },
  bubble: { position: 'absolute', left: 0, top: 0 },
  compactBubble: { left: -2 },
  stickerPressed: { transform: [{ scale: 0.95 }] },
  face: { alignItems: 'center', gap: 4, position: 'relative' },
  eyes: { flexDirection: 'row', gap: 2 },
  eye: { width: 26, height: 30, borderRadius: 15, borderWidth: 1.5, borderColor: colors.ink, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  pupil: { width: 11, height: 13, borderRadius: 6, backgroundColor: colors.ink },
  hand: { position: 'absolute', top: -12, width: 50, height: 52, zIndex: 1 },
  leftHand: { left: -9 },
  rightHand: { right: -9 },
  mouth: { marginTop: 1 },
});
