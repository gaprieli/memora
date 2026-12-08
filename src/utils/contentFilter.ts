import { Profanity, profaneWords } from '@2toad/profanity';

const englishWords = [
  'asshole', 'assholes', 'bastard', 'bastards', 'bitch', 'bitches', 'bullshit',
  'cock', 'cocks', 'cunt', 'cunts', 'damn', 'damned', 'dick', 'dicks', 'dickhead',
  'fuck', 'fucked', 'fucker', 'fuckers', 'fucking', 'fucks', 'motherfucker',
  'motherfuckers', 'piss', 'pissed', 'prick', 'shit', 'shits', 'shitty', 'twat',
].map(normalizeBlockedWord);
const portugueseWords = [
  'bosta', 'bostas', 'buceta', 'bucetas', 'cacete', 'caralho', 'caralhos', 'cu',
  'cuzão', 'cuzona', 'desgraça', 'desgraçado', 'desgraçada', 'foda', 'foda-se',
  'fodase', 'fode', 'foder', 'fodendo', 'fodido', 'fodida', 'fodidos', 'fodidas',
  'filho da puta', 'filha da puta', 'filhos da puta', 'filhas da puta', 'merda',
  'merdas', 'porra', 'pqp', 'puta', 'puto', 'putas', 'putos', 'vai se foder',
  'vai tomar no cu', 'vsf',
].map(normalizeBlockedWord);
const dependencyWords = [
  ...(profaneWords.get('en') ?? []),
  ...(profaneWords.get('pt') ?? []),
].map(normalizeBlockedWord);
export const DEFAULT_BLOCKED_WORDS = [...new Set([...englishWords, ...portugueseWords])];
const defaultWordSet = new Set(DEFAULT_BLOCKED_WORDS.map(normalizeBlockedWord));
const filterCache = new Map<string, Profanity>();

export const DEFAULT_BLOCKED_WORD_COUNTS = {
  en: englishWords.length,
  pt: portugueseWords.length,
};

export function normalizeBlockedWord(value: string): string {
  return value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR').trim();
}

function normalizeForDetection(value: string, ambiguousOne: 'i' | 'l', replaceSymbols: boolean): string {
  let normalized = normalizeBlockedWord(value)
    .replace(/[\u200B-\u200F\u2060\uFEFF]/g, '')
    .replace(/0/g, 'o')
    .replace(/1/g, ambiguousOne)
    .replace(/2/g, 'z')
    .replace(/3/g, 'e')
    .replace(/4/g, 'a')
    .replace(/5/g, 's')
    .replace(/6|9/g, 'g')
    .replace(/7/g, 't')
    .replace(/8/g, 'b');
  if (replaceSymbols) {
    normalized = normalized
      .replace(/@/g, 'a')
      .replace(/\$/g, 's')
      .replace(/!/g, 'i')
      .replace(/\|/g, ambiguousOne)
      .replace(/\+/g, 't');
  }
  return normalized.replace(/([a-z0-9])[^a-z0-9\s]+(?=[a-z0-9])/g, '$1');
}

function textVariants(value: string): string[] {
  const variants = new Set<string>();
  const normalized = normalizeBlockedWord(value).replace(/[\u200B-\u200F\u2060\uFEFF]/g, '');
  variants.add(normalized);
  variants.add(normalized.replace(/([a-z0-9])\1+/g, '$1'));
  for (const ambiguousOne of ['i', 'l'] as const) {
    for (const replaceSymbols of [false, true]) {
      const leetspeak = normalizeForDetection(normalized, ambiguousOne, replaceSymbols);
      variants.add(leetspeak);
      variants.add(leetspeak.replace(/([a-z0-9])\1+/g, '$1'));
    }
  }
  return [...variants];
}

function getFilter(words: readonly string[]): Profanity {
  const customWords = [...new Set(words.map(normalizeBlockedWord).filter(Boolean))].sort();
  const cacheKey = JSON.stringify(customWords);
  const cached = filterCache.get(cacheKey);
  if (cached) return cached;

  const filter = new Profanity({
    languages: ['en', 'pt'],
    wholeWord: true,
    unicodeWordBoundaries: false,
  });
  filter.removeWords(dependencyWords);
  filter.addWords([...DEFAULT_BLOCKED_WORDS, ...customWords]);
  if (filterCache.size >= 8) filterCache.clear();
  filterCache.set(cacheKey, filter);
  return filter;
}

export function isDefaultBlockedWord(value: string): boolean {
  return defaultWordSet.has(normalizeBlockedWord(value));
}

export function containsBlockedWord(text: string, words: readonly string[]): boolean {
  const filter = getFilter(words);
  return textVariants(text).some((variant) => filter.exists(variant));
}
