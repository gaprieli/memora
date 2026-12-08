import { collection, doc, getDoc, getDocs, onSnapshot, query, serverTimestamp, updateDoc, where, writeBatch, type Unsubscribe } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { db } from '../config/firebase';
import type { AppAccount, Company, UserProfile } from '../types';
import { ensureUsername, normalizeUsername } from './usernameService';

export async function getAccount(uid: string): Promise<AppAccount | null> {
  const userSnapshot = await getDoc(doc(db, 'users', uid));
  if (!userSnapshot.exists()) return null;
  const rawProfile = { uid, ...userSnapshot.data() } as UserProfile;
  const username = rawProfile.username || await ensureUsername(uid, rawProfile.role === 'company' ? 'company' : 'user');
  const profile = { ...rawProfile, username };
  if (profile.role !== 'company') return profile;
  const companySnapshot = await getDoc(doc(db, 'companies', uid));
  const company = companySnapshot.exists()
    ? ({ uid, ...companySnapshot.data() } as Company)
    : null;
  return { ...profile, company };
}

export async function updateTravelerProfile(
  uid: string,
  values: Pick<UserProfile, 'name' | 'username' | 'bio' | 'birthDate' | 'photoUrl'>,
): Promise<void> {
  const previousPhotoUrl = await updateUsernameAndProfile(uid, values.username, (batch) => {
    batch.update(doc(db, 'users', uid), { name: values.name, username: values.username, bio: values.bio, birthDate: values.birthDate, photoUrl: values.photoUrl, updatedAt: serverTimestamp() });
    batch.set(doc(db, 'publicProfiles', uid), { uid, name: values.name, username: values.username, bio: values.bio, photoUrl: values.photoUrl, role: 'user', status: 'active' }, { merge: true });
  });
  if (previousPhotoUrl !== values.photoUrl) await syncMemoryAuthorPhotos(uid, values.photoUrl);
}

export async function updateCompanyProfile(
  uid: string,
  values: Pick<Company, 'name' | 'username' | 'cnpj' | 'phone' | 'address'> & { photoUrl: string },
): Promise<void> {
  const { photoUrl, ...companyValues } = values;
  await updateUsernameAndProfile(uid, values.username, (batch) => {
    batch.update(doc(db, 'companies', uid), { ...companyValues, updatedAt: serverTimestamp() });
    batch.update(doc(db, 'users', uid), { name: values.name, username: values.username, photoUrl, updatedAt: serverTimestamp() });
    batch.set(doc(db, 'publicProfiles', uid), { uid, name: values.name, username: values.username, photoUrl, role: 'company', status: 'active' }, { merge: true });
  });
}

async function updateUsernameAndProfile(uid: string, usernameValue: string, updateProfile: (batch: ReturnType<typeof writeBatch>) => void): Promise<string> {
  const username = normalizeUsername(usernameValue);
  const userSnapshot = await getDoc(doc(db, 'users', uid));
  const userData = userSnapshot.data();
  const previousUsername = normalizeUsername((userData?.username as string | undefined) ?? '');
  const previousPhotoUrl = typeof userData?.photoUrl === 'string' ? userData.photoUrl : '';
  const batch = writeBatch(db);
  if (username !== previousUsername) {
    const previousUsernameSnapshot = previousUsername ? await getDoc(doc(db, 'usernames', previousUsername)) : null;
    if (previousUsernameSnapshot?.exists() && previousUsernameSnapshot.data().uid === uid) batch.delete(previousUsernameSnapshot.ref);
    const usernameSnapshot = await getDoc(doc(db, 'usernames', username));
    if (usernameSnapshot.exists() && usernameSnapshot.data().uid !== uid) throw new Error('Nome de usuário indisponível.');
    if (!usernameSnapshot.exists()) batch.set(doc(db, 'usernames', username), { uid, role: userSnapshot.data()?.role });
  }
  updateProfile(batch);
  await batch.commit();
  const email = userSnapshot.data()?.email as string | undefined;
  if (email) await AsyncStorage.setItem(`memora-login:${username}`, email.toLowerCase());
  return previousPhotoUrl;
}

async function syncMemoryAuthorPhotos(uid: string, photoUrl: string): Promise<void> {
  const snapshot = await getDocs(query(collection(db, 'memories'), where('userId', '==', uid)));
  const staleMemories = snapshot.docs.filter((memory) => memory.data().authorPhotoUrl !== photoUrl);

  for (let offset = 0; offset < staleMemories.length; offset += 450) {
    const batch = writeBatch(db);
    staleMemories.slice(offset, offset + 450).forEach((memory) => {
      batch.update(memory.ref, { authorPhotoUrl: photoUrl });
    });
    await batch.commit();
  }
}

export async function getPublicProfile(uid: string) {
  const profileSnapshot = await getDoc(doc(db, 'publicProfiles', uid));
  if (!profileSnapshot.exists() || profileSnapshot.data().status === 'blocked') return null;
  return profileSnapshot.data() as import('../types').PublicProfile;
}

export function subscribePublicProfile(
  uid: string,
  onData: (profile: import('../types').PublicProfile | null) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(doc(db, 'publicProfiles', uid), async (snapshot) => {
    try {
      if (!snapshot.exists()) {
        onData(null);
        return;
      }
      if (snapshot.data()?.status === 'blocked') {
        onData(null);
        return;
      }
      onData(snapshot.data() as import('../types').PublicProfile);
    } catch (error) {
      onError(error as Error);
    }
  }, onError);
}

export function subscribePublicProfiles(
  onData: (profiles: import('../types').PublicProfile[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(collection(db, 'publicProfiles'), async (snapshot) => {
    try {
      const profiles = snapshot.docs
        .map((item) => item.data() as import('../types').PublicProfile)
        .filter((profile) => profile.status !== 'blocked');
      onData(profiles);
    } catch (error) {
      onError(error as Error);
    }
  }, onError);
}
