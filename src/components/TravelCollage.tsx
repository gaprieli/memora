import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { AccessibleText as Text } from './AccessibleText';
import { colors } from '../theme/palette';

export function TravelCollage() {
  const [smiling, setSmiling] = useState(false);
  const reducedMotion = useReducedMotion();
  const gaze = useRef(new Animated.Value(0)).current;
  const turn = useRef(new Animated.Value(0)).current;
  const sparkle = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reducedMotion) return;
    const float = Animated.loop(Animated.sequence([
      Animated.timing(sparkle, { toValue: 1, duration: 1500, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(sparkle, { toValue: 0, duration: 1500, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    float.start();
    return () => float.stop();
  }, [reducedMotion, sparkle]);

  const look = (x: number) => {
    const target = Math.max(-5, Math.min(5, (x - 45) / 6));
    if (reducedMotion) gaze.setValue(target);
    else Animated.timing(gaze, { toValue: target, duration: 100, useNativeDriver: true }).start();
  };

  const reactToTap = () => {
    const next = !smiling;
    setSmiling(next);
    if (!reducedMotion) {
      Animated.spring(turn, { toValue: next ? 1 : 0, speed: 18, bounciness: 14, useNativeDriver: true }).start();
    }
  };

  const rotate = turn.interpolate({ inputRange: [0, 1], outputRange: ['11deg', '-10deg'] });
  const lift = turn.interpolate({ inputRange: [0, 1], outputRange: [0, -5] });

  return (
    <View style={styles.scene}>
      <View style={styles.route} pointerEvents="none" aria-hidden />
      <View style={styles.offset} pointerEvents="none" aria-hidden />
      <View style={styles.print} pointerEvents="none" aria-hidden>
        <View style={styles.landscape}>
          <View style={styles.sun} />
          <View style={styles.cloud} />
          <View style={styles.hillBack} />
          <View style={styles.hillFront} />
          <View style={styles.road} />
        </View>
      </View>
      <View style={styles.tape} pointerEvents="none" aria-hidden />
      <Animated.View style={[styles.spark, { transform: [{ translateY: sparkle.interpolate({ inputRange: [0, 1], outputRange: [0, -8] }) }] }]} pointerEvents="none" aria-hidden>
        <Text style={styles.sparkText}>✦</Text>
      </Animated.View>
      <View pointerEvents="none" style={styles.stamp} aria-hidden><Text style={styles.stampText}>✦</Text></View>
      <Animated.View style={[styles.stickerPosition, { transform: [{ translateY: lift }, { rotate }] }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Mudar a expressão do adesivo"
          onPress={reactToTap}
          onPressIn={(event) => look(event.nativeEvent.locationX)}
          onTouchMove={(event) => look(event.nativeEvent.locationX)}
          style={({ pressed }) => [styles.sticker, pressed && styles.stickerPressed]}
        >
          <View style={styles.face} pointerEvents="none" aria-hidden>
            <View style={styles.eyes}>
              {[0, 1].map((eye) => (
                <View key={eye} style={styles.eye}>
                  <Animated.View style={[styles.pupil, { transform: [{ translateX: gaze }] }]} />
                </View>
              ))}
            </View>
            <View style={[styles.mouth, smiling && styles.smile]} />
          </View>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  scene: { width: '100%', maxWidth: 355, height: 184, alignSelf: 'center' },
  offset: { position: 'absolute', top: 21, bottom: 18, left: '11%', right: '14%', backgroundColor: colors.lavender, borderWidth: 1, borderColor: colors.ink, borderRadius: 9, transform: [{ rotate: '8deg' }] },
  print: { position: 'absolute', top: 17, bottom: 15, left: '8%', right: '19%', padding: 7, paddingBottom: 16, backgroundColor: '#FFFCF1', transform: [{ rotate: '-7deg' }], borderWidth: 1, borderColor: colors.ink },
  landscape: { flex: 1, backgroundColor: '#B899F3', overflow: 'hidden' },
  sun: { position: 'absolute', width: 42, height: 42, borderRadius: 21, right: 20, top: 9, backgroundColor: colors.mustard },
  hillBack: { position: 'absolute', backgroundColor: '#7A58B3', width: '79%', height: 88, top: 42, left: '-26%', borderTopRightRadius: 90, transform: [{ rotate: '13deg' }] },
  hillFront: { position: 'absolute', backgroundColor: '#557838', width: '104%', height: 75, top: 53, right: '-33%', borderTopLeftRadius: 90, transform: [{ rotate: '-10deg' }] },
  road: { position: 'absolute', width: '60%', height: 55, left: '15%', top: 70, borderTopWidth: 3, borderColor: '#E1EFAC', borderRadius: 35, borderStyle: 'dashed', transform: [{ rotate: '-14deg' }] },
  tape: { position: 'absolute', top: 10, left: '28%', width: 66, height: 19, backgroundColor: '#F3D884', opacity: 0.93, transform: [{ rotate: '7deg' }] },
  route: { position: 'absolute', left: '2%', right: '1%', top: 50, bottom: 31, borderTopWidth: 2, borderBottomWidth: 2, borderColor: '#BE9CE8', borderStyle: 'dashed', borderRadius: 62, transform: [{ rotate: '-16deg' }] },
  cloud: { position: 'absolute', width: 45, height: 10, borderRadius: 10, backgroundColor: '#EAD8FF', left: 18, top: 22 },
  stamp: { position: 'absolute', left: '3%', bottom: 7, width: 44, height: 43, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.mustard, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.ink, transform: [{ rotate: '-14deg' }] },
  stampText: { color: colors.purple, fontSize: 20 },
  spark: { position: 'absolute', right: '7%', top: 13 },
  sparkText: { color: colors.mustard, fontSize: 31 },
  stickerPosition: { position: 'absolute', right: '3%', bottom: 7 },
  sticker: { width: 90, height: 71, borderWidth: 2, borderColor: colors.ink, borderTopLeftRadius: 38, borderTopRightRadius: 26, borderBottomRightRadius: 35, borderBottomLeftRadius: 24, backgroundColor: colors.lime, alignItems: 'center', justifyContent: 'center' },
  stickerPressed: { transform: [{ scale: 0.95 }] },
  face: { alignItems: 'center', gap: 4 },
  eyes: { flexDirection: 'row', gap: 2 },
  eye: { width: 26, height: 30, borderRadius: 15, borderWidth: 1.5, borderColor: colors.ink, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  pupil: { width: 11, height: 13, borderRadius: 6, backgroundColor: colors.ink },
  mouth: { width: 12, height: 4, borderBottomWidth: 2, borderBottomColor: colors.ink },
  smile: { height: 8, borderBottomLeftRadius: 7, borderBottomRightRadius: 7, borderWidth: 2, borderTopWidth: 0, borderColor: colors.ink },
});
