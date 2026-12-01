import { AccessibleText as Text } from '../../components/AccessibleText';
import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Image, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useNavigation, useRoute, type NavigationProp, type ParamListBase, type RouteProp } from '@react-navigation/native';
import { EmptyScrapbook, FormField, LoadingScrapbook, MemoryCard, ProfilePhoto, ScrapbookScreen } from '../../components';
import { useAuth } from '../../contexts/AuthContext';
import { useProfileConnections } from '../../hooks/useProfileConnections';
import { useUserMemories } from '../../hooks/useUserMemories';
import { getPublicProfile } from '../../services/userService';
import { subscribeFollowers, toggleFollow } from '../../services/socialService';
import { colors, spacing, typography } from '../../theme/palette';
import type { PublicProfile } from '../../types';
import { formatDate, initials } from '../../utils/format';
import { normalizeSearchText } from '../../utils/search';

type ProfileRoute = RouteProp<{ PublicProfile: { userId: string } }, 'PublicProfile'>;

export function PublicProfileScreen() {
  const { params } = useRoute<ProfileRoute>(); const navigation = useNavigation<NavigationProp<ParamListBase>>(); const { account } = useAuth();
  const [profile, setProfile] = useState<PublicProfile | null>(null); const [loading, setLoading] = useState(true); const [search, setSearch] = useState('');
  const [following, setFollowing] = useState(false); const [followsMe, setFollowsMe] = useState(false); const [followLoading, setFollowLoading] = useState(false); const [connections, setConnections] = useState<'followers' | 'following' | null>(null);
  const { memories, loading: memoriesLoading, error: memoriesError } = useUserMemories(params.userId, account?.uid); const { followers, following: followingProfiles, followerCount, followingCount } = useProfileConnections(params.userId);
  const filtered = useMemo(() => { const term = normalizeSearchText(search); return memories.filter((memory) => !term || normalizeSearchText(`${memory.title} ${memory.travelDate} ${formatDate(memory.travelDate)}`).includes(term)); }, [memories, search]);
  useEffect(() => { getPublicProfile(params.userId).then(setProfile).finally(() => setLoading(false)); }, [params.userId]);
  useEffect(() => subscribeFollowers(params.userId, account?.uid, (_count, value) => setFollowing(value), () => undefined), [params.userId, account?.uid]);
  useEffect(() => account ? subscribeFollowers(account.uid, params.userId, (_count, value) => setFollowsMe(value), () => undefined) : undefined, [params.userId, account?.uid]);
  const changeFollow = async () => { if (!account || account.uid === params.userId) return; setFollowLoading(true); try { await toggleFollow(params.userId, account, following); } catch { Alert.alert('Não foi possível atualizar', 'Tente novamente em alguns instantes.'); } finally { setFollowLoading(false); } };
  if (loading) return <ScrapbookScreen><LoadingScrapbook /></ScrapbookScreen>;
  if (!profile) return <ScrapbookScreen><EmptyScrapbook title="Perfil não encontrado" message="Esta conta não está disponível." /></ScrapbookScreen>;
  const shownConnections = connections === 'followers' ? followers : followingProfiles;
  return <ScrapbookScreen normalScroll>
    <View style={styles.topBar}><View><Text style={styles.username}>@{profile.username}</Text><Text style={styles.profileLabel}>perfil</Text></View></View>
    <View style={styles.profileHeader}><ProfilePhoto uri={profile.photoUrl} initials={initials(profile.name)} /><View style={styles.stats}><View style={styles.stat}><Text style={styles.statNumber}>{memories.length}</Text><Text style={styles.statLabel}>memórias</Text></View><Pressable style={styles.stat} onPress={() => setConnections('followers')}><Text style={styles.statNumber}>{followerCount}</Text><Text style={styles.statLabel}>seguidores</Text></Pressable><Pressable style={styles.stat} onPress={() => setConnections('following')}><Text style={styles.statNumber}>{followingCount}</Text><Text style={styles.statLabel}>seguindo</Text></Pressable></View></View>
    <View style={styles.about}><Text style={styles.name}>{profile.name}</Text><Text style={styles.bio}>{profile.bio || 'Sem bio por enquanto.'}</Text></View>
    {account && account.uid !== profile.uid ? <Pressable style={[styles.followButton, following && styles.followingButton]} onPress={changeFollow} disabled={followLoading}><Text style={[styles.followText, following && styles.followingText]}>{followLoading ? 'Aguarde...' : following ? 'Seguindo' : followsMe ? 'Seguir de volta' : 'Seguir'}</Text></Pressable> : null}
    <View style={styles.memoryHeading}><Text style={styles.memoryHeadingTitle}>Memórias</Text><Text style={styles.memoryHeadingCount}>{filtered.length}</Text></View>
    <FormField label="Pesquisar memórias" value={search} onChangeText={setSearch} placeholder="Buscar por título ou data..." />
    {memoriesLoading ? <LoadingScrapbook /> : memoriesError ? <EmptyScrapbook title="Não foi possível carregar" message={memoriesError} /> : filtered.length ? filtered.map((memory) => <MemoryCard key={memory.id} memory={memory} authorPhotoUrl={profile.photoUrl} onPress={() => navigation.navigate('MemoryDetails', { memoryId: memory.id })} />) : <Text style={styles.empty}>Nenhuma memória publicada ainda.</Text>}
    <Modal visible={connections !== null} transparent animationType="slide" onRequestClose={() => setConnections(null)}>
      <View style={styles.modalBackdrop}>
        <View style={styles.modalCard}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{connections === 'followers' ? 'Seguidores' : 'Seguindo'}</Text>
            <Pressable onPress={() => setConnections(null)} accessibilityRole="button" accessibilityLabel="Fechar lista"><Text style={styles.close}>Fechar</Text></Pressable>
          </View>
          <ScrollView style={styles.connectionList} contentContainerStyle={styles.connectionListContent} showsVerticalScrollIndicator={false}>
            {shownConnections.length ? shownConnections.map((item) => (
              <Pressable key={item.uid} style={styles.connection} onPress={() => { setConnections(null); navigation.navigate('PublicProfile', { userId: item.uid }); }} accessibilityRole="button">
                <Image source={item.photoUrl ? { uri: item.photoUrl } : require('../../../assets/icon.png')} style={styles.connectionPhoto} />
                <View><Text style={styles.connectionName}>{item.name}</Text><Text style={styles.connectionUsername}>@{item.username}</Text></View>
              </Pressable>
            )) : <Text style={styles.empty}>Nenhum perfil por aqui ainda.</Text>}
          </ScrollView>
        </View>
      </View>
    </Modal>
  </ScrapbookScreen>;
}

