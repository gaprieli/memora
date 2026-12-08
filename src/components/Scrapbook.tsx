import { AccessibleTextInput } from './AccessibleTextInput';
import { AccessibleText as Text } from './AccessibleText';
import { useAccessibility } from '../contexts/AccessibilityContext';
import React from 'react';
import { ActivityIndicator, Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View, type ImageStyle, type StyleProp, type TextInputProps, type ViewStyle } from 'react-native';
import Animated, { FadeInDown, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, shadows, spacing, typography } from '../theme/palette';
import type { Memory, Place } from '../types';
import { formatDate, initials } from '../utils/format';
import { normalizeSearchText } from '../utils/search';
import * as countries from 'i18n-iso-countries';
import portugueseCountryNames from 'i18n-iso-countries/langs/pt.json';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

function usePressFeedback() {
  const reducedMotion = useReducedMotion();
  const pressed = useSharedValue(0);
  const animatedStyle = useAnimatedStyle(() => ({
    opacity: reducedMotion ? 1 : 1 - pressed.value * 0.08,
    transform: [{ scale: reducedMotion ? 1 : 1 - pressed.value * 0.02 }],
  }));
  const onPressIn = () => {
    if (!reducedMotion) pressed.value = withSpring(1, { damping: 18, stiffness: 280 });
  };
  const onPressOut = () => {
    if (!reducedMotion) pressed.value = withSpring(0, { damping: 18, stiffness: 280 });
  };
  return { animatedStyle, onPressIn, onPressOut };
}

interface ScreenProps extends React.PropsWithChildren {
  scroll?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  keyboard?: boolean;
  normalScroll?: boolean;
}

export function ScrapbookScreen({ children, scroll = true, contentStyle, keyboard = false, normalScroll = false }: ScreenProps) {
  const { highContrast } = useAccessibility();
  const content = scroll ? (
    <ScrollView contentContainerStyle={[styles.screenContent, contentStyle]} keyboardShouldPersistTaps="handled" decelerationRate={normalScroll ? "normal" : undefined} disableIntervalMomentum={false} bounces overScrollMode="auto">
      {children}
    </ScrollView>
  ) : <View style={[styles.screenContent, styles.flex, contentStyle]}>{children}</View>;

  return (
    <SafeAreaView style={[styles.safeArea, highContrast && styles.highContrastScreen]} edges={['top', 'left', 'right']}>
      {keyboard ? (
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          {content}
        </KeyboardAvoidingView>
      ) : content}
    </SafeAreaView>
  );
}

export function PaperCard({ children, style }: React.PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
  const { highContrast, simplifiedInterface } = useAccessibility();
  return <View style={[styles.paperCard, style, simplifiedInterface && styles.simplePaperCard, highContrast && styles.highContrastCard]}>{children}</View>;
}

export function TapeDecoration({ color = colors.mustard }: { color?: string }) {
  const { simplifiedInterface } = useAccessibility();
  if (simplifiedInterface) return null;
  return <View pointerEvents="none" accessibilityElementsHidden style={[styles.tape, { backgroundColor: color }]} />;
}

export function PostageStamp({ label }: { label: string }) {
  const { simplifiedInterface } = useAccessibility();
  return <View style={[styles.postage, simplifiedInterface && styles.simplePostage]}><Text style={[styles.postageText, simplifiedInterface && styles.simplePostageText]}>{label.toUpperCase()}</Text></View>;
}

export function TravelStamp({ label, color = colors.wine }: { label: string; color?: string }) {
  const { simplifiedInterface } = useAccessibility();
  return <View style={[styles.travelStamp, simplifiedInterface && styles.simpleTravelStamp, { borderColor: color }]}><Text style={[styles.travelStampText, simplifiedInterface && styles.simpleTravelStampText, { color }]}>{label}</Text></View>;
}

