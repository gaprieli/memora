import { addDoc, collection, deleteDoc, doc, getDocs, onSnapshot, serverTimestamp, type Unsubscribe } from 'firebase/firestore';
import { db } from '../config/firebase';
import { isDefaultBlockedWord, normalizeBlockedWord } from '../utils/contentFilter';

export interface BlockedWord { id: string; word: string; }
export function subscribeBlockedWords(onData: (words: BlockedWord[]) => void, onError: (error: Error) => void): Unsubscribe {
  return onSnapshot(collection(db, 'blockedWords'), (snapshot) => onData(snapshot.docs.map((item) => ({ id: item.id, word: String(item.data().word ?? '') }))), onError);
}
export async function getBlockedWords(): Promise<string[]> {
  const snapshot = await getDocs(collection(db, 'blockedWords'));
  return snapshot.docs.map((item) => String(item.data().word ?? '')).filter(Boolean);
}
export async function addBlockedWord(word: string): Promise<void> {
  const storedWord = word.trim().toLocaleLowerCase('pt-BR');
  const normalized = normalizeBlockedWord(storedWord);
  if (storedWord.length < 2) throw new Error('Digite uma palavra com pelo menos 2 caracteres.');
  if (isDefaultBlockedWord(normalized)) throw new Error('Essa palavra já está incluída na lista padrão.');
  const current = await getDocs(collection(db, 'blockedWords'));
  if (current.docs.some((item) => normalizeBlockedWord(String(item.data().word ?? '')) === normalized)) throw new Error('Essa palavra já está cadastrada.');
  await addDoc(collection(db, 'blockedWords'), { word: storedWord, createdAt: serverTimestamp() });
}
export async function removeBlockedWord(id: string): Promise<void> { await deleteDoc(doc(db, 'blockedWords', id)); }
export async function countMemoryReports(memoryId: string): Promise<number> {
  const snapshot = await getDocs(collection(db, 'memories', memoryId, 'reports'));
  return snapshot.size;
}