const styles = StyleSheet.create({
  topBar: { paddingBottom: 4 },
  username: { color: colors.ink, fontSize: 17, fontWeight: '800' },
  profileLabel: { color: colors.mossDark, fontSize: 10, fontWeight: '900', letterSpacing: 1.3, marginBottom: 3 },
  profileHeader: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 20, borderRadius: 18, backgroundColor: colors.white, borderWidth: 1, borderColor: '#E9E5DC' },
  stats: { flex: 1, flexDirection: 'row', justifyContent: 'space-between' },
  stat: { alignItems: 'center', minWidth: 54 },
  statNumber: { color: colors.ink, fontSize: 19, fontWeight: '800' },
  statLabel: { color: colors.inkSoft, fontSize: 10, marginTop: 2 },
  about: { gap: 4 },
  name: { color: colors.ink, fontWeight: '800', fontSize: 19 },
  bio: { color: colors.inkSoft, lineHeight: 20, fontSize: 13 },
  followButton: { minHeight: 44, borderRadius: 13, backgroundColor: colors.mossDark, alignItems: 'center', justifyContent: 'center' },
  followingButton: { backgroundColor: colors.white, borderWidth: 1, borderColor: '#D9E1D2' },
  followText: { color: colors.white, fontWeight: '800' },
  followingText: { color: colors.mossDark },
  memoryHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 2 },
  memoryHeadingTitle: { color: colors.ink, fontFamily: typography.editorial, fontSize: 21, fontWeight: '800' },
  memoryHeadingCount: { color: colors.mossDark, fontWeight: '800', fontSize: 12 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(30,35,25,.5)', justifyContent: 'flex-end' },
  modalCard: { maxHeight: '80%', backgroundColor: colors.paper, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.xl, gap: spacing.md },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: spacing.md, borderBottomWidth: 1, borderBottomColor: '#E1DDD4' },
  modalTitle: { color: colors.ink, fontFamily: typography.editorial, fontSize: 23, fontWeight: '800' },
  close: { color: colors.mossDark, fontWeight: '700', padding: 8 },
  connectionList: { flexGrow: 0, flexShrink: 1, maxHeight: '82%' },
  connectionListContent: { paddingBottom: spacing.sm },
  connection: { minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: '#E9E5DC' },
  connectionPhoto: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.sage },
  connectionName: { color: colors.ink, fontWeight: '700', fontSize: 14 },
  connectionUsername: { color: colors.inkSoft, fontSize: 12, marginTop: 3 },
  empty: { color: colors.inkSoft, paddingVertical: spacing.md },
});
