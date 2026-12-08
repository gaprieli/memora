import { AccessibleText as Text } from '../../components/AccessibleText';
import React, { useMemo, useState } from 'react';
import { Pressable, Image, StyleSheet, View  } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { EmptyScrapbook, FormField, LoadingScrapbook, MemoryCard, PlaceCard, ScrapbookScreen } from '../../components';
import { useApprovedPlaces } from '../../hooks/useApprovedPlaces';
import { usePublicProfiles } from '../../hooks/usePublicProfiles';
import { useFeedMemories } from '../../hooks/useUserMemories';
import type { TravelerStackParamList } from '../../types';
import { colors, typography } from '../../theme/palette';
import { initials } from '../../utils/format';
import { normalizeSearchText } from '../../utils/search';

type Navigation = NativeStackNavigationProp<TravelerStackParamList>;

function SectionHeading({ title, count }: { title: string; count?: number }) {
  return (
    <View style={styles.sectionHeading}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {count !== undefined ? <Text style={styles.count}>{count}</Text> : null}
    </View>
  );
}

export function ExploreScreen() {
  const navigation = useNavigation<Navigation>();
  const { places, loading: placesLoading, error: placesError } = useApprovedPlaces();
  const { memories, loading: memoriesLoading, error: memoriesError } = useFeedMemories();
  const { profiles, loading: profilesLoading, error: profilesError } = usePublicProfiles();
  const [search, setSearch] = useState('');
  const term = normalizeSearchText(search).replace(/^@+/, '');
  const filtered = useMemo(() => {
    const matchingPlaces = places.filter((place) => !term || normalizeSearchText(`${place.name} ${place.city} ${place.state} ${place.country ?? ''} ${place.location}`).includes(term));
    const matchingMemories = memories.filter((memory) => !term || normalizeSearchText(`${memory.title} ${memory.authorName} ${memory.authorUsername} ${memory.placeName} ${memory.story} ${memory.travelDate}`).includes(term));
    const matchingProfiles = profiles.filter((profile) =>
      (profile.role === 'user' || profile.role === 'company')
      && (!term || normalizeSearchText(`${profile.name} ${profile.username} ${profile.bio}`).includes(term)),
    );
    return {
      matchingPlaces,
      matchingMemories,
      matchingTravelers: matchingProfiles.filter((profile) => profile.role === 'user'),
      matchingCompanies: matchingProfiles.filter((profile) => profile.role === 'company'),
    };
  }, [memories, places, profiles, term]);
  const loading = placesLoading || memoriesLoading || profilesLoading;
  const error = placesError || memoriesError || profilesError;
  const hasResults = filtered.matchingPlaces.length > 0 || filtered.matchingMemories.length > 0
    || filtered.matchingTravelers.length > 0 || filtered.matchingCompanies.length > 0;

  const renderProfiles = (items: typeof filtered.matchingTravelers) => items.slice(0, term ? 12 : 4).map((profile) => (
    <Pressable key={profile.uid} onPress={() => navigation.navigate('PublicProfile', { userId: profile.uid })} style={({ pressed }) => [styles.profileRow, pressed && styles.rowPressed]} accessibilityRole="button">
      {profile.photoUrl ? <Image source={{ uri: profile.photoUrl }} style={styles.profilePhoto} /> : <View style={[styles.profilePhoto, styles.profileFallback]}><Text style={styles.profileInitials}>{initials(profile.name)}</Text></View>}
      <View style={styles.profileCopy}>
        <Text style={styles.profileName}>{profile.name}</Text>
        <Text style={styles.profileUsername}>@{profile.username}</Text>
        {profile.bio ? <Text style={styles.profileBio} numberOfLines={2}>{profile.bio}</Text> : null}
      </View>
      <Text style={styles.profileArrow}>›</Text>
    </Pressable>
  ));

  return (
    <ScrapbookScreen keyboard>
      <View style={styles.intro}>
        <Text style={styles.title}>Explorar</Text>
        <Text style={styles.subtitle}>Lugares, histórias e pessoas da comunidade.</Text>
        <FormField label="Buscar na comunidade" value={search} onChangeText={setSearch} placeholder="Lugar, pessoa ou história..." returnKeyType="search" />
      </View>
      {loading ? <LoadingScrapbook label="Reunindo inspirações..." /> : error ? (
        <EmptyScrapbook title="Não foi possível carregar" message={error} />
      ) : !hasResults ? (
        <EmptyScrapbook title="Nada por aqui ainda" message={term ? 'Tente outra palavra ou procure por um destino diferente.' : 'Novos destinos e histórias aparecerão aqui em breve.'} />
      ) : <>
        {filtered.matchingTravelers.length ? <>
          <SectionHeading title={term ? 'Viajantes' : 'Viajantes da comunidade'} count={filtered.matchingTravelers.length} />
          {renderProfiles(filtered.matchingTravelers)}
        </> : null}
        {filtered.matchingCompanies.length ? <>
          <SectionHeading title={term ? 'Empresas' : 'Empresas da comunidade'} count={filtered.matchingCompanies.length} />
          {renderProfiles(filtered.matchingCompanies)}
        </> : null}
        {filtered.matchingPlaces.length ? <>
          <SectionHeading title={term ? 'Lugares' : 'Destinos para explorar'} count={filtered.matchingPlaces.length} />
          {filtered.matchingPlaces.slice(0, term ? 12 : 6).map((place) => <PlaceCard key={place.id} place={place} onPress={() => navigation.navigate('PlaceDetails', { placeId: place.id })} />)}
        </> : null}
        {filtered.matchingMemories.length ? <>
          <SectionHeading title={term ? 'Memórias' : 'Histórias recentes'} count={filtered.matchingMemories.length} />
          {filtered.matchingMemories.slice(0, term ? 12 : 5).map((memory) => <MemoryCard key={memory.id} memory={memory} onPress={() => navigation.navigate('MemoryDetails', { memoryId: memory.id })} />)}
        </> : null}
      </>}
    </ScrapbookScreen>
  );
}

const styles = StyleSheet.create({
  intro: { gap: 10, padding: 18, backgroundColor: colors.sage, borderWidth: 1, borderBottomWidth: 3, borderColor: colors.ink, borderRadius: 12 },
  title: { color: colors.ink, fontFamily: typography.editorial, fontSize: 34, lineHeight: 40, fontWeight: '700' },
  subtitle: { color: colors.inkSoft, fontSize: 14, lineHeight: 20 },
  sectionHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 2 },
  sectionTitle: { color: colors.ink, fontFamily: typography.editorial, fontSize: 20, fontWeight: '800' },
  count: { color: colors.mossDark, fontSize: 12, fontWeight: '800' },
  profileRow: { minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#E9E5DC' },
  rowPressed: { opacity: 0.7 },
  profilePhoto: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#DDE5D5' },
  profileFallback: { alignItems: 'center', justifyContent: 'center' },
  profileInitials: { color: colors.mossDark, fontWeight: '800' },
  profileCopy: { flex: 1, gap: 2 },
  profileName: { color: colors.ink, fontWeight: '800', fontSize: 14 },
  profileUsername: { color: colors.inkSoft, fontSize: 11 },
  profileBio: { color: colors.inkSoft, fontSize: 11, marginTop: 3 },
  profileArrow: { color: colors.mossDark, fontSize: 26, fontWeight: '500' },
});
