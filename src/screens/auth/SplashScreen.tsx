import React from 'react';
import { StyleSheet, View } from 'react-native';
import { MemoraBrand } from '../../components/MemoraBrand';
import { LoadingScrapbook } from '../../components';
import { colors } from '../../theme/palette';

export function SplashScreen() {
  return (
    <View style={styles.container}>
      <View style={styles.book}>
        <MemoraBrand />

      </View>
      <LoadingScrapbook label="Abrindo seu diário..." />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.paper, padding: 30, gap: 28 },
  book: { width: '100%', maxWidth: 340, aspectRatio: 0.8, borderRadius: 12, borderWidth: 2, borderLeftWidth: 14, borderBottomWidth: 6, borderColor: colors.ink, backgroundColor: colors.lavender, transform: [{ rotate: '-6deg' }], alignItems: 'center', justifyContent: 'center', gap: 10 },
});
