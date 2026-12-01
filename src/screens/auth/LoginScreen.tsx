import { AccessibleText as Text } from '../../components/AccessibleText';
import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { FormField, PaperCard, PrimaryButton, ScrapbookScreen, SecondaryButton } from '../../components';
import { EmailVerificationRequiredError, login } from '../../services/authService';
import { useAuth } from '../../contexts/AuthContext';
import { MemoraBrand } from '../../components/MemoraBrand';
import { TravelPostcard } from '../../components/TravelPostcard';
import { colors, typography } from '../../theme/palette';
import type { AuthStackParamList } from '../../types';
import { friendlyFirebaseError } from '../../utils/firebaseErrors';
import { isValidEmail } from '../../utils/validation';

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

export function LoginScreen({ navigation, route }: Props) {
  const { width } = useWindowDimensions();
  const { refreshAccount } = useAuth();
  const [identifier, setIdentifier] = useState(route.params?.email ?? '');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const submit = async () => {
    if (!isValidEmail(identifier) || !password) return Alert.alert('Confira os dados', 'Informe um e-mail válido e sua senha.');
    setLoading(true);
    try { await login(identifier, password); await refreshAccount(); }
    catch (error) {
      if (error instanceof EmailVerificationRequiredError) {
        navigation.navigate('EmailSent', { email: error.email });
      } else {
        Alert.alert('Não foi possível entrar', friendlyFirebaseError(error));
      }
    }
    finally { setLoading(false); }
  };

  return (
    <ScrapbookScreen keyboard contentStyle={styles.content}>
      <View style={[styles.layout, width >= 780 && styles.wideLayout]}>
        <View style={styles.intro}>
          <MemoraBrand />
          <Text accessibilityRole="header" style={styles.title}>Toda viagem vira história.</Text>
          <Text style={styles.subtitle}>Seu diário de viagem para guardar lugares, sentimentos e histórias que merecem ficar.</Text>
          <TravelPostcard />
        </View>
        <PaperCard style={styles.card}>
          <View style={styles.cardHeader}>
            <Text accessibilityRole="header" style={styles.cardTitle}>De volta ao diário?</Text>
            <Text style={styles.subtitle}>Entre para abrir suas memórias.</Text>
          </View>
          <FormField label="E-mail" value={identifier} onChangeText={setIdentifier} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" placeholder="email@exemplo.com" />
          <FormField label="Senha" value={password} onChangeText={setPassword} secureTextEntry={!showPassword} autoComplete="current-password" />
          <Pressable style={styles.passwordToggle} onPress={() => setShowPassword((value) => !value)} accessibilityRole="button"><Text style={styles.registerText}>{showPassword ? 'Ocultar senha' : 'Mostrar senha'}</Text></Pressable>
          <PrimaryButton label="Entrar no meu diário" onPress={submit} loading={loading} />
          <SecondaryButton label="Esqueci minha senha" onPress={() => navigation.navigate('ForgotPassword')} />
          <View style={styles.register}>
            <Text style={styles.registerText}>Ainda não tem um diário?</Text>
            <SecondaryButton label="Criar uma conta" onPress={() => navigation.navigate('RegisterChoice')} />
          </View>
        </PaperCard>
      </View>
    </ScrapbookScreen>
  );
}

const styles = StyleSheet.create({
  content: { justifyContent: 'center', flexGrow: 1, paddingVertical: 32 },
  layout: { width: '100%', maxWidth: 1000, alignSelf: 'center', gap: 26 },
  wideLayout: { flexDirection: 'row', alignItems: 'center', gap: 48 },
  intro: { flex: 1, gap: 13 },
  title: { color: colors.ink, fontFamily: typography.editorial, fontWeight: '900', fontSize: 44, lineHeight: 47, letterSpacing: -1.8 },
  subtitle: { color: colors.inkSoft, fontSize: 15, lineHeight: 22 },
  card: { flex: 1, gap: 13, borderRadius: 26, padding: 23 },
  cardHeader: { gap: 4, marginBottom: 6 },
  cardTitle: { color: colors.ink, fontFamily: typography.editorial, fontSize: 28, fontWeight: '800' },
  register: { borderTopWidth: 1, borderColor: colors.line, paddingTop: 15, marginTop: 3, gap: 8 },
  registerText: { color: colors.inkSoft, fontSize: 14, textAlign: 'center' },
  passwordToggle: { alignSelf: 'flex-end', justifyContent: 'center', minHeight: 44, paddingHorizontal: 10, marginTop: -8, marginBottom: -6 },
});
