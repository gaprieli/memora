import { AccessibleText as Text } from '../../components/AccessibleText';
import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { PasswordEye } from '../../components/PasswordEye';
import { FormField, PrimaryButton } from '../../components';
import { EmailVerificationRequiredError, login } from '../../services/authService';
import { useAuth } from '../../contexts/AuthContext';
import { MemoraBrand } from '../../components/MemoraBrand';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAccessibility } from '../../contexts/AccessibilityContext';
import { TravelCollage } from '../../components/TravelCollage';
import { colors, typography } from '../../theme/palette';
import type { AuthStackParamList } from '../../types';
import { friendlyFirebaseError } from '../../utils/firebaseErrors';
import { isValidEmail } from '../../utils/validation';

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

export function LoginScreen({ navigation, route }: Props) {
  const { width } = useWindowDimensions();
  const wide = width >= 760;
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
          <View style={[styles.spread, wide && styles.spreadWide]}>
            <View style={[styles.hero, wide && styles.half, highContrast && styles.contrast]}>
              <MemoraBrand inverse />
              {!highContrast && <TravelCollage />}
              <Text style={[styles.descriptor, highContrast && styles.contrastText]}>Seu diário de viagens</Text>
            </View>
            <Animated.View entering={FadeInDown.duration(340)} style={[styles.sheet, wide && styles.half, highContrast && styles.contrast]}>
              <View style={styles.form}>
                <View style={styles.formHeading}>
                  <Text accessibilityRole="header" style={styles.title}>Entre no Memora</Text>
                </View>
                <FormField label="E-mail" value={identifier} onChangeText={setIdentifier} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" placeholder="email@exemplo.com" />
                <View style={styles.passwordRow}>
                  <View style={styles.passwordField}>
                    <FormField label="Senha" value={password} onChangeText={setPassword} secureTextEntry={!showPassword} autoComplete="current-password" />
                  </View>
                  <PasswordEye visible={showPassword} onPress={() => setShowPassword((value) => !value)} />
                </View>
                <View style={styles.links}>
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
            </Animated.View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.purple },
  keyboard: { flex: 1, backgroundColor: colors.purple },
  content: { flexGrow: 1, justifyContent: 'center', padding: 18, paddingBottom: 32 },
  spread: { width: '100%', alignSelf: 'center', maxWidth: 950, gap: 16 },
  spreadWide: { flexDirection: 'row', gap: 20, alignItems: 'center' },
  half: { flex: 1 },
  hero: { gap: 4, paddingVertical: 6, paddingHorizontal: 6 },
  descriptor: { color: colors.white, fontSize: 16, fontWeight: '700', textAlign: 'center' },
  sheet: { backgroundColor: colors.paperLight, borderWidth: 1, borderBottomWidth: 5, borderRightWidth: 3, borderColor: colors.ink, borderRadius: 25 },
  form: { width: '100%', padding: 18, gap: 12 },
  formHeading: { paddingBottom: 11, marginBottom: 2, borderBottomWidth: 1, borderStyle: 'dashed', borderColor: colors.line },
  title: { color: colors.ink, fontFamily: typography.editorial, fontSize: 32, fontWeight: '900', letterSpacing: -1.1 },
  subtitle: { color: colors.inkSoft, fontSize: 14, lineHeight: 21 },
  passwordRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  passwordField: { flex: 1 },
  links: { alignItems: 'flex-start', marginTop: -10, marginBottom: -6 },
  link: { minHeight: 44, justifyContent: 'center' },
  linkText: { color: colors.mossDark, fontSize: 14, fontWeight: '700' },
  register: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', columnGap: 9, marginTop: 4 },
  contrast: { backgroundColor: '#FFFFFF' },
  contrastText: { color: '#111111' },
});
