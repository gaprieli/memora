import { AccessibleText as Text } from '../../components/AccessibleText';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { useNavigation, useRoute, type NavigationProp, type ParamListBase, type RouteProp } from '@react-navigation/native';
import { EmptyScrapbook, JournalHeader, LoadingScrapbook, MemoryCard, MemorySearchFilters, NotebookSection, PrimaryButton, ScrapbookScreen, SecondaryButton } from '../../components';
import { useAuth } from '../../contexts/AuthContext';
import { getPlaceMemoriesPage, newestFirst, type MemoryPageCursor } from '../../services/memoryService';
import { getPlace } from '../../services/placeService';
import { colors } from '../../theme/palette';
import type { Place } from '../../types';
import { friendlyFirebaseError } from '../../utils/firebaseErrors';
import { filterMemories } from '../../utils/memorySearch';

type DetailsRoute = RouteProp<{ PlaceDetails: { placeId: string } }, 'PlaceDetails'>;

export function PlaceDetailsScreen() {
  const { params } = useRoute<DetailsRoute>();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const { account } = useAuth();
  const [place, setPlace] = useState<Place | null>(null);
  const [placeLoading, setPlaceLoading] = useState(true);
  const [placeError, setPlaceError] = useState<string | null>(null);
  const [placeRetry, setPlaceRetry] = useState(0);
  const [memories, setMemories] = useState<import('../../types').Memory[]>([]);
  const [memoryLoading, setMemoryLoading] = useState(true);
  const [memoryError, setMemoryError] = useState<string | null>(null);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
  const [retryMemories, setRetryMemories] = useState(0);
  const [nextCursor, setNextCursor] = useState<MemoryPageCursor | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const memoryRequestId = useRef(0);
  const [reviewSearch, setReviewSearch] = useState('');
  const [ratingFilter, setRatingFilter] = useState<number | null>(null);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const isCompany = account?.role === 'company';

  useEffect(() => {
    let active = true;
    setPlaceLoading(true);
    setPlaceError(null);
    getPlace(params.placeId).then((nextPlace) => {
      if (active) setPlace(nextPlace);
    }).catch((error) => {
      if (active) setPlaceError(friendlyFirebaseError(error));
    }).finally(() => {
      if (active) setPlaceLoading(false);
    });
    return () => { active = false; };
  }, [params.placeId, placeRetry]);

  useEffect(() => {
    let active = true;
    const currentRequestId = ++memoryRequestId.current;
    const invalidateRequest = () => {
      active = false;
      if (memoryRequestId.current === currentRequestId) memoryRequestId.current += 1;
    };
    setMemoryLoading(true);
    setMemoryError(null);
    setLoadMoreError(null);
    setMemories([]);
    setNextCursor(null);
    setHasMore(false);
    setLoadingMore(false);
    getPlaceMemoriesPage(params.placeId).then((page) => {
      if (!active) return;
      setMemories(newestFirst(page.memories));
      setNextCursor(page.cursor);
      setHasMore(page.hasMore);
    }).catch((error) => {
      if (active) setMemoryError(friendlyFirebaseError(error));
    }).finally(() => {
      if (active) setMemoryLoading(false);
    });
    return invalidateRequest;
  }, [params.placeId, retryMemories]);

  const loadMoreMemories = useCallback(async () => {
    if (!nextCursor || !hasMore || loadingMore) return;
    const currentRequestId = memoryRequestId.current;
    setLoadingMore(true);
    setLoadMoreError(null);
    try {
      const page = await getPlaceMemoriesPage(params.placeId, nextCursor);
      if (currentRequestId !== memoryRequestId.current) return;
      setMemories((current) => newestFirst([...current, ...page.memories]));
      setNextCursor(page.cursor);
      setHasMore(page.hasMore);
    } catch (error) {
      if (currentRequestId === memoryRequestId.current) setLoadMoreError(friendlyFirebaseError(error));
    } finally {
      if (currentRequestId === memoryRequestId.current) setLoadingMore(false);
    }
  }, [hasMore, loadingMore, nextCursor, params.placeId]);

  const filters = { search: reviewSearch, startDate, endDate, rating: ratingFilter };
  const visibleMemories = useMemo(
    () => isCompany ? filterMemories(memories, filters) : memories,
    [endDate, isCompany, memories, ratingFilter, reviewSearch, startDate],
  );
  const hasReviewFilters = Boolean(reviewSearch.trim() || ratingFilter !== null || startDate || endDate);

  if (placeLoading) return <ScrapbookScreen><LoadingScrapbook label="Abrindo o guia de viagem..." /></ScrapbookScreen>;
  if (placeError) return <ScrapbookScreen><EmptyScrapbook title="Não foi possível carregar" message={placeError} actionLabel="Tentar novamente" onAction={() => setPlaceRetry((value) => value + 1)} /></ScrapbookScreen>;
  if (!place) return <ScrapbookScreen><EmptyScrapbook title="Lugar não encontrado" message="Este cartão-postal não está mais disponível." /></ScrapbookScreen>;

  return (
    <ScrapbookScreen>
      <JournalHeader eyebrow={[place.city, place.state, place.country].filter(Boolean).join(' · ')} title={place.name} subtitle={place.location} />
      {place.photoUrl ? <Image source={{ uri: place.photoUrl }} style={styles.cover} accessibilityLabel={`Foto de ${place.name}`} /> : null}
      <NotebookSection title="Sobre este lugar"><Text style={styles.text}>{place.description}</Text></NotebookSection>
      <NotebookSection title="Responsável"><Text style={styles.text}>{place.companyName || 'Empresa não informada'}</Text></NotebookSection>
      {account?.role === 'user' ? <PrimaryButton label="Criar memória neste lugar" onPress={() => navigation.navigate('CreateMemory', { placeId: place.id })} /> : null}
      <JournalHeader title={isCompany ? 'Avaliações do lugar' : 'Memórias publicadas'} subtitle={isCompany ? 'Pesquise por perfil ou memória e filtre por período e estrelas.' : 'Relatos de viajantes que passaram por aqui.'} />
      {isCompany ? (
        <MemorySearchFilters
          search={reviewSearch}
          onSearchChange={setReviewSearch}
          startDate={startDate}
          onStartDateChange={setStartDate}
          endDate={endDate}
          onEndDateChange={setEndDate}
          rating={ratingFilter}
          onRatingChange={setRatingFilter}
          searchLabel="Pesquisar avaliações"
          searchPlaceholder="Nome, @usuário ou memória"
        />
      ) : null}
      {memoryLoading ? <LoadingScrapbook label="Carregando avaliações..." /> : memoryError ? (
        <EmptyScrapbook title="Não foi possível carregar as avaliações" message={memoryError} actionLabel="Tentar novamente" onAction={() => setRetryMemories((value) => value + 1)} />
      ) : visibleMemories.length ? visibleMemories.map((memory) => <MemoryCard key={memory.id} memory={memory} onPress={() => navigation.navigate('MemoryDetails', { memoryId: memory.id })} />) : (
        <EmptyScrapbook
          title={isCompany && hasReviewFilters ? 'Nenhuma avaliação encontrada' : 'Primeira página em branco'}
          message={isCompany && hasReviewFilters
            ? hasMore ? 'Nenhuma avaliação corresponde aos filtros carregados. Carregue mais para continuar procurando.' : 'Tente ajustar os filtros para encontrar avaliações.'
            : 'Ainda não há memórias publicadas para este lugar.'}
        />
      )}
      {!memoryLoading && !memoryError && hasMore ? <SecondaryButton label="Carregar mais avaliações" onPress={loadMoreMemories} loading={loadingMore} /> : null}
      {loadMoreError ? <EmptyScrapbook title="Não foi possível carregar mais" message={loadMoreError} actionLabel="Tentar novamente" onAction={loadMoreMemories} /> : null}
    </ScrapbookScreen>
  );
}

const styles = StyleSheet.create({
  cover: { width: '100%', height: 240, borderRadius: 18, backgroundColor: '#DDE5D5' },
  text: { color: colors.inkSoft, lineHeight: 22 },
});