export function JournalHeader({ eyebrow, title, subtitle, onSubtitlePress, children }: { eyebrow?: string; title: string; subtitle?: string; onSubtitlePress?: () => void; children?: React.ReactNode }) {
  const reducedMotion = useReducedMotion();
  const { simplifiedInterface } = useAccessibility();
  return (
    <Animated.View entering={reducedMotion ? undefined : FadeInDown.duration(240)} style={[styles.header, simplifiedInterface && styles.simpleHeader]}>
      {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
      <Text accessibilityRole="header" style={styles.headerTitle}>{title}</Text>
      {subtitle ? (
        onSubtitlePress
          ? <Pressable onPress={onSubtitlePress} accessibilityRole="link" accessibilityHint="Abrir detalhes do lugar"><Text style={[styles.headerSubtitle, styles.headerSubtitleLink]}>{subtitle}</Text></Pressable>
          : <Text style={styles.headerSubtitle}>{subtitle}</Text>
      ) : null}
      {children}
    </Animated.View>
  );
}

export function PolaroidCard({ uri, caption, rotation = -1, imageStyle }: {
  uri?: string; caption: string; rotation?: number; imageStyle?: StyleProp<ImageStyle>;
}) {
  return (
    <View style={[styles.polaroid, { transform: [{ rotate: `${rotation}deg` }] }]}>
      {uri ? <Image source={{ uri }} style={[styles.polaroidImage, imageStyle]} /> : (
        <View style={[styles.polaroidImage, styles.photoPlaceholder]}><Text style={styles.photoPlaceholderText}>✦</Text></View>
      )}
      <Text style={styles.polaroidCaption} numberOfLines={2}>{caption}</Text>
    </View>
  );
}

export function PlaceCard({ place, onPress }: { place: Place; onPress: () => void }) {
  const feedback = usePressFeedback();
  const { simplifiedInterface } = useAccessibility();
  return (
    <AnimatedPressable onPress={onPress} onPressIn={feedback.onPressIn} onPressOut={feedback.onPressOut} accessibilityRole="button" accessibilityLabel={`Ver ${place.name}`} style={[styles.cardPress, feedback.animatedStyle]}>
      <View style={[styles.placeCard, simplifiedInterface && styles.simplePlaceCard]}>
        {place.photoUrl ? <Image source={{ uri: place.photoUrl }} style={styles.placeImage} /> : <View style={[styles.placeImage, styles.placeImageFallback]}><Text style={styles.photoPlaceholderText}>✦</Text></View>}
        <View style={styles.placeInfo}>
          <Text style={styles.placeLocation} numberOfLines={1}>{[place.city, place.state, place.country].filter(Boolean).join(' · ') || 'Lugar para conhecer'}</Text>
          <Text style={styles.cardTitle}>{place.name}</Text>
          <Text style={styles.cardText} numberOfLines={2}>{place.description}</Text>
        </View>
      </View>
    </AnimatedPressable>
  );
}

export function MemoryCard({ memory, onPress, authorPhotoUrl = memory.authorPhotoUrl }: { memory: Memory; onPress: () => void; authorPhotoUrl?: string }) {
  const feedback = usePressFeedback();
  return (
    <AnimatedPressable onPress={onPress} onPressIn={feedback.onPressIn} onPressOut={feedback.onPressOut} accessibilityRole="button" accessibilityLabel={`Abrir memória ${memory.title}`} style={[styles.cardPress, feedback.animatedStyle]}>
      <PaperCard style={styles.memoryCard}>
        <View style={styles.memoryAuthor}>
          {authorPhotoUrl ? <Image source={{ uri: authorPhotoUrl }} style={styles.memoryAvatar} /> : <View style={[styles.memoryAvatar, styles.memoryAvatarFallback]}><Text style={styles.memoryInitials}>{initials(memory.authorName)}</Text></View>}
          <View style={styles.memoryAuthorText}>
            <Text style={styles.memoryAuthorName} numberOfLines={1}>{memory.authorName}</Text>
            <Text style={styles.memoryMeta} numberOfLines={1}>@{memory.authorUsername} · {formatDate(memory.travelDate)}</Text>
          </View>
        </View>
        <View style={styles.memoryContent}>
          <View style={styles.memoryCopy}>
            <Text style={styles.cardTitle} numberOfLines={2}>{memory.title}</Text>
            <Text style={styles.cardText} numberOfLines={3}>{memory.story}</Text>
            <Text style={styles.memoryPlace} numberOfLines={1}>⌖  {memory.placeName}</Text>
          </View>
          <View style={styles.memoryCoverThumb}><MemoryCover memory={memory} compact /></View>
        </View>
        {memory.mood ? <Text style={styles.memoryMood}>{memory.mood}</Text> : null}
      </PaperCard>
    </AnimatedPressable>
  );
}

export function MemoryCover({ memory, compact = false }: { memory: Memory; compact?: boolean }) {
  const stickers = [...(memory.coverStickers ?? [])].sort((a, b) => a.z - b.z);
  return (
    <View style={[styles.coverWrap, compact && styles.coverWrapCompact]}>
      <View style={[styles.coverPages, compact && styles.coverPagesCompact, { backgroundColor: memory.coverColor || colors.sage }]} />
      <View style={[styles.memoryCover, compact && styles.memoryCoverCompact, { backgroundColor: memory.coverColor || colors.sage }]}>
        <View style={[styles.coverSpine, compact && styles.coverSpineCompact]} />
        <View style={[styles.coverTab, compact && styles.coverTabCompact]} />
        {stickers.slice(0, 10).map((item) => (
          <View
            key={item.id}
            style={[styles.coverSticker, compact && styles.coverStickerCompact, {
              left: `${item.x * 100}%`,
              top: `${item.y * 100}%`,
              zIndex: item.z,
              backgroundColor: 'transparent',
              borderWidth: 0,
              transform: [{ translateX: compact ? -10 : -21 }, { translateY: compact ? -10 : -21 }],
            } as ViewStyle]}
          >
            {item.kind === 'emoji' ? <Text style={[styles.coverEmoji, compact && styles.coverEmojiCompact]}>{item.url}</Text> : <Image source={{ uri: item.url }} style={compact ? styles.coverStickerImageCompact : styles.coverStickerImage} />}
          </View>
        ))}
      </View>
    </View>
  );
}

export function NotebookSection({ title, children }: React.PropsWithChildren<{ title: string }>) {
  const { simplifiedInterface } = useAccessibility();
  return (
    <View style={[styles.notebook, simplifiedInterface && styles.simpleNotebook]}>
      <Text style={styles.notebookTitle}>{title}</Text>
      <View style={styles.notebookLine} />
      {children}
    </View>
  );
}

export function StarRating({ value, onChange, readonly = false }: { value: number; onChange?: (value: number) => void; readonly?: boolean }) {
  const { highlightFocus } = useAccessibility();
  return (
    <View style={styles.stars} accessibilityRole="adjustable" accessibilityLabel={`Avaliação: ${value} de 5 estrelas`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Pressable key={star} disabled={readonly} hitSlop={8} onPress={() => onChange?.(star)} accessibilityLabel={`${star} estrelas`} accessibilityState={{ selected: star <= value }} style={[styles.starChoice, highlightFocus && star <= value && styles.starChoiceHighlighted]}>
          <Text style={[styles.star, star <= value ? styles.starActive : null]}>{star <= value ? '★' : '☆'}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function EmptyScrapbook({ title, message, actionLabel, onAction }: {
  title: string; message: string; actionLabel?: string; onAction?: () => void;
}) {
  return (
    <View style={styles.emptyState}>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyMessage}>{message}</Text>
      {actionLabel && onAction ? <PrimaryButton label={actionLabel} onPress={onAction} /> : null}
    </View>
  );
}

export function LoadingScrapbook({ label = 'Organizando o álbum...' }: { label?: string }) {
  return <View style={styles.loading}><ActivityIndicator color={colors.moss} /><Text style={styles.loadingText}>{label}</Text></View>;
}

interface ButtonProps { label: string; onPress: () => void; loading?: boolean; disabled?: boolean; accessibilityLabel?: string; }

export function PrimaryButton({ label, onPress, loading = false, disabled = false, accessibilityLabel }: ButtonProps) {
  const { highContrast, simplifiedInterface } = useAccessibility();
  const feedback = usePressFeedback();
  return (
    <AnimatedPressable onPress={onPress} onPressIn={feedback.onPressIn} onPressOut={feedback.onPressOut} disabled={disabled || loading} accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? label}
      style={[styles.primaryButton, highContrast && styles.highContrastPrimary, simplifiedInterface && styles.simpleButton, feedback.animatedStyle, (disabled || loading) && styles.disabled]}>
      {loading ? <ActivityIndicator color={colors.paperLight} /> : <Text style={styles.primaryButtonText}>{label}</Text>}
    </AnimatedPressable>
  );
}

export function SecondaryButton({ label, onPress, loading = false, disabled = false, accessibilityLabel }: ButtonProps) {
  const { highContrast, simplifiedInterface } = useAccessibility();
  const feedback = usePressFeedback();
  return (
    <AnimatedPressable onPress={onPress} onPressIn={feedback.onPressIn} onPressOut={feedback.onPressOut} disabled={disabled || loading} accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? label}
      style={[styles.secondaryButton, highContrast && styles.highContrastSecondary, simplifiedInterface && styles.simpleButton, feedback.animatedStyle, (disabled || loading) && styles.disabled]}>
      {loading ? <ActivityIndicator color={colors.moss} /> : <Text style={styles.secondaryButtonText}>{label}</Text>}
    </AnimatedPressable>
  );
}

interface FormFieldProps extends TextInputProps { label: string; error?: string; helper?: string; success?: string; }

export function FormField({ label, error, helper, success, multiline, style, ...props }: FormFieldProps) {
  const { highContrast } = useAccessibility();
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <AccessibleTextInput {...props} multiline={multiline} placeholderTextColor={colors.inkSoft}
        style={[styles.input, highContrast && styles.highContrastInput, multiline && styles.textArea, error && styles.inputError, style]}
        accessibilityLabel={label} />
      {error ? <Text style={styles.errorText}>{error}</Text> : success ? <Text style={styles.successText}>{success}</Text> : helper ? <Text style={styles.helperText}>{helper}</Text> : null}
    </View>
  );
}

