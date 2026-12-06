import { AccessibleText as Text } from '../../components/AccessibleText';
import React, { useState } from 'react';
import { Pressable, ActivityIndicator, Alert, Image, ScrollView, StyleSheet, View  } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MemoraBrand } from '../../components/MemoraBrand';
import { useAccessibility } from '../../contexts/AccessibilityContext';
import { MemoryCover } from '../../components';
import { useAuth } from '../../contexts/AuthContext';
import { useApprovedPlaces } from '../../hooks/useApprovedPlaces';
import { useFeedMemories } from '../../hooks/useUserMemories';
import { useFollowingProfiles } from '../../hooks/useFollowingProfiles';
import { toggleFollow } from '../../services/socialService';
import { colors, typography } from '../../theme/palette';
import type { TravelerStackParamList, TravelerTab } from '../../types';
import { formatDate, initials } from '../../utils/format';
import { friendlyFirebaseError } from '../../utils/firebaseErrors';
import Svg, { Path } from 'react-native-svg';

type Navigation = NativeStackNavigationProp<TravelerStackParamList>;

function Avatar({ uri, name, size }: { uri: string; name: string; size: number }) {
  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]}>
      {uri ? <Image source={{ uri }} style={styles.avatarImage} /> : <Text style={styles.avatarInitials}>{initials(name)}</Text>}
    </View>
  );
}

function SectionHeading({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={styles.sectionHeading}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {action && onAction ? <Pressable onPress={onAction} hitSlop={8}><Text style={styles.sectionAction}>{action}</Text></Pressable> : null}
    </View>
  );
}

