import { AccessibleText as Text } from '../../components/AccessibleText';
import React, { useState } from 'react';
import { Alert, StyleSheet, Switch, View } from 'react-native';
import { ConfirmationModal, JournalHeader, PaperCard, PrimaryButton, ScrapbookScreen, SecondaryButton } from '../../components';
import { useAuth } from '../../contexts/AuthContext';
import { useAccessibility } from '../../contexts/AccessibilityContext';
import { deleteCurrentAuthAccount, logout } from '../../services/authService';
import { colors } from '../../theme/palette';
import { friendlyFirebaseError } from '../../utils/firebaseErrors';

function AccessibilityToggle({ label, description, value, onValueChange }: {
  label: string;
  description?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
}) {
  const { highContrast } = useAccessibility();
  return (
    <View style={styles.toggleRow}>
      <View style={styles.toggleCopy}>
        <Text style={styles.toggleLabel}>{label}</Text>
        {description ? <Text style={styles.toggleDescription}>{description}</Text> : null}
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        accessibilityRole="switch"
        accessibilityLabel={label}
        accessibilityState={{ checked: value }}
        trackColor={{ false: highContrast ? '#555555' : colors.line, true: highContrast ? '#000000' : colors.mossDark }}
        thumbColor={highContrast ? '#FFFFFF' : colors.white}
      />
    </View>
  );
}

export function SettingsScreen() {
  const { account } = useAuth(); const { largeText, highContrast, highlightFocus, simplifiedInterface, setLargeText, setHighContrast, setHighlightFocus, setSimplifiedInterface } = useAccessibility();
  const [confirmLogout, setConfirmLogout] = useState(false); const [confirmDelete, setConfirmDelete] = useState(false); const [loading, setLoading] = useState(false);
  const confirmLogoutAccount = async () => {
    try { await logout(); }
    catch { Alert.alert('Erro', 'Não foi possível sair.'); }
    finally { setConfirmLogout(false); }
  };
  const removeAccount = async () => {
    if (!account || account.role === 'admin') return;
    setLoading(true);
    try { await deleteCurrentAuthAccount(account.role); }
    catch (error) { Alert.alert('Não foi possível excluir', friendlyFirebaseError(error)); }
    finally { setLoading(false); setConfirmDelete(false); }
  };
  return (
    <ScrapbookScreen>
      <JournalHeader eyebrow="Preferências" title="Configurações" subtitle="Controle sua sessão e os dados guardados no Memora." />
      <PaperCard style={styles.card}>
        <Text style={styles.title}>Acessibilidade</Text>
        <AccessibilityToggle label="Texto ampliado" description="Aumenta o tamanho dos textos para facilitar a leitura." value={largeText} onValueChange={(value) => setLargeText(value).catch(() => Alert.alert('Erro', 'Não foi possível salvar essa preferência.'))} />
        <AccessibilityToggle label="Alto contraste" description="Realça a diferença entre textos, elementos e fundo." value={highContrast} onValueChange={(value) => setHighContrast(value).catch(() => Alert.alert('Erro', 'Não foi possível salvar essa preferência.'))} />
        <AccessibilityToggle label="Destacar foco e seleção" description="Contorno forte em campos focados e opções selecionadas." value={highlightFocus} onValueChange={(value) => setHighlightFocus(value).catch(() => Alert.alert('Erro', 'Não foi possível salvar essa preferência.'))} />
        <AccessibilityToggle label="Interface simplificada" description="Reduz enfeites visuais sem esconder textos ou funções." value={simplifiedInterface} onValueChange={(value) => setSimplifiedInterface(value).catch(() => Alert.alert('Erro', 'Não foi possível salvar essa preferência.'))} />
      </PaperCard>
      <PaperCard style={styles.card}><Text style={styles.title}>Sessão</Text><Text style={styles.text}>Encerre o acesso neste aparelho sem apagar suas memórias.</Text><PrimaryButton label="Sair da conta" onPress={() => setConfirmLogout(true)} /></PaperCard>
      {account?.role !== 'admin' ? <PaperCard style={styles.card}><Text style={[styles.title, { color: colors.danger }]}>Excluir conta</Text><Text style={styles.text}>Esta ação remove seu perfil, suas memórias e, no caso de empresa, os lugares cadastrados. Ela não pode ser desfeita.</Text><SecondaryButton label="Excluir minha conta" onPress={() => setConfirmDelete(true)} loading={loading} /></PaperCard> : null}
      <ConfirmationModal visible={confirmLogout} title="Sair da conta?" message="Tem certeza de que deseja sair da sua conta neste aparelho? Suas memórias continuarão salvas." confirmLabel="Sair da conta" onCancel={() => setConfirmLogout(false)} onConfirm={confirmLogoutAccount} />
      <ConfirmationModal visible={confirmDelete} title="Excluir a conta definitivamente?" message="Seu perfil e seus dados pessoais serão removidos. Para confirmar, toque em Excluir conta." confirmLabel="Excluir conta" destructive onCancel={() => setConfirmDelete(false)} onConfirm={removeAccount} />
    </ScrapbookScreen>
  );
}
const styles = StyleSheet.create({
  card: { gap: 14 },
  title: { color: colors.ink, fontSize: 20, fontWeight: '700' },
  text: { color: colors.inkSoft, lineHeight: 21 },
  toggleRow: { minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  toggleCopy: { flex: 1, gap: 4 },
  toggleLabel: { color: colors.ink, fontSize: 15, fontWeight: '700' },
  toggleDescription: { color: colors.inkSoft, fontSize: 12, lineHeight: 17 },
});
