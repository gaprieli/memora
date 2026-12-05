import { useCallback, useEffect, useRef, useState } from 'react';
import { getUserMemoriesPage, newestFirst, subscribeFeedMemories, subscribePopularMemories, subscribeUserMemories, type MemoryPageCursor } from '../services/memoryService';
import type { Memory } from '../types';
import { friendlyFirebaseError } from '../utils/firebaseErrors';

export function usePaginatedUserMemories(userId?: string, viewerId?: string) {
  const [memories, setMemories] = useState<Memory[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [cursor, setCursor] = useState<MemoryPageCursor | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(Boolean(userId));
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
  const [retryVersion, setRetryVersion] = useState(0);
  const requestId = useRef(0);

  useEffect(() => {
    let active = true;
    const currentRequestId = ++requestId.current;
    const invalidateRequest = () => {
      active = false;
      if (requestId.current === currentRequestId) requestId.current += 1;
    };
    if (!userId) {
      setMemories([]);
      setTotalCount(0);
      setHasMore(false);
      setLoadingMore(false);
      setError(null);
      setLoadMoreError(null);
      setLoading(false);
      return invalidateRequest;
    }
    setLoading(true);
    setError(null);
    setLoadMoreError(null);
    setMemories([]);
    setTotalCount(0);
    setCursor(null);
    setHasMore(false);
    setLoadingMore(false);
    getUserMemoriesPage(userId, viewerId).then((page) => {
      if (!active) return;
      setMemories(newestFirst(page.memories));
      setCursor(page.cursor);
      setHasMore(page.hasMore);
      setTotalCount(page.totalCount ?? page.memories.length);
    }).catch((loadError) => {
      if (active) setError(friendlyFirebaseError(loadError));
    }).finally(() => {
      if (active) setLoading(false);
    });
    return invalidateRequest;
  }, [retryVersion, userId, viewerId]);

  const loadMore = useCallback(async () => {
    if (!userId || !cursor || !hasMore || loadingMore) return;
    const currentRequestId = requestId.current;
    setLoadingMore(true);
    setLoadMoreError(null);
    try {
      const page = await getUserMemoriesPage(userId, viewerId, cursor);
      if (currentRequestId !== requestId.current) return;
      setMemories((current) => newestFirst([...current, ...page.memories]));
      setCursor(page.cursor);
      setHasMore(page.hasMore);
    } catch (loadError) {
      if (currentRequestId === requestId.current) setLoadMoreError(friendlyFirebaseError(loadError));
    } finally {
      if (currentRequestId === requestId.current) setLoadingMore(false);
    }
  }, [cursor, hasMore, loadingMore, userId, viewerId]);

  const retry = useCallback(() => setRetryVersion((value) => value + 1), []);

  return { memories, totalCount, loading, error, hasMore, loadingMore, loadMore, loadMoreError, retry };
}

export function useUserMemories(userId?: string, viewerId?: string) {
  const [memories, setMemories] = useState<Memory[]>([]);
  const [loading, setLoading] = useState(Boolean(userId));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) { setLoading(false); return; }
    return subscribeUserMemories(userId, viewerId, (items) => {
      setMemories(items); setLoading(false); setError(null);
    }, (subscriptionError) => {
      setError(friendlyFirebaseError(subscriptionError)); setLoading(false);
    });
  }, [userId, viewerId]);

  return { memories, loading, error };
}

export function useFeedMemories() {
  const [memories, setMemories] = useState<Memory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => subscribeFeedMemories((items) => {
    setMemories(items); setLoading(false); setError(null);
  }, (subscriptionError) => {
    setError(friendlyFirebaseError(subscriptionError)); setLoading(false);
  }), []);

  return { memories, loading, error };
}

export function usePopularMemories() {
  const [memories, setMemories] = useState<Memory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => subscribePopularMemories((items) => {
    setMemories(items); setLoading(false); setError(null);
  }, (subscriptionError) => {
    setError(friendlyFirebaseError(subscriptionError)); setLoading(false);
  }), []);

  return { memories, loading, error };
}
