import {
  addDoc, collection, deleteDoc, doc, documentId, getCountFromServer, getDoc, getDocs, limit, onSnapshot, orderBy, query, serverTimestamp, setDoc, startAfter,
  updateDoc, where, type DocumentData, type Query, type QueryConstraint, type QueryDocumentSnapshot, type Unsubscribe,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import type { Memory, MemoryInput, ModerationStatus, UserProfile } from '../types';
import { getBlockedWords } from './moderationService';
import { containsBlockedWord } from '../utils/contentFilter';

function mapMemory(id: string, data: Record<string, unknown>): Memory {
  const memory = { coverColor: '#A9B99A', coverEmojis: [], coverStickerUrls: [], coverStickers: [], ...data, id } as unknown as Memory;
  if (!memory.coverStickers.length) memory.coverStickers = [
    ...(memory.coverEmojis ?? []).map((url, index) => ({ id: `emoji-${index}`, url, kind: 'emoji' as const, x: .24 + (index % 3) * .27, y: .18 + (index % 4) * .19, z: index })),
    ...(memory.coverStickerUrls ?? []).map((url, index) => ({ id: `sticker-${index}`, url, kind: 'image' as const, x: .24 + (index % 3) * .27, y: .28 + (index % 4) * .19, z: index + 20 })),
  ];
  return memory;
}

export function newestFirst(memories: Memory[]): Memory[] {
  return [...memories].sort((a, b) => b.travelDate.localeCompare(a.travelDate));
}

export const MEMORY_PAGE_SIZE = 20;
export type MemoryPageCursor = QueryDocumentSnapshot<DocumentData>;
export interface MemoryPage {
  memories: Memory[];
  cursor: MemoryPageCursor | null;
  hasMore: boolean;
  totalCount: number | null;
}

async function getMemoryPage(baseQuery: Query, cursor: MemoryPageCursor | null): Promise<MemoryPage> {
  const constraints: QueryConstraint[] = [orderBy(documentId(), 'asc'), limit(MEMORY_PAGE_SIZE + 1)];
  if (cursor) constraints.splice(1, 0, startAfter(cursor));
  const [snapshot, countSnapshot] = await Promise.all([
    getDocs(query(baseQuery, ...constraints)),
    cursor ? Promise.resolve(null) : getCountFromServer(baseQuery),
  ]);
  const pageDocs = snapshot.docs.slice(0, MEMORY_PAGE_SIZE);
  return {
    memories: newestFirst(pageDocs.map((item) => mapMemory(item.id, item.data()))),
    cursor: pageDocs[pageDocs.length - 1] ?? null,
    hasMore: snapshot.docs.length > MEMORY_PAGE_SIZE,
    totalCount: countSnapshot?.data().count ?? null,
  };
}

export function getUserMemoriesPage(userId: string, viewerId: string | undefined, cursor: MemoryPageCursor | null = null): Promise<MemoryPage> {
  const baseQuery = viewerId === userId
    ? query(collection(db, 'memories'), where('userId', '==', userId))
    : query(collection(db, 'memories'), where('userId', '==', userId), where('moderationStatus', '==', 'approved'));
  if (viewerId === userId) return getMemoryPage(baseQuery, cursor);
  return getDoc(doc(db, 'publicProfiles', userId)).then((profileSnapshot) => {
    if (profileSnapshot.data()?.status === 'blocked') return { memories: [], cursor: null, hasMore: false, totalCount: 0 };
    return getMemoryPage(baseQuery, cursor);
  });
}

export function getPlaceMemoriesPage(placeId: string, cursor: MemoryPageCursor | null = null): Promise<MemoryPage> {
  const baseQuery = query(
    collection(db, 'memories'),
    where('placeId', '==', placeId),
    where('moderationStatus', '==', 'approved'),
  );
  return getMemoryPage(baseQuery, cursor);
}

export function subscribeUserMemories(
  userId: string,
  viewerId: string | undefined,
  onData: (memories: Memory[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  const memoriesQuery = viewerId === userId
    ? query(collection(db, 'memories'), where('userId', '==', userId))
    : query(collection(db, 'memories'), where('userId', '==', userId), where('moderationStatus', '==', 'approved'));
  if (viewerId === userId) {
    return onSnapshot(memoriesQuery, (snapshot) => {
      onData(newestFirst(snapshot.docs.map((item) => mapMemory(item.id, item.data()))));
    }, onError);
  }
  return onSnapshot(memoriesQuery, async (snapshot) => {
    try {
      const profileSnapshot = await getDoc(doc(db, 'publicProfiles', userId));
      onData(profileSnapshot.data()?.status === 'blocked'
        ? []
        : newestFirst(snapshot.docs.map((item) => mapMemory(item.id, item.data()))));
    } catch (error) {
      onError(error as Error);
    }
  }, onError);
}

export function subscribeAllMemories(
  onData: (memories: Memory[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(collection(db, 'memories'), (snapshot) => {
    onData(newestFirst(snapshot.docs.map((item) => mapMemory(item.id, item.data()))));
  }, onError);
}

export function subscribeFeedMemories(
  onData: (memories: Memory[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'memories'), where('moderationStatus', '==', 'approved')),
    async (snapshot) => {
      try {
        const mapped = snapshot.docs.map((item) => mapMemory(item.id, item.data()));
        const authorIds = [...new Set(mapped.map((memory) => memory.userId))];
        const profileSnapshots = await Promise.all(authorIds.map((id) => getDoc(doc(db, 'publicProfiles', id))));
        const blockedIds = new Set(profileSnapshots.filter((item) => item.data()?.status === 'blocked').map((item) => item.id));
        onData(newestFirst(mapped.filter((memory) => !blockedIds.has(memory.userId))));
      } catch (error) {
        onError(error as Error);
      }
    },
    onError,
  );
}

export function subscribePopularMemories(
  onData: (memories: Memory[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  let likeUnsubscribes: Unsubscribe[] = [];
  let memories: Memory[] = [];
  const likeCounts = new Map<string, number>();
  const publish = () => onData([...memories].sort((a, b) => (likeCounts.get(b.id) ?? 0) - (likeCounts.get(a.id) ?? 0)).slice(0, 10));
  const unsubscribeMemories = onSnapshot(query(collection(db, 'memories'), where('moderationStatus', '==', 'approved')), async (snapshot) => {
    likeUnsubscribes.forEach((unsubscribe) => unsubscribe());
    try {
      const mapped = snapshot.docs.map((item) => mapMemory(item.id, item.data()));
      const authorIds = [...new Set(mapped.map((memory) => memory.userId))];
      const profileSnapshots = await Promise.all(authorIds.map((id) => getDoc(doc(db, 'publicProfiles', id))));
      const blockedIds = new Set(profileSnapshots.filter((item) => item.data()?.status === 'blocked').map((item) => item.id));
      memories = mapped.filter((memory) => !blockedIds.has(memory.userId));
    } catch (error) {
      onError(error as Error);
      return;
    }
    likeCounts.clear();
    likeUnsubscribes = memories.map((memory) => onSnapshot(collection(db, 'memories', memory.id, 'likes'), (likesSnapshot) => {
      likeCounts.set(memory.id, likesSnapshot.size);
      publish();
    }, onError));
    publish();
  }, onError);
  return () => { unsubscribeMemories(); likeUnsubscribes.forEach((unsubscribe) => unsubscribe()); };
}

export async function getMemory(memoryId: string): Promise<Memory | null> {
  const snapshot = await getDoc(doc(db, 'memories', memoryId));
  return snapshot.exists() ? mapMemory(snapshot.id, snapshot.data()) : null;
}

export async function createMemory(author: Pick<UserProfile, 'uid' | 'name' | 'username' | 'photoUrl'>, input: MemoryInput): Promise<string> {
  const blocked = containsBlockedWord(`${input.title} ${input.story} ${input.learnings ?? ''}`, await getBlockedWords());
  if (blocked) throw new Error('A publicação contém um termo bloqueado. Revise o texto.');
  const reference = await addDoc(collection(db, 'memories'), {
    ...input, userId: author.uid, authorName: author.name, authorUsername: author.username, authorPhotoUrl: author.photoUrl, moderationStatus: 'approved',
    createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
  });
  return reference.id;
}

export async function updateMemory(memoryId: string, input: MemoryInput): Promise<void> {
  const blocked = containsBlockedWord(`${input.title} ${input.story} ${input.learnings ?? ''}`, await getBlockedWords());
  if (blocked) throw new Error('A publicação contém um termo bloqueado. Revise o texto.');
  await updateDoc(doc(db, 'memories', memoryId), { ...input, updatedAt: serverTimestamp() });
}

export async function setMemoryModeration(memoryId: string, status: ModerationStatus): Promise<void> {
  await updateDoc(doc(db, 'memories', memoryId), { moderationStatus: status, updatedAt: serverTimestamp() });
}

export async function removeMemory(memoryId: string): Promise<void> { await deleteDoc(doc(db, 'memories', memoryId)); }


export async function reportMemory(memoryId: string, reporterId: string, reason: string): Promise<void> {
  const reportRef = doc(db, 'memories', memoryId, 'reports', reporterId);
  const existing = await getDoc(reportRef);
  if (existing.exists()) throw new Error('Você já denunciou esta publicação.');
  await setDoc(reportRef, { reporterId, reason, createdAt: serverTimestamp() });
}
