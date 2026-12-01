import { AccessibleText as Text } from '../../components/AccessibleText';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { MemoraBrand } from '../../components/MemoraBrand';
import { LoadingScrapbook, TravelStamp } from '../../components';
import { colors } from '../../theme/palette';

export function SplashScreen() {
  return (
    <View style={styles.container}>
      <View style={styles.book}>
        <MemoraBrand />
        <Text style={styles.subtitle}>guarde. reviva. sinta.</Text>
        <TravelStamp label="Diário de viagem" />
      </View>
      <LoadingScrapbook label="Abrindo seu diário..." />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.paper, padding: 30, gap: 28 },
  book: { width: '100%', maxWidth: 340, aspectRatio: 0.8, borderRadius: 12, borderLeftWidth: 12, borderLeftColor: colors.mossDark, backgroundColor: colors.paperDark, alignItems: 'center', justifyContent: 'center', gap: 10 },
  subtitle: { color: colors.inkSoft, letterSpacing: 1.2 },
});