export function OptionChips({ label, options, value, onChange }: { label: string; options: readonly string[]; value: string; onChange: (value: string) => void }) {
  const { highlightFocus } = useAccessibility();
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={styles.chips}>
        {options.map((option) => <Pressable key={option} onPress={() => onChange(option)} accessibilityRole="button" accessibilityState={{ selected: value === option }} style={[styles.chip, value === option && styles.chipActive, highlightFocus && value === option && styles.selectedChoiceHighlighted]}>
          <Text style={[styles.chipText, value === option && styles.chipTextActive]}>{option}</Text>
        </Pressable>)}
      </View>
    </View>
  );
}

export function ConfirmationModal({ visible, title, message, confirmLabel = 'Confirmar', destructive = false, onConfirm, onCancel }: {
  visible: boolean; title: string; message: string; confirmLabel?: string; destructive?: boolean; onConfirm: () => void; onCancel: () => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.modalOverlay}>
        <PaperCard style={styles.modalCard}>
          <Text style={styles.modalTitle}>{title}</Text>
          <Text style={styles.modalMessage}>{message}</Text>
          <View style={styles.modalActions}>
            <SecondaryButton label="Cancelar" onPress={onCancel} />
            <Pressable onPress={onConfirm} style={[styles.primaryButton, destructive && { backgroundColor: colors.danger }]}>
              <Text style={styles.primaryButtonText}>{confirmLabel}</Text>
            </Pressable>
          </View>
        </PaperCard>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safeArea: { flex: 1, backgroundColor: colors.paper }, highContrastScreen: { backgroundColor: '#FFFFFF' }, highContrastCard: { backgroundColor: '#FFFFFF', borderColor: '#111111', borderWidth: 1 }, highContrastPrimary: { backgroundColor: '#000000', borderColor: '#000000' }, highContrastSecondary: { backgroundColor: '#FFFFFF', borderColor: '#000000', borderWidth: 2 }, highContrastInput: { backgroundColor: '#FFFFFF', borderColor: '#000000', borderWidth: 2, color: '#000000' },
  screenContent: { padding: spacing.lg, paddingBottom: 110, gap: spacing.lg },
  paperDots: { position: 'absolute', top: 4, right: 12, opacity: 0.28 },
  paperDotsText: { color: colors.terracotta, fontSize: 22, letterSpacing: 5 },
  paperCard: { backgroundColor: colors.paperLight, borderColor: colors.ink, borderWidth: 1, borderBottomWidth: 3, borderRightWidth: 2, borderRadius: 13, padding: spacing.lg },
  simplePaperCard: { backgroundColor: colors.paperLight, borderColor: colors.inkSoft, borderWidth: 1, borderBottomWidth: 1, borderRightWidth: 1, borderRadius: 8 },
  tape: { position: 'absolute', width: 74, height: 20, top: -10, left: '50%', marginLeft: -37, opacity: 0.62, transform: [{ rotate: '-2deg' }] },
  postage: { borderWidth: 1, borderStyle: 'dashed', borderColor: colors.antiqueGold, paddingHorizontal: 9, paddingVertical: 5, borderRadius: 4 },
  postageText: { color: colors.antiqueGold, fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  simplePostage: { borderWidth: 0, paddingHorizontal: 0, paddingVertical: 0 },
  simplePostageText: { color: colors.ink, fontSize: 12, letterSpacing: 0.2 },
  travelStamp: { alignSelf: 'flex-start', borderWidth: 2, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, transform: [{ rotate: '-1deg' }] },
  travelStampText: { fontSize: 11, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.8 },
  simpleTravelStamp: { borderWidth: 0, borderRadius: 0, paddingHorizontal: 0, paddingVertical: 0, transform: [] },
  simpleTravelStampText: { fontSize: 12, textTransform: 'none', letterSpacing: 0 },
  header: { gap: spacing.sm, padding: spacing.lg, backgroundColor: colors.lavender, borderWidth: 1, borderColor: colors.ink, borderTopLeftRadius: 20, borderBottomRightRadius: 20 },
  simpleHeader: { paddingHorizontal: 0, backgroundColor: 'transparent', borderWidth: 0, borderTopLeftRadius: 0, borderBottomRightRadius: 0 },
  eyebrow: { color: colors.terracotta, fontSize: 11, fontWeight: '900', textTransform: 'uppercase', letterSpacing: 1.8 },
  headerTitle: { color: colors.ink, fontSize: 32, lineHeight: 38, fontWeight: '700', fontFamily: typography.editorial },
  headerSubtitle: { color: colors.inkSoft, fontSize: 15, lineHeight: 22, maxWidth: 520 },
  headerSubtitleLink: { color: colors.mossDark, textDecorationLine: 'underline' },
  dottedLine: { borderBottomWidth: 1, borderColor: colors.line, marginTop: spacing.sm },
  polaroid: { backgroundColor: colors.white, padding: 8, paddingBottom: 12, borderWidth: 1, borderColor: colors.line, borderRadius: 16 },
  polaroidImage: { width: '100%', height: 150, backgroundColor: colors.paperDark, borderRadius: 11 },
  polaroidCaption: { color: colors.ink, marginTop: 8, fontSize: 13, fontFamily: typography.handwritten, textAlign: 'center' },
  photoPlaceholder: { alignItems: 'center', justifyContent: 'center' },
  photoPlaceholderText: { color: colors.moss, fontSize: 36 },
  cardPress: { marginBottom: spacing.md },
  placeCard: { backgroundColor: colors.sage, borderWidth: 1, borderBottomWidth: 3, borderColor: colors.ink, borderRadius: 10, overflow: 'hidden' },
  simplePlaceCard: { backgroundColor: colors.paperLight, borderBottomWidth: 1, borderColor: colors.inkSoft, borderRadius: 8 },
  placeImage: { width: '100%', height: 170, resizeMode: 'cover' }, placeImageFallback: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.paperDark }, placeInfo: { padding: spacing.md, gap: 5 }, placeLocation: { color: colors.mossDark, fontSize: 10, fontWeight: '900', letterSpacing: 0.7, textTransform: 'uppercase' },
  memoryCard: { gap: 11, padding: spacing.md },
  memoryAuthor: { flexDirection: 'row', alignItems: 'center', gap: 9 }, memoryAvatar: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.paperDark }, memoryAvatarFallback: { alignItems: 'center', justifyContent: 'center' }, memoryInitials: { color: colors.mossDark, fontWeight: '800', fontSize: 13 }, memoryAuthorText: { flex: 1, gap: 2 }, memoryAuthorName: { color: colors.ink, fontSize: 13, fontWeight: '800' }, memoryMeta: { color: colors.inkSoft, fontSize: 11 }, memoryContent: { flexDirection: 'row', alignItems: 'center', gap: spacing.md }, memoryCopy: { flex: 1, gap: 5 }, memoryCoverThumb: { width: 96, height: 108, flexShrink: 0 }, memoryPlace: { color: colors.mossDark, fontSize: 11, fontWeight: '800', marginTop: 2 }, memoryMood: { color: colors.terracotta, fontSize: 10, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.6 },
  coverWrap: { width: '100%', aspectRatio: 0.82, paddingTop: 5, paddingRight: 5 }, coverWrapCompact: { aspectRatio: 0.9 }, coverPages: { position: 'absolute', top: 0, left: 9, right: 0, bottom: 9, borderRadius: 10, opacity: 0.38, transform: [{ rotate: '3deg' }] }, coverPagesCompact: { left: 4, bottom: 4, borderRadius: 6 }, memoryCover: { flex: 1, borderRadius: 9, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(70,60,45,.18)', ...shadows.paper }, memoryCoverCompact: { borderRadius: 6 }, coverSpine: { position: 'absolute', top: 0, bottom: 0, left: 0, width: 12, backgroundColor: 'rgba(255,255,255,.18)', borderRightWidth: 1, borderRightColor: 'rgba(70,60,45,.12)' }, coverSpineCompact: { width: 6 }, coverTab: { position: 'absolute', top: 0, right: 18, width: '38%', height: 16, borderBottomLeftRadius: 8, borderBottomRightRadius: 8, backgroundColor: 'rgba(255,255,255,.25)' }, coverTabCompact: { right: 10, height: 9, borderBottomLeftRadius: 5, borderBottomRightRadius: 5 }, coverSticker: { position: 'absolute', width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 8 }, coverStickerCompact: { width: 20, height: 20, borderRadius: 4 }, coverEmoji: { fontSize: 27 }, coverEmojiCompact: { fontSize: 16 }, coverStickerImage: { width: 44, height: 44, resizeMode: 'contain' }, coverStickerImageCompact: { width: 22, height: 22, resizeMode: 'contain' },
  cardBody: { gap: spacing.sm },
  cardTitle: { color: colors.ink, fontSize: 18, lineHeight: 23, fontFamily: typography.editorial, fontWeight: '700' },
  cardText: { color: colors.inkSoft, lineHeight: 18, fontSize: 12 },
  cardMeta: { color: colors.inkSoft, fontSize: 12, fontWeight: '600' },
  cardMetaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  notebook: { backgroundColor: colors.paperLight, padding: spacing.lg, borderRadius: 12, borderWidth: 1, borderLeftWidth: 5, borderColor: colors.purple, gap: spacing.md },
  simpleNotebook: { borderLeftWidth: 1, borderColor: colors.line, borderRadius: 8 },
  notebookTitle: { color: colors.ink, fontSize: 19, fontFamily: typography.editorial, fontWeight: '700' },
  notebookLine: { height: 1, backgroundColor: colors.line },
  stars: { flexDirection: 'row', gap: spacing.sm, minHeight: 44, alignItems: 'center' },
  starChoice: { minWidth: 40, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 6 },
  starChoiceHighlighted: { borderWidth: 2, borderColor: colors.ink },
  star: { fontSize: 31, color: colors.line },
  starActive: { color: colors.mustard },
  emptyState: { alignItems: 'flex-start', gap: spacing.sm, paddingVertical: spacing.lg, borderTopWidth: 1, borderTopColor: colors.line },
  emptyTitle: { color: colors.ink, fontSize: 18, fontFamily: typography.editorial, fontWeight: '700' },
  emptyMessage: { color: colors.inkSoft, lineHeight: 21 },
  loading: { padding: spacing.xl, alignItems: 'center', gap: spacing.md },
  loadingText: { color: colors.inkSoft },
  primaryButton: { minHeight: 48, borderRadius: 10, borderWidth: 1, borderBottomWidth: 3, borderColor: colors.ink, paddingHorizontal: spacing.lg, paddingVertical: spacing.md, backgroundColor: colors.purple, alignItems: 'center', justifyContent: 'center' },
  simpleButton: { borderBottomWidth: 1, borderRadius: 8 },
  primaryButtonText: { color: colors.white, fontSize: 15, fontWeight: '800', letterSpacing: 0.3 },
  secondaryButton: { minHeight: 48, borderRadius: 10, paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderWidth: 1, borderColor: colors.ink, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white },
  secondaryButtonText: { color: colors.mossDark, fontSize: 15, fontWeight: '800' },
  disabled: { opacity: 0.5 },
  fieldWrap: { gap: 7 },
  fieldLabel: { color: colors.ink, fontSize: 13, fontWeight: '900', letterSpacing: 0.3 },
  input: { minHeight: 50, borderWidth: 1, borderColor: colors.line, borderRadius: 8, borderBottomWidth: 2, paddingHorizontal: 14, paddingVertical: 11, backgroundColor: colors.paperLight, color: colors.ink, fontSize: 15 },
  textArea: { minHeight: 120, textAlignVertical: 'top' },
  inputError: { borderColor: colors.danger },
  errorText: { color: colors.danger, fontSize: 12 },
  successText: { color: colors.success, fontSize: 12, fontWeight: '700' },
  helperText: { color: colors.inkSoft, fontSize: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: { minHeight: 40, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.paperLight, borderRadius: 999, paddingHorizontal: 13, alignItems: 'center', justifyContent: 'center' },
  chipActive: { backgroundColor: colors.moss, borderColor: colors.moss },
  selectedChoiceHighlighted: { borderWidth: 3, borderColor: colors.ink },
  chipText: { color: colors.inkSoft, fontWeight: '600' },
  chipTextActive: { color: colors.paperLight },
  modalOverlay: { flex: 1, backgroundColor: colors.overlay, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  modalCard: { width: '100%', maxWidth: 440, gap: spacing.lg },
  modalTitle: { color: colors.ink, fontSize: 22, fontFamily: typography.editorial, fontWeight: '700' },
  modalMessage: { color: colors.inkSoft, lineHeight: 21 },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.md },
  geoField: { minHeight: 52, borderWidth: 1, borderColor: colors.line, borderRadius: 7, padding: 11, backgroundColor: colors.paperLight, gap: 3 }, geoDisabled: { opacity: .45 }, geoLabel: { color: colors.inkSoft, fontSize: 12, fontWeight: '800' }, geoValue: { color: colors.ink, fontSize: 15 }, geoModal: { flex: 1, padding: 18, backgroundColor: colors.paper }, geoHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }, geoTitle: { color: colors.ink, fontSize: 20, fontWeight: '800' }, geoClose: { color: colors.mossDark, fontWeight: '800' }, geoSearch: { minHeight: 48, borderWidth: 1, borderColor: colors.line, borderRadius: 8, paddingHorizontal: 12, marginBottom: 12, color: colors.ink }, geoOption: { minHeight: 48, justifyContent: 'center', borderBottomWidth: 1, borderBottomColor: colors.line, paddingHorizontal: 8 }, geoOptionText: { color: colors.ink, fontSize: 15 }, geoError: { color: colors.danger, padding: 12 },
});

