import { AccessibleText as Text } from '../../components/AccessibleText';
import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { FormField, PrimaryButton } from '../../components';
import { EmailVerificationRequiredError, login } from '../../services/authService';
import { useAuth } from '../../contexts/AuthContext';
import { MemoraBrand } from '../../components/MemoraBrand';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAccessibility } from '../../contexts/AccessibilityContext';
import { TravelPostcard } from '../../components/TravelPostcard';
import { colors } from '../../theme/palette';
import type { AuthStackParamList } from '../../types';
import { friendlyFirebaseError } from '../../utils/firebaseErrors';
import { isValidEmail } from '../../utils/validation';

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

export function LoginScreen({ navigation, route }: Props) {
  const { highContrast } = useAccessibility();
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
    <SafeAreaView style={[styles.screen, highContrast && styles.contrast]} edges={['top', 'left', 'right']}>
      <StatusBar style={highContrast ? 'dark' : 'light'} />
      <KeyboardAvoidingView style={[styles.keyboard, highContrast && styles.contrast]} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
          <View style={[styles.hero, highContrast && styles.contrast]}>
            {!highContrast && <View style={styles.orbit} pointerEvents="none" aria-hidden />}
            <View style={styles.heroRow}>
              <View style={styles.heroBrand}>
                <MemoraBrand inverse />
                <Text style={[styles.descriptor, highContrast && styles.contrastText]}>Diário de viagens</Text>
              </View>
              <TravelPostcard />
            </View>
          </View>
          <View style={[styles.sheet, highContrast && styles.contrast]}>
            <View style={styles.form}>
              <View style={styles.formHeading}>
                <Text accessibilityRole="header" style={styles.title}>Entre no Memora</Text>
                <Text style={styles.subtitle}>Acesse seu diário de viagens.</Text>
              </View>
              <FormField label="E-mail" value={identifier} onChangeText={setIdentifier} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" placeholder="email@exemplo.com" />
              <FormField label="Senha" value={password} onChangeText={setPassword} secureTextEntry={!showPassword} autoComplete="current-password" />
              <View style={styles.links}>
                <Pressable style={styles.link} onPress={() => setShowPassword((value) => !value)} accessibilityRole="button">
                  <Text style={styles.linkText}>{showPassword ? 'Ocultar senha' : 'Mostrar senha'}</Text>
                </Pressable>
                <Pressable style={styles.link} onPress={() => navigation.navigate('ForgotPassword')} accessibilityRole="button">
                  <Text style={styles.linkText}>Esqueci minha senha</Text>
                </Pressable>
              </View>
              <PrimaryButton label="Entrar" onPress={submit} loading={loading} />
              <View style={styles.register}>
                <Text style={styles.subtitle}>Primeira vez por aqui?</Text>
                <Pressable onPress={() => navigation.navigate('RegisterChoice')} accessibilityRole="button" style={styles.link}>
                  <Text style={styles.linkText}>Criar conta</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.ink },
  keyboard: { flex: 1, backgroundColor: colors.ink },
  content: { flexGrow: 1 },
  hero: { overflow: 'hidden', paddingHorizontal: 24, paddingTop: 22, paddingBottom: 42 },
  heroRow: { width: '100%', maxWidth: 480, alignSelf: 'center', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 14 },
  heroBrand: { flexShrink: 1, gap: 8 },
  descriptor: { color: '#B8E1D2', fontSize: 14 },
  orbit: { position: 'absolute', right: -60, top: -130, width: 310, height: 310, borderWidth: 24, borderColor: '#274654', borderRadius: 155 },
  sheet: { flexGrow: 1, backgroundColor: colors.paperLight, borderTopLeftRadius: 34, marginTop: -20 },
  form: { width: '100%', maxWidth: 528, alignSelf: 'center', paddingHorizontal: 24, paddingTop: 27, paddingBottom: 30, gap: 14 },
  formHeading: { gap: 5, marginBottom: 6 },
  title: { color: colors.ink, fontSize: 33, fontWeight: '800', letterSpacing: -1.2 },
  subtitle: { color: colors.inkSoft, fontSize: 14, lineHeight: 21 },
  links: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', columnGap: 12, marginTop: -9 },
  link: { minHeight: 44, justifyContent: 'center' },
  linkText: { color: colors.mossDark, fontSize: 14, fontWeight: '700' },
  register: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', columnGap: 9, marginTop: 4 },
  contrast: { backgroundColor: '#FFFFFF' },
  contrastText: { color: '#111111' },
});
