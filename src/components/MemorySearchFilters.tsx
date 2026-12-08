import { AccessibleText as Text } from './AccessibleText';
import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import { useAccessibility } from '../contexts/AccessibilityContext';
import { colors, spacing } from '../theme/palette';
import { formatDate } from '../utils/format';
import { localDateString } from '../utils/validation';
import { FormField, SecondaryButton } from './Scrapbook';

const ratingOptions: { value: number | null; label: string }[] = [
  { value: null, label: 'Todas as estrelas' },
  { value: 1, label: '1 estrela' },
  { value: 2, label: '2 estrelas' },
  { value: 3, label: '3 estrelas' },
  { value: 4, label: '4 estrelas' },
  { value: 5, label: '5 estrelas' },
];

interface MemorySearchFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  startDate: string;
  onStartDateChange: (value: string) => void;
  endDate: string;
  onEndDateChange: (value: string) => void;
  rating: number | null;
  onRatingChange: (value: number | null) => void;
  searchLabel: string;
  searchPlaceholder: string;
}

export function MemorySearchFilters({
  search,
  onSearchChange,
  startDate,
  onStartDateChange,
  endDate,
  onEndDateChange,
  rating,
  onRatingChange,
  searchLabel,
  searchPlaceholder,
}: MemorySearchFiltersProps) {
  const { highlightFocus } = useAccessibility();
  const [expanded, setExpanded] = useState(false);
  const [datePicker, setDatePicker] = useState<'start' | 'end' | null>(null);
  const [ratingPickerVisible, setRatingPickerVisible] = useState(false);
  const selectedRating = ratingOptions.find((option) => option.value === rating) ?? ratingOptions[0];
  const hasFilters = Boolean(search.trim() || startDate || endDate || rating !== null);
  const activeFilterCount = [search.trim(), startDate, endDate, rating !== null].filter(Boolean).length;
  const datePickerValue = datePicker === 'start' && startDate
    ? new Date(`${startDate}T12:00:00`)
    : datePicker === 'end' && endDate
      ? new Date(`${endDate}T12:00:00`)
      : new Date();

  const confirmDate = (date: Date) => {
    const value = localDateString(date);
    if (datePicker === 'start') onStartDateChange(value);
    if (datePicker === 'end') onEndDateChange(value);
    setDatePicker(null);
  };

  const clearFilters = () => {
    onSearchChange('');
    onStartDateChange('');
    onEndDateChange('');
    onRatingChange(null);
  };

  return (
    <View style={styles.panel}>
      <Pressable
        onPress={() => setExpanded((current) => !current)}
        style={({ pressed }) => [styles.toggle, pressed && styles.togglePressed]}
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        accessibilityLabel={expanded ? 'Recolher pesquisa e filtros' : 'Abrir pesquisa e filtros'}
      >
        <View style={styles.toggleCopy}>
          <Text style={styles.toggleTitle}>Pesquisar e filtrar</Text>
          {activeFilterCount > 0 ? <Text style={styles.activeFilters}>{`${activeFilterCount} filtro${activeFilterCount === 1 ? '' : 's'} ativo${activeFilterCount === 1 ? '' : 's'}`}</Text> : null}
        </View>
        <Text style={styles.toggleChevron}>{expanded ? '⌃' : '⌄'}</Text>
      </Pressable>
      {expanded ? (
        <View style={styles.filters}>
          <FormField label={searchLabel} value={search} onChangeText={onSearchChange} placeholder={searchPlaceholder} autoCapitalize="none" returnKeyType="search" />
          <View style={styles.field}>
            <Text style={styles.label}>Número de estrelas</Text>
            <Pressable
              onPress={() => setRatingPickerVisible(true)}
              style={styles.selectButton}
              accessibilityRole="button"
              accessibilityLabel={`Filtrar por estrelas: ${selectedRating.label}`}
            >
              <Text style={styles.selectValue}>{selectedRating.label}</Text>
              <Text style={styles.selectChevron}>⌄</Text>
            </Pressable>
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>Período da viagem</Text>
            <View style={styles.dateRange}>
              <View style={styles.dateField}>
                <Text style={styles.dateLabel}>De</Text>
                <Pressable onPress={() => setDatePicker('start')} style={[styles.dateButton, highlightFocus && Boolean(startDate) && styles.filterSelectionHighlighted]} accessibilityRole="button" accessibilityState={{ selected: Boolean(startDate) }} accessibilityLabel={`Data inicial: ${startDate ? formatDate(startDate) : 'qualquer data'}`}>
                  <Text style={styles.dateButtonText}>{startDate ? formatDate(startDate) : 'Qualquer data'}</Text>
                </Pressable>
              </View>
              <View style={styles.dateField}>
                <Text style={styles.dateLabel}>Até</Text>
                <Pressable onPress={() => setDatePicker('end')} style={[styles.dateButton, highlightFocus && Boolean(endDate) && styles.filterSelectionHighlighted]} accessibilityRole="button" accessibilityState={{ selected: Boolean(endDate) }} accessibilityLabel={`Data final: ${endDate ? formatDate(endDate) : 'qualquer data'}`}>
                  <Text style={styles.dateButtonText}>{endDate ? formatDate(endDate) : 'Qualquer data'}</Text>
                </Pressable>
              </View>
            </View>
          </View>
          {hasFilters ? <SecondaryButton label="Limpar filtros" onPress={clearFilters} /> : null}
        </View>
      ) : null}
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
      <Modal visible={ratingPickerVisible} transparent animationType="fade" onRequestClose={() => setRatingPickerVisible(false)}>
        <View style={styles.selectBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setRatingPickerVisible(false)} accessibilityLabel="Fechar seleção de estrelas" />
          <View style={styles.selectMenu}>
            <Text style={styles.selectTitle}>Filtrar por estrelas</Text>
            {ratingOptions.map((option) => (
              <Pressable
                key={option.label}
                onPress={() => { onRatingChange(option.value); setRatingPickerVisible(false); }}
                style={[styles.selectOption, rating === option.value && styles.selectOptionActive, highlightFocus && rating === option.value && styles.filterSelectionHighlighted]}
                accessibilityRole="button"
                accessibilityState={{ selected: rating === option.value }}
              >
                <Text style={[styles.selectOptionText, rating === option.value && styles.selectOptionTextActive]}>{option.label}</Text>
                {rating === option.value ? <Text style={styles.selectCheck}>✓</Text> : null}
              </Pressable>
            ))}
            <SecondaryButton label="Cancelar" onPress={() => setRatingPickerVisible(false)} />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { backgroundColor: colors.paperLight, borderColor: colors.line, borderWidth: 1, borderRadius: 12, overflow: 'hidden' },
  toggle: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  togglePressed: { backgroundColor: colors.sage },
  toggleCopy: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  toggleTitle: { color: colors.ink, fontSize: 14, fontWeight: '800' },
  activeFilters: { color: colors.mossDark, fontSize: 12, fontWeight: '700' },
  toggleChevron: { marginLeft: spacing.md, color: colors.mossDark, fontSize: 20, fontWeight: '800' },
  filters: { gap: spacing.md, paddingHorizontal: spacing.md, paddingBottom: spacing.md },
  field: { gap: spacing.sm },
  label: { color: colors.ink, fontSize: 13, fontWeight: '800' },
  dateLabel: { color: colors.inkSoft, fontSize: 12, fontWeight: '700' },
  dateRange: { flexDirection: 'row', gap: spacing.sm },
  dateField: { flex: 1, gap: spacing.xs },
  dateButton: { minHeight: 48, justifyContent: 'center', paddingHorizontal: spacing.md, borderWidth: 1, borderBottomWidth: 2, borderColor: colors.line, borderRadius: 8, backgroundColor: colors.paperLight },
  filterSelectionHighlighted: { borderWidth: 2, borderColor: colors.ink },
  dateButtonText: { color: colors.ink, fontSize: 14 },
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
});
