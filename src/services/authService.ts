import {
  createUserWithEmailAndPassword,
  deleteUser,
  fetchSignInMethodsForEmail,
  sendPasswordResetEmail,
  sendEmailVerification,
  reload,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { auth, db } from '../config/firebase';
import { isAdultBirthDate } from '../utils/validation';
import { normalizeUsername } from './usernameService';

export class EmailVerificationRequiredError extends Error {
  constructor(readonly email: string) {
    super('Seu e-mail ainda não foi confirmado.');
    this.name = 'EmailVerificationRequiredError';
  }
}

async function assertEmailVerified(user: User, fallbackEmail: string): Promise<void> {
  await reload(user);
  if (!user.emailVerified) {
    throw new EmailVerificationRequiredError(user.email ?? fallbackEmail);
  }
}

export interface TravelerRegistration {
  name: string; username: string; email: string; password: string; bio: string; birthDate: string; photoUrl: string;
}

export interface CompanyRegistration {
  name: string; username: string; cnpj: string; email: string; password: string; phone: string; address: string;
  country: string; state: string; city: string; birthDate: string;
}

export async function login(email: string, password: string): Promise<void> {
  const normalizedEmail = email.trim().toLowerCase();
  const credential = await signInWithEmailAndPassword(auth, normalizedEmail, password);
  try {
    await assertEmailVerified(credential.user, normalizedEmail);
  } catch (error) {
    if (!(error instanceof EmailVerificationRequiredError)) await signOut(auth);
    throw error;
  }
}

export async function checkEmailVerification(email: string): Promise<boolean> {
  const user = await getVerificationUser(email);
  await reload(user);
  return user.emailVerified;
}

export async function resendVerificationEmail(email: string): Promise<boolean> {
  const user = await getVerificationUser(email);
  await reload(user);
  if (user.emailVerified) return false;
  await sendEmailVerification(user);
  return true;
}

async function getVerificationUser(email: string) {
  const user = auth.currentUser;
  if (!user || user.email?.toLowerCase() !== email.trim().toLowerCase()) {
    throw new Error('Entre com a conta que precisa confirmar o e-mail para continuar.');
  }
  return user;
}

export async function isEmailAvailable(email: string): Promise<boolean> {
  if (!email.trim()) return false;
  return (await fetchSignInMethodsForEmail(auth, email.trim().toLowerCase())).length === 0;
}

export async function registerTraveler(input: TravelerRegistration): Promise<boolean> {
  if (!isAdultBirthDate(input.birthDate)) throw new Error('É necessário ter pelo menos 18 anos para criar uma conta.');
  const credential = await createUserWithEmailAndPassword(auth, input.email.trim(), input.password);
  try {
    const username = normalizeUsername(input.username); const batch = writeBatch(db);
    batch.set(doc(db, 'usernames', username), { uid: credential.user.uid, role: 'user' });
    batch.set(doc(db, 'users', credential.user.uid), {
      name: input.name.trim(), email: input.email.trim().toLowerCase(), role: 'user',
      username, bio: input.bio.trim(), birthDate: input.birthDate, photoUrl: input.photoUrl, emailVerificationRequired: true,
      status: 'active', createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'publicProfiles', credential.user.uid), { uid: credential.user.uid, name: input.name.trim(), username, photoUrl: input.photoUrl, bio: input.bio.trim(), role: 'user', status: 'active' });
    await batch.commit();
  } catch (error) {
    await deleteUser(credential.user).catch(() => undefined);
    throw error;
  }
  try {
    await sendEmailVerification(credential.user);
    return true;
  } catch {
    return false;
  }
}

export async function registerCompany(input: CompanyRegistration): Promise<boolean> {
  if (!isAdultBirthDate(input.birthDate)) throw new Error('É necessário ter pelo menos 18 anos para criar uma conta.');
  const credential = await createUserWithEmailAndPassword(auth, input.email.trim(), input.password);
  try {
    const username = normalizeUsername(input.username); const batch = writeBatch(db);
    batch.set(doc(db, 'usernames', username), { uid: credential.user.uid, role: 'company' });
    batch.set(doc(db, 'users', credential.user.uid), {
      name: input.name.trim(), email: input.email.trim().toLowerCase(), role: 'company',
      username, bio: '', birthDate: input.birthDate, photoUrl: '', emailVerificationRequired: true, status: 'active',
      createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'companies', credential.user.uid), {
      name: input.name.trim(), username, cnpj: input.cnpj, email: input.email.trim().toLowerCase(),
      phone: input.phone.trim(), address: input.address.trim(), country: input.country.trim(),
      state: input.state.trim(), city: input.city.trim(), status: 'approved',
      createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'publicProfiles', credential.user.uid), { uid: credential.user.uid, name: input.name.trim(), username, photoUrl: '', bio: '', role: 'company', status: 'active' });
    await batch.commit();
  } catch (error) {
    await deleteUser(credential.user).catch(() => undefined);
    throw error;
  }
  try {
    await sendEmailVerification(credential.user);
    return true;
  } catch {
    return false;
  }
}

export async function requestPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function logout(): Promise<void> { await signOut(auth); }

export async function deleteCurrentAuthAccount(role: 'user' | 'company' | 'admin'): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error('Sessão expirada. Entre novamente.');
  const lastSignIn = currentUser.metadata.lastSignInTime ? new Date(currentUser.metadata.lastSignInTime).getTime() : 0;
  if (!lastSignIn || Date.now() - lastSignIn > 5 * 60 * 1000) {
    throw new Error('Por segurança, saia e entre novamente antes de excluir sua conta.');
  }
  await deleteUser(currentUser);
}