interface GeographicOption { value: string; label: string; }

countries.registerLocale(portugueseCountryNames);

const subdivisionLabelsPt: Record<string, string> = {
  'US-AL': 'Alabama', 'US-AK': 'Alasca', 'US-AZ': 'Arizona', 'US-AR': 'Arkansas',
  'US-CA': 'Califórnia', 'US-CO': 'Colorado', 'US-CT': 'Connecticut', 'US-DE': 'Delaware',
  'US-FL': 'Flórida', 'US-GA': 'Geórgia', 'US-HI': 'Havaí', 'US-ID': 'Idaho',
  'US-IL': 'Illinois', 'US-IN': 'Indiana', 'US-IA': 'Iowa', 'US-KS': 'Kansas',
  'US-KY': 'Kentucky', 'US-LA': 'Luisiana', 'US-ME': 'Maine', 'US-MD': 'Maryland',
  'US-MA': 'Massachusetts', 'US-MI': 'Michigan', 'US-MN': 'Minnesota', 'US-MS': 'Mississippi',
  'US-MO': 'Missouri', 'US-MT': 'Montana', 'US-NE': 'Nebraska', 'US-NV': 'Nevada',
  'US-NH': 'Nova Hampshire', 'US-NJ': 'Nova Jersey', 'US-NM': 'Novo México', 'US-NY': 'Nova York',
  'US-NC': 'Carolina do Norte', 'US-ND': 'Dakota do Norte', 'US-OH': 'Ohio',
  'US-OK': 'Oklahoma', 'US-OR': 'Oregon', 'US-PA': 'Pensilvânia', 'US-RI': 'Rhode Island',
  'US-SC': 'Carolina do Sul', 'US-SD': 'Dakota do Sul', 'US-TN': 'Tennessee', 'US-TX': 'Texas',
  'US-UT': 'Utah', 'US-VT': 'Vermont', 'US-VA': 'Virgínia', 'US-WA': 'Washington',
  'US-WV': 'Virgínia Ocidental', 'US-WI': 'Wisconsin', 'US-WY': 'Wyoming',
  'CA-AB': 'Alberta', 'CA-BC': 'Colúmbia Britânica', 'CA-MB': 'Manitoba',
  'CA-NB': 'Novo Brunswick', 'CA-NL': 'Terra Nova e Labrador', 'CA-NS': 'Nova Escócia',
  'CA-NT': 'Territórios do Noroeste', 'CA-NU': 'Nunavut', 'CA-ON': 'Ontário',
  'CA-PE': 'Ilha do Príncipe Eduardo', 'CA-QC': 'Quebeque', 'CA-SK': 'Saskatchewan',
  'CA-YT': 'Yukon',
  'AU-ACT': 'Território da Capital Australiana',
  'AU-NSW': 'Nova Gales do Sul', 'AU-NT': 'Território do Norte', 'AU-QLD': 'Queensland',
  'AU-SA': 'Austrália Meridional', 'AU-TAS': 'Tasmânia', 'AU-VIC': 'Vitória',
  'AU-WA': 'Austrália Ocidental',
};

