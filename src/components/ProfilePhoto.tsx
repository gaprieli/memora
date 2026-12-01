import { AccessibleText as Text } from './AccessibleText';
import React, { useState } from 'react';
import { Image, Modal, Pressable, StyleSheet, View } from 'react-native';
import { colors } from '../theme/palette';

export function ProfilePhoto({ uri, initials, size = 82 }: { uri?: string; initials: string; size?: number }) {
  const [visible, setVisible] = useState(false);

  return (
    <>
      <Pressable
        onPress={() => setVisible(true)}
        accessibilityRole="button"
        accessibilityLabel="Ampliar foto do perfil"
        style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]}
      >
        {uri ? <Image source={{ uri }} style={styles.image} /> : <Text style={[styles.initials, { fontSize: size * 0.32 }]}>{initials}</Text>}
      </Pressable>
      <Modal visible={visible} transparent animationType="fade" onRequestClose={() => setVisible(false)}>
        <View style={styles.backdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setVisible(false)} accessibilityLabel="Fechar foto ampliada" />
          <Pressable onPress={() => {}} accessibilityRole="image" accessibilityLabel="Foto de perfil ampliada" style={styles.preview}>
            {uri ? <Image source={{ uri }} style={styles.previewImage} resizeMode="cover" /> : <View style={styles.previewFallback}><Text style={styles.previewInitials}>{initials}</Text></View>}
          </Pressable>
          <Pressable onPress={() => setVisible(false)} style={styles.closeButton} accessibilityRole="button">
            <Text style={styles.closeText}>Fechar</Text>
          </Pressable>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  avatar: { backgroundColor: '#DDE5D5', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  image: { width: '100%', height: '100%' },
  initials: { color: colors.mossDark, fontWeight: '800' },
  backdrop: { flex: 1, backgroundColor: 'rgba(24, 27, 21, 0.88)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  preview: { width: 260, height: 260, borderRadius: 130, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: '#DDE5D5' },
  previewImage: { width: '100%', height: '100%' },
  previewFallback: { width: 240, height: 240, borderRadius: 120, backgroundColor: '#DDE5D5', alignItems: 'center', justifyContent: 'center' },
  previewInitials: { color: colors.mossDark, fontSize: 74, fontWeight: '800' },
  closeButton: { marginTop: 16, minHeight: 44, paddingHorizontal: 22, borderRadius: 22, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  closeText: { color: colors.ink, fontWeight: '800' },
});
