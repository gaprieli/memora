import { AccessibleText as Text } from '../../components/AccessibleText';
import React, { useEffect, useState } from 'react';
import { Pressable, Alert, Image, StyleSheet, View  } from 'react-native';
import { useNavigation, type NavigationProp, type ParamListBase } from '@react-navigation/native';
import { EmptyScrapbook, JournalHeader, LoadingScrapbook, PaperCard, ScrapbookScreen } from '../../components';
import { useAuth } from '../../contexts/AuthContext';
import { usePublicProfiles } from '../../hooks/usePublicProfiles';
import { deleteNotification, markNotificationRead, subscribeNotifications } from '../../services/socialService';
import { colors, spacing } from '../../theme/palette';
import type { AppNotification } from '../../types';
import { friendlyFirebaseError } from '../../utils/firebaseErrors';

export function NotificationsScreen() {
  const { account } = useAuth();
  const { profiles } = usePublicProfiles();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const [items, setItems] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!account) return;
    return subscribeNotifications(account.uid, (next) => {
      setItems(next);
      setLoading(false);
      setError(null);
    }, (subscriptionError) => {
      setError(friendlyFirebaseError(subscriptionError));
      setLoading(false);
    });
  }, [account?.uid]);

  const openContent = (item: AppNotification) => {
    markNotificationRead(item.id).catch((readError) => Alert.alert('Aviso', friendlyFirebaseError(readError)));
    if (item.memoryId) navigation.navigate('MemoryDetails', { memoryId: item.memoryId });
    else navigation.navigate('PublicProfile', { userId: item.actorId });
  };

  const openActorProfile = (item: AppNotification) => {
    markNotificationRead(item.id).catch((readError) => Alert.alert('Aviso', friendlyFirebaseError(readError)));
    navigation.navigate('PublicProfile', { userId: item.actorId });
  };

  const askDelete = (item: AppNotification) => Alert.alert(
    'Apagar notificação?',
    'Esta ação não pode ser desfeita.',
    [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Apagar', style: 'destructive', onPress: () => deleteNotification(item.id).catch((deleteError) => Alert.alert('Aviso', friendlyFirebaseError(deleteError))) },
    ],
  );

  return (
    <ScrapbookScreen>
      <JournalHeader eyebrow="Sua comunidade" title="Atividade" subtitle="Acompanhe curtidas, comentários e novos seguidores." />
      {loading ? <LoadingScrapbook label="Buscando novidades..." /> : error ? (
        <EmptyScrapbook title="Não foi possível carregar" message={error} />
      ) : items.length ? items.map((item) => {
        const actorPhotoUrl = profiles.find((profile) => profile.uid === item.actorId)?.photoUrl ?? item.actorPhotoUrl;
        return (
        <Pressable key={item.id} onPress={() => openContent(item)} onLongPress={() => askDelete(item)} delayLongPress={500} accessibilityRole="button" accessibilityHint="Toque para abrir; pressione e segure para apagar.">
          <PaperCard style={[styles.item, !item.read && styles.unread]}>
            <Image source={actorPhotoUrl ? { uri: actorPhotoUrl } : require('../../../assets/icon.png')} style={styles.avatar} />
            <View style={styles.body}>
              <Text style={styles.message}><Text accessibilityRole="link" onPress={(event) => { event.stopPropagation(); openActorProfile(item); }} style={styles.username}>@{item.actorUsername}</Text> {item.message}</Text>
              <Text style={styles.helper}>Toque para ver mais detalhes</Text>
            </View>
            {!item.read ? <View style={styles.unreadDot} accessibilityLabel="Não lida" /> : null}
          </PaperCard>
        </Pressable>
      );
      }) : (
        <EmptyScrapbook title="Você está em dia!" message="Quando alguém interagir com suas histórias, as novidades aparecem aqui." />
      )}
    </ScrapbookScreen>
  );
}

const styles = StyleSheet.create({
  item: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: 14, marginBottom: 10 },
  unread: { backgroundColor: '#F0F5EC', borderColor: '#D5E0CF' },
  avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#DDE5D5' },
  body: { flex: 1, gap: 5 },
  username: { color: colors.mossDark, fontWeight: '900' },
  message: { color: colors.ink, fontSize: 14, lineHeight: 20 },
  helper: { color: colors.inkSoft, fontSize: 11 },
  unreadDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.terracotta },
});
