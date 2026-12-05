import { AccessibleText as Text } from '../../components/AccessibleText';
import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Image, Modal, Pressable, StyleSheet, View } from 'react-native';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import { useNavigation, useRoute, type NavigationProp, type ParamListBase, type RouteProp } from '@react-navigation/native';
import { EmptyScrapbook, FormField, JournalHeader, LoadingScrapbook, MemoryCard, NotebookSection, PrimaryButton, ScrapbookScreen, SecondaryButton } from '../../components';
import { useAuth } from '../../contexts/AuthContext';
import { subscribePlaceMemories } from '../../services/memoryService';
import { getPlace } from '../../services/placeService';
import { colors, spacing } from '../../theme/palette';
import type { Memory, Place } from '../../types';
import { friendlyFirebaseError } from '../../utils/firebaseErrors';
import { formatDate } from '../../utils/format';
import { matchesSearch } from '../../utils/search';
import { localDateString } from '../../utils/validation';

type DetailsRoute = RouteProp<{ PlaceDetails: { placeId: string } }, 'PlaceDetails'>;

const ratingOptions = ['Todas', '1 estrela', '2 estrelas', '3 estrelas', '4 estrelas', '5 estrelas'];

function RatingSelect({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const [visible, setVisible] = useState(false);
  const selectedLabel = value === 'Todas' ? 'Todas as estrelas' : value;

  return (
    <View style={styles.ratingSelect}>
      <Text style={styles.filterLabel}>Número de estrelas</Text>
      <Pressable
        onPress={() => setVisible(true)}
        style={styles.selectButton}
        accessibilityRole="button"
        accessibilityLabel={`Filtrar por estrelas: ${selectedLabel}`}
      >
        <Text style={styles.selectValue}>{selectedLabel}</Text>
        <Text style={styles.selectChevron}>⌄</Text>
      </Pressable>
      <Modal visible={visible} transparent animationType="fade" onRequestClose={() => setVisible(false)}>
        <View style={styles.selectBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setVisible(false)} accessibilityLabel="Fechar seleção de estrelas" />
          <View style={styles.selectMenu}>
            <Text style={styles.selectTitle}>Filtrar por estrelas</Text>
            {ratingOptions.map((option) => (
              <Pressable
                key={option}
                onPress={() => { onChange(option); setVisible(false); }}
                style={[styles.selectOption, value === option && styles.selectOptionActive]}
                accessibilityRole="button"
                accessibilityState={{ selected: value === option }}
              >
                <Text style={[styles.selectOptionText, value === option && styles.selectOptionTextActive]}>
                  {option === 'Todas' ? 'Todas as estrelas' : option}
                </Text>
                {value === option ? <Text style={styles.selectCheck}>✓</Text> : null}
              </Pressable>
            ))}
            <SecondaryButton label="Cancelar" onPress={() => setVisible(false)} />
          </View>
        </View>
      </Modal>
    </View>
  );
}

export function PlaceDetailsScreen() {
  const { params } = useRoute<DetailsRoute>();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const { account } = useAuth();
  const [place, setPlace] = useState<Place | null>(null);
  const [memories, setMemories] = useState<Memory[]>([]);
  const [loading, setLoading] = useState(true);
  const [reviewSearch, setReviewSearch] = useState('');
  const [ratingFilter, setRatingFilter] = useState('Todas');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [datePicker, setDatePicker] = useState<'start' | 'end' | null>(null);
  const isCompany = account?.role === 'company';

  useEffect(() => {
    getPlace(params.placeId).then(setPlace).catch((error) => Alert.alert('Lugar', friendlyFirebaseError(error))).finally(() => setLoading(false));
    return subscribePlaceMemories(params.placeId, setMemories, () => undefined);
  }, [params.placeId]);

  const visibleMemories = useMemo(() => memories.filter((memory) => {
    if (!isCompany) return true;
    const matchesText = matchesSearch(reviewSearch, memory.authorName, `@${memory.authorUsername}`, memory.title);
    const matchesRating = ratingFilter === 'Todas' || memory.rating === Number(ratingFilter.split(' ')[0]);
    return matchesText && matchesRating && (!startDate || memory.travelDate >= startDate) && (!endDate || memory.travelDate <= endDate);
  }), [endDate, isCompany, memories, ratingFilter, reviewSearch, startDate]);
  const hasReviewFilters = Boolean(reviewSearch.trim() || ratingFilter !== 'Todas' || startDate || endDate);
  const datePickerValue = datePicker === 'start' && startDate
    ? new Date(`${startDate}T12:00:00`)
    : datePicker === 'end' && endDate
      ? new Date(`${endDate}T12:00:00`)
      : new Date();
  const confirmDate = (date: Date) => {
    const value = localDateString(date);
    if (datePicker === 'start') setStartDate(value);
    if (datePicker === 'end') setEndDate(value);
    setDatePicker(null);
  };

  if (loading) return <ScrapbookScreen><LoadingScrapbook label="Abrindo o guia de viagem..." /></ScrapbookScreen>;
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
        <View style={styles.filters}>
          <FormField label="Pesquisar avaliações" value={reviewSearch} onChangeText={setReviewSearch} placeholder="Nome, @usuário ou memória" autoCapitalize="none" />
          <RatingSelect value={ratingFilter} onChange={setRatingFilter} />
          <Text style={styles.filterLabel}>Período da viagem</Text>
          <View style={styles.dateRange}>
            <View style={styles.dateField}>
              <Text style={styles.filterLabel}>De</Text>
              <Pressable onPress={() => setDatePicker('start')} style={styles.dateButton} accessibilityRole="button" accessibilityLabel={`Data inicial: ${startDate ? formatDate(startDate) : 'qualquer data'}`}>
                <Text style={styles.dateButtonText}>{startDate ? formatDate(startDate) : 'Qualquer data'}</Text>
              </Pressable>
            </View>
            <View style={styles.dateField}>
              <Text style={styles.filterLabel}>Até</Text>
              <Pressable onPress={() => setDatePicker('end')} style={styles.dateButton} accessibilityRole="button" accessibilityLabel={`Data final: ${endDate ? formatDate(endDate) : 'qualquer data'}`}>
                <Text style={styles.dateButtonText}>{endDate ? formatDate(endDate) : 'Qualquer data'}</Text>
              </Pressable>
            </View>
          </View>
          {hasReviewFilters ? <SecondaryButton label="Limpar filtros" onPress={() => { setReviewSearch(''); setRatingFilter('Todas'); setStartDate(''); setEndDate(''); }} /> : null}
          <DateTimePickerModal
            isVisible={datePicker !== null}
            mode="date"
            date={datePickerValue}
            minimumDate={datePicker === 'end' && startDate ? new Date(`${startDate}T12:00:00`) : undefined}
            maximumDate={datePicker === 'start' && endDate ? new Date(`${endDate}T12:00:00`) : undefined}
            locale="pt-BR"
            confirmTextIOS="Confirmar"
            cancelTextIOS="Cancelar"
            onConfirm={confirmDate}
            onCancel={() => setDatePicker(null)}
          />
        </View>
      ) : null}
      {visibleMemories.length ? visibleMemories.map((memory) => <MemoryCard key={memory.id} memory={memory} onPress={() => navigation.navigate('MemoryDetails', { memoryId: memory.id })} />) : (
        <EmptyScrapbook
          title={isCompany && hasReviewFilters ? 'Nenhuma avaliação encontrada' : 'Primeira página em branco'}
          message={isCompany && hasReviewFilters ? 'Tente ajustar os filtros para encontrar avaliações.' : 'Ainda não há memórias publicadas para este lugar.'}
        />
      )}
    </ScrapbookScreen>
  );
}

