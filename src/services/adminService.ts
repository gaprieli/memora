import { collection, doc, getDocs, onSnapshot, serverTimestamp, setDoc, updateDoc, writeBatch, type Unsubscribe } from 'firebase/firestore';
import { db } from '../config/firebase';
import type { Company, CompanyStatus, UserProfile } from '../types';

export function subscribeUsers(onData: (users: UserProfile[]) => void, onError: (error: Error) => void): Unsubscribe {
  return onSnapshot(collection(db, 'users'), (snapshot) => {
    onData(snapshot.docs.map((item) => ({ uid: item.id, ...item.data() } as UserProfile)));
  }, onError);
}

export function subscribeCompanies(onData: (companies: Company[]) => void, onError: (error: Error) => void): Unsubscribe {
  return onSnapshot(collection(db, 'companies'), (snapshot) => {
    onData(snapshot.docs.map((item) => ({ uid: item.id, ...item.data() } as Company)));
  }, onError);
}

export async function setUserBlocked(uid: string, blocked: boolean): Promise<void> {
  const status = blocked ? 'blocked' : 'active';
  await Promise.all([
    updateDoc(doc(db, 'users', uid), { status, updatedAt: serverTimestamp() }),
    setDoc(doc(db, 'publicProfiles', uid), { status }, { merge: true }),
  ]);
}

export async function syncPublicProfilesWithUsers(users: UserProfile[]): Promise<void> {
  const profileSnapshot = await getDocs(collection(db, 'publicProfiles'));
  const userIds = new Set(users.map((user) => user.uid));
  const profilesToDelete = profileSnapshot.docs.filter((profile) => !userIds.has(profile.id));
  const profilesToUpdate = users.filter((user) => user.role !== 'admin');

  for (let offset = 0; offset < profilesToUpdate.length; offset += 450) {
    const batch = writeBatch(db);
    profilesToUpdate.slice(offset, offset + 450).forEach((user) => {
      batch.set(doc(db, 'publicProfiles', user.uid), {
        uid: user.uid,
        name: user.name,
        username: user.username,
        photoUrl: user.photoUrl,
        bio: user.bio,
        role: user.role,
        status: user.status,
      }, { merge: true });
    });
    await batch.commit();
  }
  for (let offset = 0; offset < profilesToDelete.length; offset += 450) {
    const batch = writeBatch(db);
    profilesToDelete.slice(offset, offset + 450).forEach((profile) => batch.delete(profile.ref));
    await batch.commit();
  }
}

export async function setCompanyStatus(uid: string, status: CompanyStatus): Promise<void> {
  await updateDoc(doc(db, 'companies', uid), { status, updatedAt: serverTimestamp() });
}
