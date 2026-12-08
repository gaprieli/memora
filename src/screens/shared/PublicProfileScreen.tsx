import { ProfileIdentityCard } from '../../components/ProfileIdentityCard';
import { AccessibleText as Text } from '../../components/AccessibleText';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, Alert, Image, Modal, ScrollView, StyleSheet, View  } from 'react-native';
import { useNavigation, useRoute, type NavigationProp, type ParamListBase, type RouteProp } from '@react-navigation/native';
import { EmptyScrapbook, LoadingScrapbook, MemoryCard, MemorySearchFilters, PlaceCard, ScrapbookScreen, SecondaryButton } from '../../components';
import { useAuth } from '../../contexts/AuthContext';
import { useProfileConnections } from '../../hooks/useProfileConnections';
import { usePaginatedUserMemories } from '../../hooks/useUserMemories';
import { useApprovedPlaces } from '../../hooks/useApprovedPlaces';
import { ProfilePhoto } from '../../components/ProfilePhoto';
import { subscribePublicProfile } from '../../services/userService';
import { subscribeFollowers, toggleFollow } from '../../services/socialService';
import { colors, spacing, typography } from '../../theme/palette';
import type { PublicProfile } from '../../types';
import { friendlyFirebaseError } from '../../utils/firebaseErrors';
import { filterMemories } from '../../utils/memorySearch';

type ProfileRoute = RouteProp<{ PublicProfile: { userId: string } }, 'PublicProfile'>;

