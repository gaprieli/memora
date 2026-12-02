import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AccessibleText as Text } from './AccessibleText';
import { colors } from '../theme/palette';

export function TravelCollage() {
  const [lookingRight, setLookingRight] = useState(false);
  const [smiling, setSmiling] = useState(false);

  return (
    <View style={styles.scene}>
      <View style={styles.offset} pointerEvents="none" aria-hidden />
      <View style={styles.print} pointerEvents="none" aria-hidden>
        <View style={styles.landscape}>
          <View style={styles.sun} />
          <View style={styles.hillBack} />
          <View style={styles.hillFront} />
          <View style={styles.road} />
        </View>
      </View>
      <View style={styles.tape} pointerEvents="none" aria-hidden />
      <Text style={styles.spark} aria-hidden>✦</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Mudar a expressão do adesivo"
        onPress={() => setSmiling((current) => !current)}
        onPressIn={(event) => setLookingRight(event.nativeEvent.locationX >= 45)}
        onTouchMove={(event) => setLookingRight(event.nativeEvent.locationX >= 45)}
        style={({ pressed }) => [styles.sticker, pressed && styles.stickerPressed]}
      >
        <View style={styles.face} pointerEvents="none" aria-hidden>
          <View style={styles.eyes}>
            {[0, 1].map((eye) => (
              <View key={eye} style={styles.eye}>
                <View style={[styles.pupil, { transform: [{ translateX: lookingRight ? 3 : -3 }] }]} />
              </View>
            ))}
          </View>
          <View style={[styles.mouth, smiling && styles.smile]} />
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  scene: { width: '100%', maxWidth: 320, height: 161, alignSelf: 'center' },
  offset: { position: 'absolute', top: 21, bottom: 18, left: '11%', right: '14%', backgroundColor: colors.lavender, borderRadius: 16, transform: [{ rotate: '8deg' }] },
  print: { position: 'absolute', top: 17, bottom: 15, left: '8%', right: '19%', padding: 7, paddingBottom: 16, backgroundColor: '#FFFCF1', transform: [{ rotate: '-7deg' }], borderWidth: 1, borderColor: colors.ink },
  landscape: { flex: 1, backgroundColor: '#B899F3', overflow: 'hidden' },
  sun: { position: 'absolute', width: 42, height: 42, borderRadius: 21, right: 20, top: 9, backgroundColor: colors.mustard },
  hillBack: { position: 'absolute', backgroundColor: '#7A58B3', width: '79%', height: 88, top: 42, left: '-26%', borderTopRightRadius: 90, transform: [{ rotate: '13deg' }] },
  hillFront: { position: 'absolute', backgroundColor: '#557838', width: '104%', height: 75, top: 53, right: '-33%', borderTopLeftRadius: 90, transform: [{ rotate: '-10deg' }] },
  road: { position: 'absolute', width: '60%', height: 55, left: '15%', top: 70, borderTopWidth: 3, borderColor: '#E1EFAC', borderRadius: 35, borderStyle: 'dashed', transform: [{ rotate: '-14deg' }] },
  tape: { position: 'absolute', top: 10, left: '28%', width: 66, height: 19, backgroundColor: '#F3D884', opacity: 0.93, transform: [{ rotate: '7deg' }] },
  spark: { position: 'absolute', right: '8%', top: 12, color: colors.mustard, fontSize: 28 },
  sticker: { position: 'absolute', right: '3%', bottom: 7, width: 90, height: 71, borderWidth: 2, borderColor: colors.ink, borderTopLeftRadius: 38, borderTopRightRadius: 26, borderBottomRightRadius: 35, borderBottomLeftRadius: 24, backgroundColor: colors.lime, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '11deg' }] },
  stickerPressed: { transform: [{ rotate: '-5deg' }, { scale: 0.95 }] },
  face: { alignItems: 'center', gap: 4 },
  eyes: { flexDirection: 'row', gap: 2 },
  eye: { width: 26, height: 30, borderRadius: 15, borderWidth: 1.5, borderColor: colors.ink, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  pupil: { width: 11, height: 13, borderRadius: 6, backgroundColor: colors.ink },
  mouth: { width: 12, height: 4, borderBottomWidth: 2, borderBottomColor: colors.ink },
  smile: { height: 8, borderBottomLeftRadius: 7, borderBottomRightRadius: 7, borderWidth: 2, borderTopWidth: 0, borderColor: colors.ink },
});