const subdivisionNameLabelsPt: Record<string, string> = {
  'GB:england': 'Inglaterra', 'GB:scotland': 'Escócia', 'GB:wales': 'País de Gales',
  'GB:northern ireland': 'Irlanda do Norte',
};

function countryNameInPortuguese(name: string, iso2: string): string {
  return countries.getName(iso2.toUpperCase(), 'pt') || name;
}

function stateNameInPortuguese(name: string, countryCode: string | undefined, stateCode?: string): string {
  const country = countryCode?.toUpperCase();
  const code = stateCode?.toUpperCase();
  const subdivisionCode = country && code
    ? code.startsWith(`${country}-`) ? code : `${country}-${code}`
    : '';
  return subdivisionLabelsPt[subdivisionCode]
    ?? subdivisionNameLabelsPt[`${country ?? ''}:${normalizeSearchText(name)}`]
    ?? name;
}

export function GeographicSelector({ country, state, city, onCountry, onState, onCity }: {
  country: string; state: string; city: string;
  onCountry: (value: string) => void; onState: (value: string) => void; onCity: (value: string) => void;
}) {
  const [field, setField] = React.useState<'country' | 'state' | 'city' | null>(null);
  const [options, setOptions] = React.useState<GeographicOption[]>([]); const [countryLabels, setCountryLabels] = React.useState<Record<string, string>>({}); const [countryCodes, setCountryCodes] = React.useState<Record<string, string>>({}); const [search, setSearch] = React.useState(''); const [busy, setBusy] = React.useState(false); const [error, setError] = React.useState('');
  const load = async (target: 'country' | 'state' | 'city') => {
    setField(target); setSearch(''); setError(''); setBusy(true); setOptions([]);
    try {
      let response: Response;
      if (target === 'country') response = await fetch('https://countriesnow.space/api/v0.1/countries');
      else if (target === 'state') response = await fetch('https://countriesnow.space/api/v0.1/countries/states', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ country }) });
      else response = await fetch(state ? 'https://countriesnow.space/api/v0.1/countries/state/cities' : 'https://countriesnow.space/api/v0.1/countries/cities', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(state ? { country, state } : { country }) });
      if (!response.ok) throw new Error('Não foi possível carregar as opções. Verifique sua conexão.');
      const payload = await response.json() as { data?: unknown };
      const data = payload.data;
      let nextOptions: GeographicOption[] = [];
      if (target === 'country' && Array.isArray(data)) {
        const countryEntries = data.flatMap((item: unknown) => {
          if (!item || typeof item !== 'object') return [];
          const entry = item as Record<string, unknown>;
          if (typeof entry.country !== 'string' || typeof entry.iso2 !== 'string') return [];
          return [{ value: entry.country, code: entry.iso2.toUpperCase(), label: countryNameInPortuguese(entry.country, entry.iso2) }];
        });
        nextOptions = countryEntries.map(({ value, label }) => ({ value, label }));
        setCountryLabels(Object.fromEntries(nextOptions.map(({ value, label }) => [value, label])));
        setCountryCodes(Object.fromEntries(countryEntries.map(({ value, code }) => [value, code])));
      } else {
        const values = target === 'state' && data && typeof data === 'object' && 'states' in data
          ? data.states
          : data;
        nextOptions = Array.isArray(values) ? values.flatMap((item: unknown) => {
          if (typeof item === 'string') {
            return [{ value: item, label: target === 'state' ? stateNameInPortuguese(item, countryCodes[country]) : item }];
          }
          if (item && typeof item === 'object' && 'name' in item && typeof item.name === 'string') {
            const name = item.name;
            const stateCode = 'state_code' in item && typeof item.state_code === 'string' ? item.state_code : undefined;
            return [{ value: name, label: target === 'state' ? stateNameInPortuguese(name, countryCodes[country], stateCode) : name }];
          }
          return [];
        }) : [];
      }
      nextOptions.sort((a, b) => a.label.localeCompare(b.label, 'pt-BR'));
      setOptions(nextOptions);
      if (!nextOptions.length) setError('Nenhuma opção encontrada para esta seleção.');
    } catch (e) { setError(e instanceof Error ? e.message : 'Erro ao carregar opções.'); }
    finally { setBusy(false); }
  };
  const choose = (value: string) => { if (field === 'country') { onCountry(value); onState(''); onCity(''); } else if (field === 'state') { onState(value); onCity(''); } else onCity(value); setField(null); };
  const selected = (label: string, value: string, disabled: boolean, target: 'country' | 'state' | 'city') => <Pressable disabled={disabled} onPress={() => load(target)} accessibilityRole="button" style={[styles.geoField, disabled && styles.geoDisabled]}><Text style={styles.geoLabel}>{label}</Text><Text style={styles.geoValue}>{value ? target === 'country' ? countryLabels[value] ?? value : value : disabled ? 'Selecione a opção anterior' : 'Selecionar'}</Text></Pressable>;
  const searchTerm = normalizeSearchText(search);
  return <View style={{ gap: 10 }}>{selected('País *', country, false, 'country')}{selected('Estado / província *', state, !country, 'state')}{selected('Cidade *', city, !country, 'city')}<Modal visible={Boolean(field)} animationType="slide" onRequestClose={() => setField(null)}><SafeAreaView style={styles.geoModal}><View style={styles.geoHeader}><Text style={styles.geoTitle}>{field === 'country' ? 'Escolha o país' : field === 'state' ? 'Escolha o estado / província' : 'Escolha a cidade'}</Text><Pressable onPress={() => setField(null)}><Text style={styles.geoClose}>Fechar</Text></Pressable></View><AccessibleTextInput value={search} onChangeText={setSearch} placeholder="Buscar..." style={styles.geoSearch} />{busy ? <ActivityIndicator size="large" color={colors.moss} /> : error ? <Text style={styles.geoError}>{error}</Text> : <ScrollView keyboardShouldPersistTaps="handled">{options.filter((item) => normalizeSearchText(`${item.label} ${item.value}`).includes(searchTerm)).map((item) => <Pressable key={item.value} onPress={() => choose(item.value)} style={styles.geoOption}><Text style={styles.geoOptionText}>{item.label}</Text></Pressable>)}</ScrollView>}</SafeAreaView></Modal></View>;
}