export function PublicProfileScreen() {
  const { params } = useRoute<ProfileRoute>(); const navigation = useNavigation<NavigationProp<ParamListBase>>(); const { account } = useAuth();
  const [profile, setProfile] = useState<PublicProfile | null>(null); const [loading, setLoading] = useState(true); const [profileError, setProfileError] = useState<string | null>(null); const [search, setSearch] = useState('');
  const [startDate, setStartDate] = useState(''); const [endDate, setEndDate] = useState(''); const [rating, setRating] = useState<number | null>(null);
  const [following, setFollowing] = useState(false); const [followsMe, setFollowsMe] = useState(false); const [followLoading, setFollowLoading] = useState(false); const [connections, setConnections] = useState<'followers' | 'following' | null>(null);
  const isCompany = profile?.role === 'company';
  const { memories, totalCount, loading: memoriesLoading, error: memoriesError, hasMore, loadingMore, loadMore, loadMoreError, retry } = usePaginatedUserMemories(isCompany ? undefined : params.userId, account?.uid);
  const { followers, following: followingProfiles, followerCount, followingCount } = useProfileConnections(isCompany ? undefined : params.userId);
  const { places, loading: placesLoading, error: placesError } = useApprovedPlaces();
  const companyPlaces = useMemo(() => places.filter((place) => place.companyId === params.userId), [places, params.userId]);
  const filtered = useMemo(() => filterMemories(memories, { search, startDate, endDate, rating, includeAuthor: false, includeDate: false, includePlace: true }), [memories, search, startDate, endDate, rating]);
  const hasFilters = Boolean(search.trim() || startDate || endDate || rating !== null);
  useEffect(() => {
    setProfile(null);
    setProfileError(null);
    setLoading(true);
    return subscribePublicProfile(params.userId, (next) => { setProfile(next); setLoading(false); }, (error) => { setProfileError(friendlyFirebaseError(error)); setLoading(false); });
  }, [params.userId]);
  useEffect(() => {
    if (profile?.role !== 'user') { setFollowing(false); return; }
    return subscribeFollowers(params.userId, account?.uid, (_count, value) => setFollowing(value), () => undefined);
  }, [params.userId, account?.uid, profile?.role]);
  useEffect(() => {
    if (!account || profile?.role !== 'user') { setFollowsMe(false); return; }
    return subscribeFollowers(account.uid, params.userId, (_count, value) => setFollowsMe(value), () => undefined);
  }, [params.userId, account?.uid, profile?.role]);
  const changeFollow = async () => { if (!account || account.uid === params.userId || profile?.role !== 'user') return; setFollowLoading(true); try { await toggleFollow(params.userId, account, following); } catch { Alert.alert('Não foi possível atualizar', 'Tente novamente em alguns instantes.'); } finally { setFollowLoading(false); } };
  if (loading) return <ScrapbookScreen><LoadingScrapbook /></ScrapbookScreen>;
  if (!profile) return <ScrapbookScreen><EmptyScrapbook title={profileError ? 'Não foi possível carregar' : 'Perfil não encontrado'} message={profileError ?? 'Esta conta não está disponível.'} /></ScrapbookScreen>;
  if (profile.role === 'company') return <ScrapbookScreen normalScroll>
    <View style={styles.topBar}><View><Text style={styles.profileLabel}>EMPRESA</Text><Text style={styles.username}>@{profile.username}</Text></View></View>
    <View style={styles.companyCard}>
      <View style={styles.companyPhoto}><ProfilePhoto uri={profile.photoUrl} initials={profile.name.slice(0, 2).toUpperCase()} /></View>
      <Text accessibilityRole="header" style={styles.companyName}>{profile.name}</Text>
      <Text style={styles.companyBio}>{profile.bio || 'Empresa da comunidade Memora.'}</Text>
    </View>
    <View style={styles.memoryHeading}><Text style={styles.memoryHeadingTitle}>Lugares cadastrados</Text><Text style={styles.memoryHeadingCount}>{companyPlaces.length}</Text></View>
    {placesLoading ? <LoadingScrapbook /> : placesError ? <EmptyScrapbook title="Não foi possível carregar" message={placesError} /> : companyPlaces.length ? companyPlaces.map((place) => <PlaceCard key={place.id} place={place} onPress={() => navigation.navigate('PlaceDetails', { placeId: place.id })} />) : <EmptyScrapbook title="Nenhum lugar cadastrado" message="Esta empresa ainda não publicou lugares para explorar." />}
  </ScrapbookScreen>;
  const shownConnections = connections === 'followers' ? followers : followingProfiles;
  return <ScrapbookScreen normalScroll>
    <View style={styles.topBar}><View><Text style={styles.profileLabel}>PERFIL</Text><Text style={styles.username}>@{profile.username}</Text></View></View>
    <ProfileIdentityCard
      name={profile.name}
      bio={profile.bio || 'Sem bio por enquanto.'}
      photoUrl={profile.photoUrl}
      memoryCount={totalCount}
      followerCount={followerCount}
      followingCount={followingCount}
      onFollowers={() => setConnections('followers')}
      onFollowing={() => setConnections('following')}
    >
      {account && account.uid !== profile.uid && profile.role === 'user' ? <Pressable style={[styles.followButton, following && styles.followingButton]} onPress={changeFollow} disabled={followLoading}><Text style={[styles.followText, following && styles.followingText]}>{followLoading ? 'Aguarde...' : following ? 'Seguindo' : followsMe ? 'Seguir de volta' : 'Seguir'}</Text></Pressable> : null}
    </ProfileIdentityCard>
    <View style={styles.memoryHeading}><Text style={styles.memoryHeadingTitle}>Memórias</Text><Text style={styles.memoryHeadingCount}>{filtered.length}</Text></View>
    <MemorySearchFilters search={search} onSearchChange={setSearch} startDate={startDate} onStartDateChange={setStartDate} endDate={endDate} onEndDateChange={setEndDate} rating={rating} onRatingChange={setRating} searchLabel="Pesquisar memórias" searchPlaceholder="Título ou lugar" />
    {memoriesLoading ? <LoadingScrapbook /> : memoriesError ? <EmptyScrapbook title="Não foi possível carregar" message={memoriesError} actionLabel="Tentar novamente" onAction={retry} /> : filtered.length ? filtered.map((memory) => <MemoryCard key={memory.id} memory={memory} authorPhotoUrl={profile.photoUrl} onPress={() => navigation.navigate('MemoryDetails', { memoryId: memory.id })} />) : hasFilters ? <EmptyScrapbook title="Nenhuma memória encontrada" message={hasMore ? 'Carregue mais memórias para continuar procurando.' : 'Tente ajustar os filtros.'} /> : <EmptyScrapbook title={hasMore ? 'Nenhuma memória nesta página' : 'Nenhuma memória publicada ainda'} message={hasMore ? 'Carregue mais para continuar procurando.' : 'Este perfil ainda não publicou memórias.'} />}
    {!memoriesLoading && !memoriesError && hasMore ? <SecondaryButton label="Carregar mais memórias" onPress={loadMore} loading={loadingMore} /> : null}
    {loadMoreError ? <EmptyScrapbook title="Não foi possível carregar mais" message={loadMoreError} actionLabel="Tentar novamente" onAction={loadMore} /> : null}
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
  companyCard: { alignItems: 'center', gap: 10, padding: 18, borderRadius: 12, backgroundColor: colors.sage, borderWidth: 1, borderColor: colors.ink, borderBottomWidth: 3 },
  companyPhoto: { width: 90, height: 90, borderRadius: 45, overflow: 'hidden', backgroundColor: colors.paperLight },
  companyName: { color: colors.ink, fontWeight: '800', fontSize: 24, textAlign: 'center' },
  companyBio: { color: colors.inkSoft, lineHeight: 19, fontSize: 13, textAlign: 'center' },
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
