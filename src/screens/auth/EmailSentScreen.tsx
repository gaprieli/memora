import { AccessibleText as Text } from '../../components/AccessibleText';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, StyleSheet } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { JournalHeader, PaperCard, PrimaryButton, ScrapbookScreen, SecondaryButton } from '../../components';
import { checkEmailVerification, logout, resendVerificationEmail } from '../../services/authService';
import { colors } from '../../theme/palette';
import type { AuthStackParamList } from '../../types';
import { friendlyFirebaseError } from '../../utils/firebaseErrors';

type Props = NativeStackScreenProps<AuthStackParamList, 'EmailSent'>;

export function EmailSentScreen({ route, navigation }: Props) {
  const [verified, setVerified] = useState(false);
  const [checking, setChecking] = useState(false);
  const [resending, setResending] = useState(false);
  const [notice, setNotice] = useState(
    route.params.verificationEmailSent === false
      ? 'Não foi possível enviar o e-mail. Você pode tentar novamente abaixo.'
      : '',
  );
  const checkingRef = useRef(false);

  const checkVerification = useCallback(async () => {
    if (checkingRef.current || verified) return;
    checkingRef.current = true;
    setChecking(true);
    try {
      const emailIsVerified = await checkEmailVerification(route.params.email);
      if (!emailIsVerified) {
        setNotice('Ainda não recebemos a confirmação. Abra o link no e-mail e tente novamente.');
        return;
      }
      await logout();
      setVerified(true);
      setNotice('');
    } catch (error) {
      setNotice(friendlyFirebaseError(error));
    } finally {
      checkingRef.current = false;
      setChecking(false);
    }
  }, [route.params.email, verified]);

  useEffect(() => {
    void checkVerification();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void checkVerification();
    });
    return () => subscription.remove();
  }, [checkVerification]);

  const resendEmail = async () => {
    if (resending || checking) return;
    setResending(true);
    setNotice('');
    try {
      const emailWasSent = await resendVerificationEmail(route.params.email);
      if (emailWasSent) {
        setNotice('E-mail de confirmação reenviado. Verifique sua caixa de entrada e o spam.');
      } else {
        await checkVerification();
      }
    } catch (error) {
      setNotice(friendlyFirebaseError(error));
    } finally {
      setResending(false);
    }
  };

  return (
    <ScrapbookScreen contentStyle={styles.content}>
      <JournalHeader
        eyebrow={verified ? 'Cadastro concluído' : 'Quase lá'}
        title={verified ? 'Conta confirmada' : 'Confira seu e-mail'}
        subtitle={verified
          ? 'Agora você já pode entrar no Memora.'
          : 'Confirme seu endereço para liberar o acesso ao Memora.'}
      />
      <PaperCard style={styles.card}>
        <Text style={styles.icon}>{verified ? '✓' : '✉'}</Text>
        <Text style={styles.message}>
          {verified
            ? 'Sua conta foi criada com sucesso! Agora realize o login para entrar.'
            : 'Verifique sua caixa de entrada para confirmar seu e-mail.'}
        </Text>
        <Text style={styles.email}>{route.params.email}</Text>
        {!verified ? (
          <>
            <Text style={styles.message}>
              Abra o link de confirmação. Ao retornar ao aplicativo, verificaremos o estado atualizado
              da sua conta. Se não encontrar o e-mail, solicite um novo abaixo.
            </Text>
            {notice ? <Text style={styles.notice}>{notice}</Text> : null}
            <PrimaryButton
              label="Já confirmei, verificar agora"
              onPress={() => void checkVerification()}
              loading={checking}
              disabled={resending}
            />
            <SecondaryButton
              label={resending ? 'Reenviando...' : 'Reenviar e-mail'}
              onPress={() => void resendEmail()}
              disabled={checking || resending}
            />
            <SecondaryButton
              label="Voltar para o login"
              onPress={() => navigation.navigate('Login', { email: route.params.email })}
              disabled={checking || resending}
            />
          </>
        ) : (
          <>
            <PrimaryButton
              label="Ir para o login"
              onPress={() => navigation.reset({
                index: 0,
                routes: [{ name: 'Login', params: { email: route.params.email } }],
              })}
            />
          </>
        )}
      </PaperCard>
    </ScrapbookScreen>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, justifyContent: 'center' },
  card: { gap: 18 },
  icon: { fontSize: 48, textAlign: 'center', color: colors.mossDark },
  message: { color: colors.ink, fontSize: 16, lineHeight: 24, textAlign: 'center' },
  email: { color: colors.mossDark, fontSize: 17, fontWeight: '900', textAlign: 'center' },
  notice: { color: colors.terracotta, fontSize: 14, lineHeight: 20, textAlign: 'center' },
});