export function HomeScreen({ onTab, onCreate }: { onTab: (tab: TravelerTab) => void; onCreate: () => void }) {
  const navigation = useNavigation<Navigation>();
  const { highContrast } = useAccessibility();
  const { account } = useAuth();
  const { memories, loading: memoriesLoading, error: memoriesError } = useFeedMemories();
  const { places, loading: placesLoading, error: placesError } = useApprovedPlaces();
  const { profiles, suggestedProfiles, loading: profilesLoading, error: profilesError } = useFollowingProfiles(account?.uid);
  const [followingId, setFollowingId] = useState<string | null>(null);
  const [followedIds, setFollowedIds] = useState<string[]>([]);
  const firstName = account?.name.split(' ')[0] ?? 'viajante';
  const visibleSuggestions = suggestedProfiles.filter((profile) => !followedIds.includes(profile.uid));

  const followProfile = async (profileId: string) => {
    if (!account || followingId) return;
    setFollowingId(profileId);
    try {
      await toggleFollow(profileId, account, false);
      setFollowedIds((ids) => [...ids, profileId]);
    } catch (error) {
      Alert.alert('Não foi possível seguir', friendlyFirebaseError(error));
    } finally {
      setFollowingId(null);
    }
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <MemoraBrand animateMarkOnPress />
          <View style={styles.headerActions}>
            <Pressable onPress={() => navigation.navigate('Settings')} style={({ pressed }) => [styles.settingsButton, highContrast && styles.contrastAction, pressed && styles.pressed]} accessibilityRole="button" accessibilityLabel="Abrir configurações">
              <Svg width={21} height={21} viewBox="0 0 24 24" accessibilityElementsHidden>
                <Path d="M19.14 12.94c.04-.31.06-.62.06-.94s-.02-.63-.07-.94l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.61-.22l-2.39.96a7.28 7.28 0 0 0-1.63-.94l-.36-2.54a.48.48 0 0 0-.48-.41h-3.84a.48.48 0 0 0-.49.41L9.18 4.95a7.28 7.28 0 0 0-1.63.94l-2.39-.96a.48.48 0 0 0-.61.22L2.63 8.47a.48.48 0 0 0 .12.64l2.03 1.58a7.49 7.49 0 0 0 0 1.88l-2.03 1.58a.5.5 0 0 0-.12.64l1.92 3.32a.5.5 0 0 0 .61.22l2.39-.96a7.28 7.28 0 0 0 1.63.94l.36 2.54a.48.48 0 0 0 .49.41h3.84a.48.48 0 0 0 .49-.41l.36-2.54a7.28 7.28 0 0 0 1.63-.94l2.39.96a.48.48 0 0 0 .61-.22l1.92-3.32a.48.48 0 0 0-.12-.64l-2.03-1.58z" fill={highContrast ? '#111111' : colors.mossDark} />
                <Path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z" fill={colors.paperLight} />
              </Svg>
            </Pressable>
            <Pressable onPress={() => onTab('Profile')} accessibilityRole="button" accessibilityLabel="Abrir meu perfil">
              <Avatar uri={account?.photoUrl ?? ''} name={firstName} size={42} />
            </Pressable>
          </View>
        </View>

        <View style={[styles.greeting, highContrast && styles.contrast]}>
          <View style={styles.greetingCopy}>
            <Text accessibilityRole="header" style={[styles.greetingTitle, highContrast && styles.contrastText]}>Oi, {firstName}.</Text>
            <Text style={[styles.subtitle, highContrast && styles.contrastText]}>Qual viagem você quer guardar?</Text>
          </View>
          <Pressable onPress={onCreate} style={({ pressed }) => [styles.composer, highContrast && styles.contrast, pressed && styles.pressed]} accessibilityRole="button">
            <Text style={styles.composerText}>Criar memória</Text>
            <Text style={styles.composerAddText} aria-hidden>＋</Text>
          </Pressable>
        </View>

        <View style={styles.section}>
          <SectionHeading title="Viajantes para conhecer" />
          {profilesLoading ? <ActivityIndicator color={colors.moss} style={styles.loader} /> : profilesError ? (
            <Text style={styles.errorText}>{profilesError}</Text>
          ) : visibleSuggestions.length ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalList}>
              {visibleSuggestions.map((profile) => (
                <View key={profile.uid} style={styles.personCard}>
                  <Pressable onPress={() => navigation.navigate('PublicProfile', { userId: profile.uid })} style={styles.personIdentity} accessibilityRole="button">
                    <Avatar uri={profile.photoUrl} name={profile.name} size={54} />
                    <Text style={styles.personName} numberOfLines={1}>{profile.name}</Text>
                    <Text style={styles.personUsername} numberOfLines={1}>@{profile.username}</Text>
                  </Pressable>
                  <Pressable onPress={() => followProfile(profile.uid)} disabled={!account || followingId !== null} style={({ pressed }) => [styles.followButton, pressed && styles.pressed, followingId === profile.uid && styles.followingButton]} accessibilityRole="button" accessibilityLabel={`Seguir ${profile.name}`}>
                    {followingId === profile.uid ? <ActivityIndicator size="small" color={colors.mossDark} /> : <Text style={styles.followButtonText}>＋ Seguir</Text>}
                  </Pressable>
                </View>
              ))}
            </ScrollView>
          ) : (
            <Text style={styles.helperText}>Novas pessoas viajantes aparecem aqui para você conhecer.</Text>
          )}
        </View>

        <View style={styles.section}>
          <SectionHeading title="Histórias da comunidade" action="Explorar" onAction={() => onTab('Explore')} />
          {memoriesLoading ? <ActivityIndicator color={colors.moss} style={styles.loader} /> : memoriesError ? (
            <Text style={styles.errorText}>{memoriesError}</Text>
          ) : memories.length ? memories.slice(0, 12).map((memory) => (
            <Pressable key={memory.id} onPress={() => navigation.navigate('MemoryDetails', { memoryId: memory.id })} style={({ pressed }) => [styles.postCard, pressed && styles.pressed]} accessibilityRole="button" accessibilityLabel={`Abrir memória ${memory.title}`}>
              <View style={styles.postAuthor}>
                <Avatar uri={profiles.find((profile) => profile.uid === memory.userId)?.photoUrl ?? memory.authorPhotoUrl} name={memory.authorName} size={40} />
                <View style={styles.postAuthorCopy}>
                  <Text style={styles.authorName} numberOfLines={1}>{memory.authorName}</Text>
                  <Text style={styles.authorMeta} numberOfLines={1}>@{memory.authorUsername} · {formatDate(memory.travelDate)}</Text>
                </View>
              </View>
              {memory.photoUrls?.[0] ? (
                <View style={styles.photoFrame}>
                  <Image source={{ uri: memory.photoUrls[0] }} style={styles.postPhoto} />
                  {!highContrast && <View style={styles.photoTape} pointerEvents="none" aria-hidden />}
                </View>
              ) : null}
              <View style={styles.postBody}>
                <View style={styles.postCopy}>
                  <Text style={styles.postTitle} numberOfLines={2}>{memory.title}</Text>
                  <Text style={styles.postStory} numberOfLines={3}>{memory.story}</Text>
                  <Text style={styles.postLocation} numberOfLines={1}>⌖  {memory.placeName}</Text>
                </View>
                {!memory.photoUrls?.[0] && <View style={styles.postCover}><MemoryCover memory={memory} compact /></View>}
              </View>
              <View style={styles.postFooter}>
                <Text style={styles.postMood}>{memory.mood || 'Uma lembrança especial'}</Text>
                <Text style={styles.postReadMore}>Ver história  →</Text>
              </View>
            </Pressable>
          )) : (
            <View style={styles.emptyFeed}>
              <Text style={styles.emptyTitle}>Seu feed começa com uma história.</Text>
              <Text style={styles.helperText}>Compartilhe uma lembrança ou explore para descobrir viagens da comunidade.</Text>
              <Pressable onPress={onCreate} style={styles.emptyAction}><Text style={styles.emptyActionText}>Criar memória  ＋</Text></Pressable>
            </View>
          )}
        </View>

        <View style={styles.section}>
          <SectionHeading title="Ideias para sua próxima viagem" action="Ver todos" onAction={() => onTab('Explore')} />
          {placesLoading ? <ActivityIndicator color={colors.moss} style={styles.loader} /> : placesError ? (
            <Text style={styles.errorText}>{placesError}</Text>
          ) : places.length ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalList}>
              {places.slice(0, 6).map((place, index) => (
                <Pressable key={place.id} onPress={() => navigation.navigate('PlaceDetails', { placeId: place.id })} style={({ pressed }) => [styles.destinationCard, pressed && styles.pressed]} accessibilityRole="button" accessibilityLabel={`Explorar ${place.name}`}>
                  {place.photoUrl ? <Image source={{ uri: place.photoUrl }} style={styles.destinationImage} /> : <View style={[styles.destinationImage, styles.destinationFallback, index % 2 === 0 ? styles.destinationFallbackGreen : styles.destinationFallbackGold]}><Text style={styles.destinationFallbackLabel}>Sem foto</Text></View>}
                  <View style={styles.destinationShade} />
                  <View style={styles.destinationCopy}>
                    <Text style={styles.destinationLocation} numberOfLines={1}>{[place.city, place.state].filter(Boolean).join(' · ') || 'DESTINO EM DESTAQUE'}</Text>
                    <Text style={styles.destinationName} numberOfLines={1}>{place.name}</Text>
                  </View>
                </Pressable>
              ))}
            </ScrollView>
          ) : (
            <Text style={styles.helperText}>Os próximos destinos em destaque aparecem aqui.</Text>
          )}
        </View>


      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  content: { width: '100%', maxWidth: 720, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 24, gap: 24 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  settingsButton: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.paperLight, borderWidth: 1, borderColor: colors.line },
  contrastAction: { backgroundColor: colors.white, borderColor: '#111111' },
  greeting: { padding: 20, gap: 16, borderRadius: 26, backgroundColor: colors.lavender, borderWidth: 1, borderBottomWidth: 4, borderColor: colors.ink },
  greetingCopy: { gap: 5 },
  greetingTitle: { color: colors.ink, fontSize: 30, fontWeight: '800', letterSpacing: -0.9 },
  subtitle: { color: colors.inkSoft, fontSize: 14, lineHeight: 20 },
  contrast: { backgroundColor: colors.white, borderColor: '#111111' },
  contrastText: { color: '#111111' },
  avatar: { backgroundColor: colors.paperDark, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  avatarImage: { width: '100%', height: '100%' },
  avatarInitials: { color: colors.mossDark, fontWeight: '800', fontSize: 16 },
  composer: { minHeight: 46, alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, paddingHorizontal: 14, borderRadius: 11, backgroundColor: colors.lime, borderWidth: 1, borderColor: colors.ink },
  composerText: { color: colors.ink, fontSize: 14, fontWeight: '800' },
  composerAddText: { color: colors.ink, fontSize: 20 },
  section: { gap: 12 },
  sectionHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  sectionTitle: { flexShrink: 1, color: colors.ink, fontSize: 24, fontFamily: typography.editorial, fontWeight: '800' },
  sectionAction: { color: colors.mossDark, fontSize: 12, fontWeight: '800' },
  horizontalList: { gap: 10, paddingRight: 18 },
  personCard: { width: 132, minHeight: 151, padding: 12, borderRadius: 26, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  personIdentity: { alignItems: 'center', gap: 5 },
  personName: { color: colors.ink, maxWidth: 112, fontSize: 13, fontWeight: '800' },
  personUsername: { color: colors.inkSoft, maxWidth: 112, fontSize: 11 },
  followButton: { width: '100%', minHeight: 32, borderRadius: 16, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  followingButton: { opacity: 0.65 },
  followButtonText: { color: colors.mossDark, fontSize: 12, fontWeight: '800' },
  destinationCard: { width: 218, height: 138, borderRadius: 26, overflow: 'hidden', backgroundColor: colors.sage },
  destinationImage: { width: '100%', height: '100%', position: 'absolute', resizeMode: 'cover' },
  destinationFallback: { alignItems: 'center', justifyContent: 'center' },
  destinationFallbackGreen: { backgroundColor: colors.petrol },
  destinationFallbackGold: { backgroundColor: colors.terracotta },
  destinationFallbackLabel: { color: 'rgba(255,255,255,.86)', fontSize: 12, fontWeight: '700' },
  destinationShade: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(22,28,21,.28)' },
  destinationCopy: { flex: 1, justifyContent: 'flex-end', padding: 13, gap: 4 },
  destinationLocation: { color: 'rgba(255,255,255,.9)', fontSize: 9, fontWeight: '900', letterSpacing: 1 },
  destinationName: { color: colors.white, fontSize: 18, fontFamily: typography.editorial, fontWeight: '800' },
  loader: { paddingVertical: 18 },
  helperText: { color: colors.inkSoft, fontSize: 13, lineHeight: 19 },
  errorText: { color: colors.danger, fontSize: 13, lineHeight: 19 },
  postCard: { padding: 13, borderRadius: 24, backgroundColor: colors.paperLight, borderWidth: 1, borderBottomWidth: 3, borderColor: colors.ink, gap: 14 },
  photoFrame: { borderRadius: 17, padding: 6, paddingBottom: 13, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line },
  postPhoto: { borderRadius: 12, width: '100%', aspectRatio: 1.65, backgroundColor: colors.paperDark },
  photoTape: { position: 'absolute', top: -6, right: 14, width: 54, height: 15, backgroundColor: colors.mustard, transform: [{ rotate: '8deg' }] },
  postAuthor: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  postAuthorCopy: { flex: 1, gap: 2 },
  authorName: { color: colors.ink, fontSize: 13, fontWeight: '800' },
  authorMeta: { color: colors.inkSoft, fontSize: 11 },
  postBody: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  postCopy: { flex: 1, gap: 5 },
  postTitle: { color: colors.ink, fontSize: 23, lineHeight: 28, fontWeight: '800', fontFamily: typography.editorial },
  postStory: { color: colors.inkSoft, fontSize: 12, lineHeight: 17 },
  postLocation: { color: colors.mossDark, fontSize: 11, fontWeight: '800', marginTop: 2 },
  postCover: { width: 96, height: 108, flexShrink: 0 },
  postFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.line },
  postMood: { color: colors.terracotta, fontSize: 10, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.5, flex: 1 },
  postReadMore: { color: colors.mossDark, fontSize: 11, fontWeight: '800' },
  emptyFeed: { paddingVertical: 18, alignItems: 'flex-start', gap: 8, borderTopWidth: 1, borderTopColor: colors.line },
  emptyTitle: { color: colors.ink, fontSize: 16, fontWeight: '800' },
  emptyAction: { marginTop: 4, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10, backgroundColor: colors.mossDark },
  emptyActionText: { color: colors.white, fontSize: 12, fontWeight: '800' },
  pressed: { opacity: 0.84, transform: [{ scale: 0.99 }] },
});
