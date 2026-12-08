import { AccessibleTextInput } from '../../components/AccessibleTextInput';
import { AccessibleText as Text } from '../../components/AccessibleText';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, Alert, ScrollView, StyleSheet, View  } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { EmptyScrapbook, JournalHeader, LoadingScrapbook, OptionChips, PaperCard, PostageStamp, ScrapbookScreen, SecondaryButton, TravelStamp } from '../../components';
import { setCompanyStatus, setUserBlocked, subscribeCompanies, subscribeUsers, syncPublicProfilesWithUsers } from '../../services/adminService';
import { setMemoryModeration, subscribeAllMemories } from '../../services/memoryService';
import { addBlockedWord, countMemoryReports, removeBlockedWord, subscribeBlockedWords, type BlockedWord } from '../../services/moderationService';
import { DEFAULT_BLOCKED_WORD_COUNTS, DEFAULT_BLOCKED_WORDS } from '../../utils/contentFilter';
import { logout } from '../../services/authService';
import { removePlace, setPlaceStatus, subscribeAllPlaces } from '../../services/placeService';
import { colors, spacing, typography } from '../../theme/palette';
import type { AdminStackParamList, Company, Memory, Place, UserProfile } from '../../types';
import { friendlyFirebaseError } from '../../utils/firebaseErrors';
import { matchesSearch } from '../../utils/search';

type Section = 'Visão geral' | 'Empresas' | 'Lugares' | 'Usuários' | 'Memórias' | 'Denúncias / análise' | 'Palavras bloqueadas';

