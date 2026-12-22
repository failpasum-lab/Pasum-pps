import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  User,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const SCOPES = [
  'https://www.googleapis.com/auth/userinfo.profile',
  'https://www.googleapis.com/auth/userinfo.email',
];

export const ALLOWED_UM_DOMAINS = ['um.edu.my', 'siswa.um.edu.my'] as const;

export function isUmEmail(email: string | null | undefined): boolean {
  const lower = String(email || '').trim().toLowerCase();
  const at = lower.lastIndexOf('@');
  if (at === -1) return false;
  const domain = lower.slice(at + 1);
  return (ALLOWED_UM_DOMAINS as readonly string[]).includes(domain);
}

export interface UmAuthUser {
  uid: string;
  name: string;
  email: string;
  photoURL: string;
  emailVerified: boolean;
}

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
SCOPES.forEach((scope) => provider.addScope(scope));
provider.setCustomParameters({ prompt: 'select_account' });

// In-memory only token cache (never stored in localStorage or sessionStorage)
let cachedAccessToken: string | null = null;
let isSigningIn = false;

function toUmUser(user: User): UmAuthUser {
  const email = (user.email || '').trim().toLowerCase();
  const fallbackName = email.includes('@') ? email.split('@')[0] : 'Pengguna UM';
  return {
    uid: user.uid,
    name: (user.displayName || '').trim() || fallbackName,
    email,
    photoURL: user.photoURL || '',
    emailVerified: Boolean(user.emailVerified),
  };
}

function mapAuthError(err: unknown): string {
  const code =
    err && typeof err === 'object' && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';
  switch (code) {
    case 'auth/popup-blocked':
      return 'Tetingkap log masuk disekat oleh pelayar. Sila benarkan pop-up untuk laman ini dan cuba semula.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Log masuk dibatalkan sebelum selesai. Sila ketik butang Google UM untuk cuba semula.';
    case 'auth/unauthorized-domain':
      return 'Domain aplikasi ini belum dibenarkan untuk log masuk Google. Sila hubungi pentadbir sistem.';
    case 'auth/network-request-failed':
      return 'Sambungan rangkaian tergendala. Sila semak internet anda dan cuba semula.';
    case 'auth/operation-not-allowed':
      return 'Log masuk Google belum diaktifkan pada projek pengesahan ini.';
    default:
      if (err instanceof Error && err.message && !err.message.startsWith('Firebase:')) {
        return err.message;
      }
      return 'Log masuk Google UM tidak berjaya. Sila cuba semula.';
  }
}

export function initAuth(
  onAuthSuccess: (user: UmAuthUser, idToken: string) => void,
  onAuthFailure: (reason?: string) => void
): () => void {
  let settled = false;
  const safetyTimer = setTimeout(() => {
    if (!settled && !isSigningIn) {
      settled = true;
      onAuthFailure();
    }
  }, 6000);

  const unsub = onAuthStateChanged(
    auth,
    async (user: User | null) => {
      settled = true;
      clearTimeout(safetyTimer);
      if (!user) {
        cachedAccessToken = null;
        if (!isSigningIn) onAuthFailure();
        return;
      }

      if (!isUmEmail(user.email)) {
        cachedAccessToken = null;
        await auth.signOut().catch(() => undefined);
        onAuthFailure(
          'Akaun ini bukan akaun Universiti Malaya (@um.edu.my atau @siswa.um.edu.my). Sila log masuk menggunakan akaun Google UM anda.'
        );
        return;
      }

      try {
        const idToken = await user.getIdToken();
        onAuthSuccess(toUmUser(user), idToken);
      } catch {
        cachedAccessToken = null;
        if (!isSigningIn) onAuthFailure();
      }
    },
    (err) => {
      settled = true;
      clearTimeout(safetyTimer);
      cachedAccessToken = null;
      if (!isSigningIn) onAuthFailure(mapAuthError(err));
    }
  );

  return () => {
    clearTimeout(safetyTimer);
    unsub();
  };
}

export async function googleSignIn(): Promise<{
  user: UmAuthUser;
  idToken: string;
  accessToken: string | null;
}> {
  isSigningIn = true;
  try {
    const result = await signInWithPopup(auth, provider);
    const email = (result.user.email || '').trim().toLowerCase();

    if (!isUmEmail(email)) {
      cachedAccessToken = null;
      await auth.signOut().catch(() => undefined);
      throw new Error(
        `Akaun ${email || 'ini'} bukan akaun Universiti Malaya (@um.edu.my atau @siswa.um.edu.my). Sila pilih akaun Google UM anda.`
      );
    }

    const credential = GoogleAuthProvider.credentialFromResult(result);
    cachedAccessToken = credential?.accessToken || null;
    const idToken = await result.user.getIdToken(true);

    return {
      user: toUmUser(result.user),
      idToken,
      accessToken: cachedAccessToken,
    };
  } catch (err) {
    throw new Error(mapAuthError(err));
  } finally {
    isSigningIn = false;
  }
}

export async function getValidIdToken(forceRefresh = false): Promise<string | null> {
  const user = auth.currentUser;
  if (!user || !isUmEmail(user.email)) return null;
  try {
    return await user.getIdToken(forceRefresh);
  } catch {
    return null;
  }
}

export async function getAccessToken(): Promise<string | null> {
  return cachedAccessToken;
}

export async function logout(): Promise<void> {
  cachedAccessToken = null;
  await auth.signOut();
}
