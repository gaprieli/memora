import { useEffect, useMemo, useState } from 'react';
import { usePublicProfiles } from './usePublicProfiles';
import { subscribeFollowingIds } from '../services/socialService';
import { friendlyFirebaseError } from '../utils/firebaseErrors';

export function useFollowingProfiles(userId?: string) {
  const { profiles, loading: profilesLoading, error: profilesError } = usePublicProfiles();
  const [followingIds, setFollowingIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(Boolean(userId));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) { setLoading(false); return; }
    return subscribeFollowingIds(userId, (ids) => {
      setFollowingIds(ids); setLoading(false); setError(null);
    }, (subscriptionError) => {
      setError(friendlyFirebaseError(subscriptionError)); setLoading(false);
    });
  }, [userId]);

  const following = useMemo(() => followingIds.map((id) => profiles.find((profile) => profile.uid === id)).filter((profile) => profile !== undefined), [followingIds, profiles]);
  const suggestedProfiles = useMemo(
    () => profiles
      .filter((profile) =>
        profile.status !== 'blocked'
        && profile.role === 'user'
        && profile.uid !== userId
        && !followingIds.includes(profile.uid),
      )
      .slice(0, 6),
    [followingIds, profiles, userId],
  );
  return {
    profiles,
    following,
    followingCount: followingIds.length,
    suggestedProfiles,
    loading: loading || profilesLoading,
    error: error ?? profilesError,
  };
}