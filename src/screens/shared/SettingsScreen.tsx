import { AccessibleText as Text } from '../../components/AccessibleText';
import React, { useState } from 'react';
import { Alert, StyleSheet } from 'react-native';
import { ConfirmationModal, JournalHeader, PaperCard, PrimaryButton, ScrapbookScreen, SecondaryButton } from '../../components';
import { useAuth } from '../../contexts/AuthContext';
import { useAccessibility } from '../../contexts/AccessibilityContext';
import { deleteCurrentAuthAccount, logout } from '../../services/authService';
import { deleteOwnedMemories } from '../../services/userService';
import { colors } from '../../theme/palette';
import { friendlyFirebaseError } from '../../utils/firebaseErrors';

export function SettingsScreen() {
  const { account } = useAuth(); const { largeText, highContrast, setLargeText, setHighContrast } = useAccessibility();
  const [confirmDelete, setConfirmDelete] = useState(false); const [loading, setLoading] = useState(false);
  const removeAccount = async () => {
    if (!account || account.role === 'admin') return;
    setLoading(true);
    try { if (account.role === 'user') await deleteOwnedMemories(account.uid); await deleteCurrentAuthAccount(account.role); }
    catch (error) { Alert.alert('Não foi possível excluir', friendlyFirebaseError(error)); }
    finally { setLoading(false); setConfirmDelete(false); }
  };
  return (
    <ScrapbookScreen>
      <JournalHeader eyebrow="Preferências" title="Configurações" subtitle="Controle sua sessão e os dados guardados no Memora." />
      <PaperCard style={styles.card}><Text style={styles.title}>Acessibilidade</Text><Text style={styles.text}>As alterações são aplicadas imediatamente às telas do aplicativo e ficam salvas neste aparelho.</Text><SecondaryButton label={largeText ? 'Desativar texto ampliado' : 'Aumentar tamanho da letra'} onPress={() => setLargeText(!largeText).catch(() => Alert.alert('Erro', 'Não foi possível salvar essa preferência.'))} /><SecondaryButton label={highContrast ? 'Desativar alto contraste' : 'Ativar alto contraste'} onPress={() => setHighContrast(!highContrast).catch(() => Alert.alert('Erro', 'Não foi possível salvar essa preferência.'))} /></PaperCard>
      <PaperCard style={styles.card}><Text style={styles.title}>Sessão</Text><Text style={styles.text}>Encerre o acesso neste aparelho sem apagar suas memórias.</Text><PrimaryButton label="Sair da conta" onPress={() => logout().catch(() => Alert.alert('Erro', 'Não foi possível sair.'))} /></PaperCard>
      {account?.role !== 'admin' ? <PaperCard style={styles.card}><Text style={[styles.title, { color: colors.danger }]}>Excluir conta</Text><Text style={styles.text}>Esta ação remove seu perfil e, no caso de viajante, as memórias cadastradas. Ela não pode ser desfeita.</Text><SecondaryButton label="Excluir minha conta" onPress={() => setConfirmDelete(true)} loading={loading} /></PaperCard> : null}
      <ConfirmationModal visible={confirmDelete} title="Excluir a conta definitivamente?" message="Seu perfil e seus dados pessoais serão removidos. Para confirmar, toque em Excluir conta." confirmLabel="Excluir conta" destructive onCancel={() => setConfirmDelete(false)} onConfirm={removeAccount} />
    </ScrapbookScreen>
  );
}
const styles = StyleSheet.create({ card: { gap: 14 }, title: { color: colors.ink, fontSize: 20, fontWeight: '700' }, text: { color: colors.inkSoft, lineHeight: 21 } });
