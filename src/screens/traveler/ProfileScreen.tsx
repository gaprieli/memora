import { AccessibleText as Text } from '../../components/AccessibleText';
import React, { useState } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { EmptyScrapbook, FormField, LoadingScrapbook, MemoryCard, ProfilePhoto, ScrapbookScreen } from '../../components';
import { useAuth } from '../../contexts/AuthContext';
import { useProfileConnections } from '../../hooks/useProfileConnections';
import { useUserMemories } from '../../hooks/useUserMemories';
import { colors, spacing, typography } from '../../theme/palette';
import type { TravelerStackParamList } from '../../types';
import { formatDate, initials } from '../../utils/format';
import { normalizeSearchText } from '../../utils/search';
import Svg, { Circle, Path } from 'react-native-svg';

export function ProfileScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<TravelerStackParamList>>(); const { account } = useAuth();
  const [search, setSearch] = useState(''); const [connections, setConnections] = useState<'followers' | 'following' | null>(null);
  const { memories, loading, error } = useUserMemories(account?.uid, account?.uid);
  const { followers, following, followerCount, followingCount } = useProfileConnections(account?.uid);
  const filtered = memories.filter((memory) => { const term = normalizeSearchText(search); return !term || normalizeSearchText(`${memory.title} ${memory.travelDate} ${formatDate(memory.travelDate)}`).includes(term); });
  if (!account) return null;
  return (
    <ScrapbookScreen>
      <View style={styles.topBar}>
        <View><Text style={styles.profileLabel}>MEU ESPAÇO</Text><Text style={styles.username}>@{account.username}</Text></View>
        <Pressable onPress={() => navigation.navigate('Settings')} style={styles.iconButton} accessibilityRole="button" accessibilityLabel="Abrir configurações"><Svg width={22} height={22} viewBox="0 0 24 24"><Path d="M19.14 12.94c.04-.31.06-.62.06-.94s-.02-.63-.07-.94l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.61-.22l-2.39.96a7.28 7.28 0 0 0-1.63-.94l-.36-2.54a.48.48 0 0 0-.48-.41h-3.84a.48.48 0 0 0-.49.41L9.18 4.95a7.28 7.28 0 0 0-1.63.94l-2.39-.96a.48.48 0 0 0-.61.22L2.63 8.47a.48.48 0 0 0 .12.64l2.03 1.58a7.49 7.49 0 0 0 0 1.88l-2.03 1.58a.5.5 0 0 0-.12.64l1.92 3.32a.5.5 0 0 0 .61.22l2.39-.96a7.28 7.28 0 0 0 1.63.94l.36 2.54a.48.48 0 0 0 .49.41h3.84a.48.48 0 0 0 .49-.41l.36-2.54a7.28 7.28 0 0 0 1.63-.94l2.39.96a.48.48 0 0 0 .61-.22l1.92-3.32a.48.48 0 0 0-.12-.64l-2.03-1.58z" fill={colors.mossDark} /><Circle cx="12" cy="12" r="3.5" fill={colors.white} /></Svg></Pressable>
      </View>
      <View style={styles.profileCard}>
        <View style={styles.portrait}><ProfilePhoto uri={account.photoUrl} initials={initials(account.name)} /></View>
        <View style={styles.about}><Text style={styles.name}>{account.name}</Text><Text style={styles.bio}>{account.bio || 'Conte um pouco sobre suas viagens.'}</Text></View>
        <View style={styles.statsCard}>
          <View style={styles.memoryStat}><Text style={styles.statNumber}>{memories.length}</Text><Text style={styles.statLabel}>memórias</Text></View>
          <Pressable style={styles.memoryStat} onPress={() => setConnections('followers')} accessibilityRole="button"><Text style={styles.statNumber}>{followerCount}</Text><Text style={styles.statLabel}>seguidores</Text></Pressable>
          <Pressable style={styles.memoryStat} onPress={() => setConnections('following')} accessibilityRole="button"><Text style={styles.statNumber}>{followingCount}</Text><Text style={styles.statLabel}>seguindo</Text></Pressable>
        </View>
        <Pressable style={styles.editButton} onPress={() => navigation.navigate('EditProfile')}><Text style={styles.editButtonText}>Editar perfil</Text></Pressable>
      </View>
      <View style={styles.memoryHeading}><Text style={styles.memoryHeadingTitle}>Minhas memórias</Text><Text style={styles.memoryHeadingCount}>{filtered.length}</Text></View>
      <FormField label="Pesquisar memórias" value={search} onChangeText={setSearch} placeholder="Buscar por título ou data..." />
      {loading ? <LoadingScrapbook /> : error ? <EmptyScrapbook title="Não foi possível carregar" message={error} /> : filtered.length ? filtered.map((memory) => <MemoryCard key={memory.id} memory={memory} authorPhotoUrl={account.photoUrl} onPress={() => navigation.navigate('MemoryDetails', { memoryId: memory.id })} />) : <EmptyScrapbook title="Seu álbum ainda está vazio" message="Compartilhe uma viagem para começar sua coleção." actionLabel="Criar memória" onAction={() => navigation.navigate('CreateMemory')} />}
      <Modal visible={connections !== null} transparent animationType="slide" onRequestClose={() => setConnections(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{connections === 'followers' ? 'Seguidores' : 'Seguindo'}</Text>
              <Pressable onPress={() => setConnections(null)} accessibilityRole="button" accessibilityLabel="Fechar lista"><Text style={styles.closeButton}>Fechar</Text></Pressable>
            </View>
            <ScrollView style={styles.connectionList} contentContainerStyle={styles.connectionListContent} showsVerticalScrollIndicator={false}>
              {(connections === 'followers' ? followers : following).length ? (connections === 'followers' ? followers : following).map((profile) => (
                <Pressable key={profile.uid} style={styles.connectionItem} onPress={() => { setConnections(null); navigation.navigate('PublicProfile', { userId: profile.uid }); }} accessibilityRole="button">
                  <Image source={profile.photoUrl ? { uri: profile.photoUrl } : require('../../../assets/icon.png')} style={styles.connectionPhoto} />
                  <View><Text style={styles.connectionName}>{profile.name}</Text><Text style={styles.connectionUsername}>@{profile.username}</Text></View>
                </Pressable>
              )) : <Text style={styles.emptyText}>{connections === 'followers' ? 'Você ainda não tem seguidores.' : 'Você ainda não segue ninguém.'}</Text>}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </ScrapbookScreen>
  );
}
const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  username: { color: colors.ink, fontSize: 17, fontWeight: '800' },
  profileLabel: { color: colors.mossDark, fontSize: 10, fontWeight: '900', letterSpacing: 1.3, marginBottom: 3 },
  iconButton: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 21, backgroundColor: colors.white, borderWidth: 1, borderColor: '#E9E5DC' },
  profileCard: { alignItems: 'stretch', gap: 12, padding: 18, borderRadius: 12, backgroundColor: colors.lavender, borderWidth: 1, borderColor: colors.ink, borderBottomWidth: 3 },
  portrait: { alignSelf: 'center', backgroundColor: colors.paperLight, padding: 7, borderRadius: 15, transform: [{ rotate: '-5deg' }] },
  about: { alignItems: 'center', gap: 4 },
  name: { color: colors.ink, fontWeight: '800', fontSize: 24 },
  bio: { color: colors.inkSoft, lineHeight: 19, fontSize: 13 },
  statsCard: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-around', padding: 10, borderRadius: 8, backgroundColor: colors.paperLight },
  memoryStat: { alignItems: 'center', minWidth: 72 },
  statNumber: { color: colors.ink, fontSize: 20, fontWeight: '800' },
  statLabel: { color: colors.inkSoft, fontSize: 11, marginTop: 2 },
  editButton: { minHeight: 44, borderRadius: 13, backgroundColor: colors.mossDark, alignItems: 'center', justifyContent: 'center' },
  editButtonText: { color: colors.white, fontWeight: '800' },
  memoryHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  memoryHeadingTitle: { color: colors.ink, fontFamily: typography.editorial, fontSize: 21, fontWeight: '800' },
  memoryHeadingCount: { color: colors.mossDark, fontWeight: '800', fontSize: 12 },
  emptyText: { color: colors.inkSoft, marginBottom: spacing.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  gridItem: { width: '48.7%', padding: 5 },
  gridCaption: { padding: 7 },
  gridTitle: { color: colors.ink, fontWeight: '700', fontSize: 13 },
  gridDate: { color: colors.inkSoft, fontSize: 10, marginTop: 2 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(30, 35, 25, 0.5)', justifyContent: 'flex-end' },
  modalCard: { maxHeight: '80%', backgroundColor: colors.paper, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.xl, gap: spacing.md },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: spacing.md, borderBottomWidth: 1, borderBottomColor: '#E1DDD4' },
  modalTitle: { color: colors.ink, fontFamily: typography.editorial, fontSize: 23, fontWeight: '800' },
  closeButton: { color: colors.mossDark, fontWeight: '700', padding: 8 },
  connectionList: { flexGrow: 0, flexShrink: 1, maxHeight: '82%' },
  connectionListContent: { paddingBottom: spacing.sm },
  connectionItem: { minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: '#E9E5DC' },
  connectionPhoto: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.sage },
  connectionName: { color: colors.ink, fontWeight: '700', fontSize: 14 },
  connectionUsername: { color: colors.inkSoft, fontSize: 12, marginTop: 3 }
});