export function AdminDashboardScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AdminStackParamList>>();
  const [section, setSection] = useState<Section>('Visão geral');
  const [searches, setSearches] = useState<Partial<Record<Section, string>>>({});
  const [users, setUsers] = useState<UserProfile[]>([]); const [companies, setCompanies] = useState<Company[]>([]);
  const [places, setPlaces] = useState<Place[]>([]); const [memories, setMemories] = useState<Memory[]>([]);
  const [words, setWords] = useState<BlockedWord[]>([]); const [newWord, setNewWord] = useState('');
  const [showDefaultWords, setShowDefaultWords] = useState(false);
  const [reportCounts, setReportCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true); const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const fail = (subscriptionError: Error) => { setError(friendlyFirebaseError(subscriptionError)); setLoading(false); };
    const done = () => { setLoading(false); setError(null); };
    const unsubscribers = [
      subscribeUsers((items) => {
        setUsers(items);
        syncPublicProfilesWithUsers(items).catch(fail);
        done();
      }, fail),
      subscribeCompanies((items) => { setCompanies(items); done(); }, fail),
      subscribeAllPlaces((items) => { setPlaces(items); done(); }, fail),
      subscribeAllMemories((items) => { setMemories(items); done(); items.forEach((memory) => countMemoryReports(memory.id).then((count) => setReportCounts((old) => ({ ...old, [memory.id]: count }))).catch(() => undefined)); }, fail),
      subscribeBlockedWords((items) => { setWords(items); done(); }, fail),
    ];
    return () => unsubscribers.forEach((unsubscribe) => unsubscribe());
  }, []);
  const run = async (action: () => Promise<void>) => { try { await action(); } catch (actionError) { Alert.alert('Ação não concluída', friendlyFirebaseError(actionError)); } };
  const activeUsers = users.filter((user) => user.role !== 'admin' && user.status === 'active').length;
  const blockedUsers = users.filter((user) => user.role !== 'admin' && user.status === 'blocked').length;
  const activeCompanies = companies.filter((company) => company.status === 'approved').length;
  const reviewMemories = memories.filter((memory) => memory.moderationStatus === 'pending_review' || (memory.reportCount ?? reportCounts[memory.id] ?? 0) >= 5).length;
  const reportTotal = memories.reduce((sum, memory) => sum + (memory.reportCount ?? reportCounts[memory.id] ?? 0), 0);
  const chartMax = Math.max(users.length, companies.length, places.length, memories.length, 1);
  const searchTerm = searches[section] ?? '';
  const updateSearch = (value: string) => setSearches((current) => ({ ...current, [section]: value }));
  const searchPlaceholders: Record<Section, string> = {
    'Visão geral': 'Pesquisar indicadores...',
    Empresas: 'Pesquisar empresa, CNPJ ou e-mail...',
    Lugares: 'Pesquisar lugar, cidade ou empresa...',
    Usuários: 'Pesquisar nome ou e-mail...',
    Memórias: 'Pesquisar memória, autor ou lugar...',
    'Denúncias / análise': 'Pesquisar denúncia, memória ou autor...',
    'Palavras bloqueadas': 'Pesquisar palavra ou expressão...',
  };
  const filteredWords = words.filter((item) => matchesSearch(searchTerm, item.word));
  const filteredDefaultWords = DEFAULT_BLOCKED_WORDS.filter((word) => matchesSearch(searchTerm, word));
  const overviewStats = [
    { label: 'Contas cadastradas', value: users.length },
    { label: 'Usuários ativos', value: activeUsers },
    { label: 'Empresas aprovadas', value: activeCompanies },
    { label: 'Memórias publicadas', value: memories.length },
    { label: 'Memórias em análise', value: reviewMemories },
    { label: 'Denúncias recebidas', value: reportTotal },
  ].filter((item) => matchesSearch(searchTerm, item.label, item.value));
  const overviewChart = ([['Contas', users.length], ['Empresas', companies.length], ['Lugares', places.length], ['Memórias', memories.length]] as [string, number][])
    .filter(([label, value]) => matchesSearch(searchTerm, label, value));
  const showOverviewHelper = matchesSearch(searchTerm, 'Contas bloqueadas', blockedUsers, 'Palavras bloqueadas', words.length, 'Lugares cadastrados', places.length);
  const showOverviewActions = matchesSearch(searchTerm, 'Atalhos de moderação', 'Revisar denúncias', 'Gerenciar palavras bloqueadas');
  const overview = <View style={styles.overview}>
    {overviewStats.length ? <View style={styles.statsGrid}>
      {overviewStats.map(({ label, value }) => <PaperCard key={label} style={styles.stat}><Text style={styles.statValue}>{value}</Text><Text style={styles.statLabel}>{label}</Text></PaperCard>)}
    </View> : null}
    {overviewChart.length ? <PaperCard style={styles.item}>
      <Text style={styles.title}>Visão geral do Memora</Text>
      <Text style={styles.text}>Comparativo da quantidade de registros por área.</Text>
      {overviewChart.map(([label, value]) => <View key={label} style={styles.chartRow}><Text style={styles.chartLabel}>{label}</Text><View style={styles.barTrack}><View style={[styles.barFill, { width: `${Math.max(value ? 3 : 0, value / chartMax * 100)}%` }]} /></View><Text style={styles.chartValue}>{value}</Text></View>)}
    </PaperCard> : null}
    {showOverviewHelper ? <PaperCard style={styles.item}><Text style={styles.helper}>Contas bloqueadas: {blockedUsers} · Palavras bloqueadas: {words.length} · Lugares cadastrados: {places.length}</Text></PaperCard> : null}
    {showOverviewActions ? <PaperCard style={styles.item}><Text style={styles.title}>Atalhos de moderação</Text><SecondaryButton label={`Revisar denúncias (${reviewMemories})`} onPress={() => setSection('Denúncias / análise')} /><SecondaryButton label="Gerenciar palavras bloqueadas" onPress={() => setSection('Palavras bloqueadas')} /></PaperCard> : null}
    {!overviewStats.length && !overviewChart.length && !showOverviewHelper && !showOverviewActions ? <EmptyScrapbook title="Nada encontrado" message="Tente pesquisar outro indicador." /> : null}
  </View>;
  const content = section === 'Empresas' ? companies.filter((company) => matchesSearch(searchTerm, company.name, company.cnpj, company.email, company.status)).map((company) => <PaperCard key={company.uid} style={styles.item}><View style={styles.row}><View style={styles.flex}><Text style={styles.title}>{company.name}</Text><Text style={styles.text}>{company.cnpj} · {company.email}</Text></View><TravelStamp label={company.status} color={company.status === 'approved' ? colors.success : company.status === 'pending' ? colors.mustard : colors.danger} /></View><View style={styles.actions}><SecondaryButton label="Aprovar" onPress={() => run(() => setCompanyStatus(company.uid, 'approved'))} /><SecondaryButton label="Bloquear" onPress={() => run(() => setCompanyStatus(company.uid, 'blocked'))} /></View></PaperCard>)
    : section === 'Lugares' ? places.filter((place) => matchesSearch(searchTerm, place.name, place.companyName, place.city, place.state, place.country, place.status)).map((place) => <PaperCard key={place.id} style={styles.item}><View style={styles.row}><View style={styles.flex}><Text style={styles.title}>{place.name}</Text><Text style={styles.text}>{place.companyName} · {[place.city, place.state, place.country].filter(Boolean).join(' · ')}</Text></View><TravelStamp label={place.status} /></View><View style={styles.actions}><SecondaryButton label="Aprovar" onPress={() => run(() => setPlaceStatus(place.id, 'approved'))} /><SecondaryButton label="Bloquear" onPress={() => run(() => setPlaceStatus(place.id, 'blocked'))} /><SecondaryButton label="Editar" onPress={() => navigation.navigate('PlaceForm', { placeId: place.id })} /><SecondaryButton label="Remover" onPress={() => run(() => removePlace(place.id))} /></View></PaperCard>)
    : section === 'Usuários' ? users.filter((user) => user.role !== 'admin' && matchesSearch(searchTerm, user.name, user.email, user.role, user.status)).map((user) => <PaperCard key={user.uid} style={styles.item}><View style={styles.row}><View style={styles.flex}><Text style={styles.title}>{user.name}</Text><Text style={styles.text}>{user.email} · {user.role}</Text></View><TravelStamp label={user.status} color={user.status === 'blocked' ? colors.danger : colors.success} /></View><SecondaryButton label={user.status === 'blocked' ? 'Desbloquear' : 'Bloquear'} onPress={() => run(() => setUserBlocked(user.uid, user.status !== 'blocked'))} /></PaperCard>)
    : memories.filter((memory) => (section === 'Denúncias / análise' ? (memory.moderationStatus === 'pending_review' || (memory.reportCount ?? reportCounts[memory.id] ?? 0) >= 5) : true) && matchesSearch(searchTerm, memory.title, memory.authorName, memory.placeName, memory.story, memory.moderationStatus, memory.reportCount ?? reportCounts[memory.id] ?? 0)).map((memory) => <PaperCard key={memory.id} style={styles.item}><View style={styles.row}><View style={styles.flex}><Text style={styles.title}>{memory.title}</Text><Text style={styles.text}>{memory.authorName} · {memory.placeName}</Text><Text style={styles.text}>Denúncias recebidas: {memory.reportCount ?? reportCounts[memory.id] ?? 0}</Text></View><PostageStamp label={memory.moderationStatus === 'pending_review' ? 'Em análise' : memory.moderationStatus} /></View><View style={styles.actions}><SecondaryButton label="Ver" onPress={() => navigation.navigate('MemoryDetails', { memoryId: memory.id })} /><SecondaryButton label={memory.moderationStatus === 'removed' ? 'Restaurar' : 'Remover da publicação'} onPress={() => run(() => setMemoryModeration(memory.id, memory.moderationStatus === 'removed' ? 'approved' : 'removed'))} /></View></PaperCard>);
  const wordContent = <PaperCard style={styles.item}>
    <Text style={styles.title}>Palavras ofensivas e termos bloqueados</Text>
    <Text style={styles.text}>Dicionário padrão: {DEFAULT_BLOCKED_WORD_COUNTS.en} termos em inglês e {DEFAULT_BLOCKED_WORD_COUNTS.pt} em português. Variações comuns com números, símbolos, acentos e letras repetidas também são verificadas. Adicione ou remova termos personalizados abaixo; a filtragem vale para novas memórias, edições e comentários.</Text>
    <SecondaryButton label={showDefaultWords ? 'Ocultar lista padrão' : 'Ver lista padrão'} onPress={() => setShowDefaultWords((visible) => !visible)} />
    {showDefaultWords ? <ScrollView style={styles.defaultWordList} nestedScrollEnabled><Text style={styles.text}>{filteredDefaultWords.join(' · ') || (searchTerm ? 'Nenhum termo padrão encontrado.' : '')}</Text></ScrollView> : null}
    <View style={styles.wordRow}><AccessibleTextInput value={newWord} onChangeText={setNewWord} placeholder="Adicionar palavra ou expressão" placeholderTextColor={colors.inkSoft} style={styles.wordInput} accessibilityLabel="Palavra para bloquear" /><SecondaryButton label="Adicionar" onPress={() => run(async () => { await addBlockedWord(newWord); setNewWord(''); })} /></View>
    {filteredWords.length ? filteredWords.map((item) => <View key={item.id} style={styles.wordRow}><Text style={styles.text}>{item.word}</Text><SecondaryButton label="Remover" onPress={() => run(() => removeBlockedWord(item.id))} /></View>) : searchTerm ? <Text style={styles.text}>Nenhuma palavra personalizada encontrada.</Text> : null}
  </PaperCard>;
  return <ScrapbookScreen contentStyle={{ paddingBottom: 48 }}>
    <JournalHeader eyebrow="Moderação e gestão" title="Painel administrativo" subtitle="Indicadores e ferramentas de administração do Memora.">
      <Pressable onPress={() => Alert.alert('Sair da conta?', 'Você será desconectado do painel administrativo.', [{ text: 'Cancelar', style: 'cancel' }, { text: 'Sair', style: 'destructive', onPress: () => run(logout) }])} style={styles.logout} accessibilityRole="button"><Text style={styles.logoutText}>Sair ↗</Text></Pressable>
    </JournalHeader>
    <OptionChips label="Área" options={['Visão geral', 'Empresas', 'Lugares', 'Usuários', 'Memórias', 'Denúncias / análise', 'Palavras bloqueadas']} value={section} onChange={(value) => setSection(value as Section)} />
    <AccessibleTextInput value={searchTerm} onChangeText={updateSearch} placeholder={searchPlaceholders[section]} placeholderTextColor={colors.inkSoft} style={styles.searchInput} accessibilityLabel={`Pesquisar em ${section}`} returnKeyType="search" />
    {loading ? <LoadingScrapbook /> : error ? <EmptyScrapbook title="Painel indisponível" message={error} /> : section === 'Visão geral' ? overview : section === 'Palavras bloqueadas' ? wordContent : content.length ? content : <EmptyScrapbook title={searchTerm ? 'Nada encontrado' : 'Nada por aqui'} message={searchTerm ? `Nenhum resultado para "${searchTerm}".` : 'Não há registros nesta área.'} />}
  </ScrapbookScreen>;
}
const styles = StyleSheet.create({
  overview: { gap: spacing.md }, statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }, stat: { width: '48%', flexGrow: 1, gap: 4, padding: spacing.md }, statValue: { color: colors.ink, fontSize: 28, fontWeight: '900' }, statLabel: { color: colors.inkSoft, fontSize: 12, fontWeight: '700' },
  item: { gap: spacing.md }, row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md }, flex: { flex: 1 }, title: { color: colors.ink, fontFamily: typography.editorial, fontSize: 19, fontWeight: '700' }, text: { color: colors.inkSoft, lineHeight: 20 }, actions: { gap: spacing.sm }, searchInput: { minHeight: 48, borderWidth: 1, borderColor: colors.line, borderRadius: 12, paddingHorizontal: 14, color: colors.ink, backgroundColor: colors.paperLight }, wordRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm }, wordInput: { flex: 1, minHeight: 48, borderWidth: 1, borderColor: colors.line, borderRadius: 8, paddingHorizontal: 10, color: colors.ink, backgroundColor: colors.paperLight }, defaultWordList: { maxHeight: 260, padding: 10, borderWidth: 1, borderColor: colors.line, borderRadius: 8, backgroundColor: colors.paperLight },
  logout: { alignSelf: 'flex-end', minHeight: 44, marginTop: spacing.sm, backgroundColor: '#7A302D', paddingHorizontal: 15, paddingVertical: 10, borderRadius: 8 }, logoutText: { color: '#FFFFFF', fontWeight: '800' }, chartRow: { flexDirection: 'row', alignItems: 'center', gap: 8 }, chartLabel: { width: 72, color: colors.ink, fontWeight: '700' }, barTrack: { flex: 1, height: 13, borderRadius: 8, backgroundColor: '#E0D6C5', overflow: 'hidden' }, barFill: { height: '100%', backgroundColor: '#3F5B36', borderRadius: 8 }, chartValue: { width: 28, color: colors.ink, textAlign: 'right', fontWeight: '800' }, helper: { color: colors.inkSoft, fontSize: 12, marginTop: 6 },
});
