import React, { type ReactNode } from 'react';
import { Pressable, StyleSheet, View  } from 'react-native';
import { colors } from '../theme/palette';
import { initials } from '../utils/format';
import { AccessibleText as Text } from './AccessibleText';
import { ProfilePhoto } from './ProfilePhoto';

type Props = {
  name: string;
  bio: string;
  photoUrl?: string;
  memoryCount: number;
  followerCount: number;
  followingCount: number;
  onFollowers: () => void;
  onFollowing: () => void;
  children?: ReactNode;
};

export function ProfileIdentityCard({
  name, bio, photoUrl, memoryCount, followerCount, followingCount, onFollowers, onFollowing, children,
}: Props) {
  return (
    <View style={styles.card}>
      <View style={styles.portrait}>
        <ProfilePhoto uri={photoUrl} initials={initials(name)} />
      </View>
      <View style={styles.about}>
        <Text accessibilityRole="header" style={styles.name}>{name}</Text>
        <Text style={styles.bio}>{bio}</Text>
      </View>
      <View style={styles.stats}>
        <View style={styles.stat}>
          <Text style={styles.number}>{memoryCount}</Text>
          <Text style={styles.label}>memórias</Text>
        </View>
        <Pressable style={styles.stat} onPress={onFollowers} accessibilityRole="button">
          <Text style={styles.number}>{followerCount}</Text>
          <Text style={styles.label}>seguidores</Text>
        </Pressable>
        <Pressable style={styles.stat} onPress={onFollowing} accessibilityRole="button">
          <Text style={styles.number}>{followingCount}</Text>
          <Text style={styles.label}>seguindo</Text>
        </Pressable>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: 12, padding: 18, borderRadius: 12, backgroundColor: colors.lavender, borderWidth: 1, borderColor: colors.ink, borderBottomWidth: 3 },
  portrait: { alignSelf: 'center', backgroundColor: colors.paperLight, padding: 7, borderRadius: 15, transform: [{ rotate: '-5deg' }] },
  about: { alignItems: 'center', gap: 4 },
  name: { color: colors.ink, fontWeight: '800', fontSize: 24, textAlign: 'center' },
  bio: { color: colors.inkSoft, lineHeight: 19, fontSize: 13, textAlign: 'center' },
  stats: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-around', padding: 8, borderRadius: 8, backgroundColor: colors.paperLight },
  stat: { alignItems: 'center', justifyContent: 'center', minWidth: 66, minHeight: 44, paddingHorizontal: 2 },
  number: { color: colors.ink, fontSize: 20, fontWeight: '800' },
  label: { color: colors.inkSoft, fontSize: 11, marginTop: 2 },
});