const styles = StyleSheet.create({
  filters: { gap: spacing.md, padding: spacing.md, backgroundColor: colors.paperLight, borderColor: colors.line, borderWidth: 1, borderRadius: 12 },
  ratingSelect: { gap: spacing.sm },
  selectButton: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.md, borderWidth: 1, borderBottomWidth: 2, borderColor: colors.line, borderRadius: 8, backgroundColor: colors.paperLight },
  selectValue: { color: colors.ink, fontSize: 14 },
  selectChevron: { color: colors.mossDark, fontSize: 20, fontWeight: '800' },
  selectBackdrop: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: spacing.lg, backgroundColor: 'rgba(24, 32, 25, 0.45)' },
  selectMenu: { width: '100%', maxWidth: 420, gap: spacing.sm, padding: spacing.lg, borderWidth: 1, borderBottomWidth: 3, borderColor: colors.ink, borderRadius: 14, backgroundColor: colors.paperLight },
  selectTitle: { marginBottom: spacing.xs, color: colors.ink, fontSize: 20, fontWeight: '800' },
  selectOption: { minHeight: 46, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.md, borderRadius: 8 },
  selectOptionActive: { backgroundColor: colors.lavender },
  selectOptionText: { color: colors.inkSoft, fontSize: 15 },
  selectOptionTextActive: { color: colors.mossDark, fontWeight: '800' },
  selectCheck: { color: colors.mossDark, fontSize: 17, fontWeight: '900' },
  filterLabel: { color: colors.ink, fontSize: 13, fontWeight: '800' },
  dateRange: { flexDirection: 'row', gap: spacing.sm },
  dateField: { flex: 1, gap: spacing.xs },
  dateButton: { minHeight: 48, justifyContent: 'center', paddingHorizontal: spacing.md, borderWidth: 1, borderBottomWidth: 2, borderColor: colors.line, borderRadius: 8, backgroundColor: colors.paperLight },
  dateButtonText: { color: colors.ink, fontSize: 14 },
  cover: { width: '100%', height: 240, borderRadius: 18, backgroundColor: '#DDE5D5' },
  text: { color: colors.inkSoft, lineHeight: 22 },
});
