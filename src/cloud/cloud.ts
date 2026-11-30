// =============================================================
// Konto rodzica i synchronizacja z chmurą (Firebase).
// - Najpierw zawsze zapis lokalny (działa offline).
// - Po zalogowaniu i z internetem: po każdym zapisie wysyłamy stan
//   do Firestore: users/{uid}/profiles/{profileId}.
// - Na nowym urządzeniu pobieramy kopię z chmury.
// - Gdy kopie się różnią: zostaje ta z większym postępem, a druga
//   NIE jest kasowana bez potwierdzenia (trafia do kopii lokalnej).
// Biblioteka Firebase ładuje się dopiero, gdy jest potrzebna.
// =============================================================

import { firebaseConfig } from './config';
import { backupProfile, listProfiles, MAX_PROFILES, onSave, peekProfile, putProfile } from '../state/store';
import { migrate, progressScore, type SaveState } from '../state/state';
import { dialog, toast } from '../ui/app';
import { withLoading } from '../ui/loading';

type FB = {
  auth: typeof import('firebase/auth');
  fs: typeof import('firebase/firestore');
  authInst: import('firebase/auth').Auth;
  db: import('firebase/firestore').Firestore;
};

let fb: FB | null = null;
let user: import('firebase/auth').User | null = null;
const authListeners: ((signedIn: boolean) => void)[] = [];

export function cloudConfigured(): boolean {
  return firebaseConfig !== null;
}

export function currentUser() {
  return user;
}

export function onAuthChange(fn: (signedIn: boolean) => void) {
  authListeners.push(fn);
}

/** Ładuje Firebase (tylko gdy jest konfiguracja). */
async function load(): Promise<FB | null> {
  if (fb || !firebaseConfig) return fb;
  const [{ initializeApp }, auth, fs] = await Promise.all([
    import('firebase/app'), import('firebase/auth'), import('firebase/firestore'),
  ]);
  const app = initializeApp(firebaseConfig);
  const authInst = auth.getAuth(app);
  auth.useDeviceLanguage(authInst);
  fb = { auth, fs, authInst, db: fs.getFirestore(app) };
  return fb;
}

/** Start: nasłuchuj logowania i wysyłaj zapisy do chmury. */
export async function initCloud() {
  if (!cloudConfigured()) return;
  const f = await load();
  if (!f) return;
  f.auth.onAuthStateChanged(f.authInst, async (u) => {
    const wasSignedIn = !!user;
    user = u;
    // Bez kreta na całą synchronizację: w trakcie mogą pojawić się pytania (okienka),
    // a ekran ładowania nie może ich zasłaniać. Kret pokazuje się tylko przy pobieraniu.
    if (u && !wasSignedIn) await syncAll().catch(() => toast('Nie udało się zsynchronizować z chmurą.'));
    authListeners.forEach((fn) => fn(!!u));
  });
  // Po każdym zapisie lokalnym: wyślij do chmury (z małym opóźnieniem).
  const timers = new Map<string, number>();
  onSave((s) => {
    if (!user || !navigator.onLine) return;
    clearTimeout(timers.get(s.profileId));
    timers.set(s.profileId, window.setTimeout(() => upload(s).catch(() => { /* spróbujemy przy następnym zapisie */ }), 1500));
  });
  window.addEventListener('online', () => { if (user) syncAll().catch(() => {}); });
}

function profileDoc(f: FB, uid: string, profileId: string) {
  return f.fs.doc(f.db, 'users', uid, 'profiles', profileId);
}

async function upload(s: SaveState) {
  const f = await load();
  if (!f || !user) return;
  // Dokument konta: tylko znacznik czasu – bez e-maila i danych osobowych.
  await f.fs.setDoc(f.fs.doc(f.db, 'users', user.uid), { updatedAt: Date.now() }, { merge: true });
  await f.fs.setDoc(profileDoc(f, user.uid, s.profileId), JSON.parse(JSON.stringify(s)));
}

/** Pełna synchronizacja po zalogowaniu. */
export async function syncAll() {
  const f = await load();
  if (!f || !user) return;
  const snap = await withLoading(f.fs.getDocs(f.fs.collection(f.db, 'users', user.uid, 'profiles')));
  const cloud = new Map<string, SaveState>();
  snap.forEach((d) => { try { cloud.set(d.id, migrate(d.data())); } catch { /* pomiń uszkodzony */ } });

  // 1) Profile z chmury: pobierz albo rozstrzygnij konflikt.
  for (const [id, remote] of cloud) {
    const local = peekProfile(id);
    if (!local) {
      if (listProfiles().length < MAX_PROFILES) putProfile(remote);
      continue;
    }
    if (JSON.stringify({ ...local, updatedAt: 0 }) === JSON.stringify({ ...remote, updatedAt: 0 })) continue;
    const localMore = progressScore(local) >= progressScore(remote);
    const winner = localMore ? local : remote;
    const loser = localMore ? remote : local;
    const choice = await dialog('Dwie wersje profilu',
      `Profil „${local.nickname}” ma inną wersję w chmurze i na tym urządzeniu.\n\n` +
      `Na tym urządzeniu: ${local.xp} XP\nW chmurze: ${remote.xp} XP\n\n` +
      'Zachowam wersję z większym postępem. Druga zostanie zapisana jako kopia na tym urządzeniu (nic nie zostanie skasowane).',
      [{ label: localMore ? 'Zachowaj wersję z chmury' : 'Zachowaj wersję z urządzenia' }, { label: 'Zachowaj większy postęp', kind: 'primary' }]);
    const keep = choice === 0 ? loser : winner;
    const drop = choice === 0 ? winner : loser;
    backupProfile(drop, 'sync-' + Date.now());
    putProfile(keep);
    await withLoading(upload(keep));
  }

  // 2) Profile tylko na tym urządzeniu (tryb gościa): zaproponuj przeniesienie na konto.
  const localOnly = listProfiles().filter((p) => !cloud.has(p.id));
  if (localOnly.length) {
    const free = MAX_PROFILES - cloud.size;
    if (free <= 0) { toast('Konto ma już 4 profile – profile z tego urządzenia zostają lokalnie.'); return; }
    const move = await dialog('Przenieść postęp na konto?',
      `Na tym urządzeniu są profile bez konta: ${localOnly.map((p) => p.nickname).join(', ')}.\nCzy zapisać je na koncie, żeby były dostępne na innych urządzeniach?`,
      [{ label: 'Nie teraz' }, { label: 'Przenieś', kind: 'primary' }]);
    if (move === 1) {
      for (const p of localOnly.slice(0, free)) {
        const s = peekProfile(p.id);
        if (s) await withLoading(upload(s));
      }
      toast('Profile zapisane na koncie.');
    }
  }
}

// ---------- logowanie ----------

function plError(e: unknown): string {
  const code = (e as { code?: string })?.code ?? '';
  const map: Record<string, string> = {
    'auth/invalid-email': 'Nieprawidłowy adres e-mail.',
    'auth/invalid-credential': 'Zły e-mail lub hasło.',
    'auth/wrong-password': 'Złe hasło.',
    'auth/user-not-found': 'Nie ma konta z tym adresem.',
    'auth/email-already-in-use': 'Konto z tym adresem już istnieje.',
    'auth/weak-password': 'Hasło jest za słabe (min. 6 znaków).',
    'auth/popup-closed-by-user': 'Okno logowania zostało zamknięte.',
    'auth/network-request-failed': 'Brak połączenia z internetem.',
    'auth/requires-recent-login': 'Ze względów bezpieczeństwa zaloguj się ponownie i powtórz.',
    'auth/too-many-requests': 'Za dużo prób. Spróbuj za chwilę.',
  };
  return map[code] ?? 'Coś poszło nie tak. Spróbuj ponownie.';
}

async function run<T>(fn: (f: FB) => Promise<T>): Promise<T> {
  const f = await load();
  if (!f) throw new Error('Chmura nie jest skonfigurowana.');
  try {
    return await withLoading(fn(f));
  } catch (e) {
    throw new Error(plError(e));
  }
}

export const signInGoogle = () => run((f) => f.auth.signInWithPopup(f.authInst, new f.auth.GoogleAuthProvider()));
export const signInEmail = (email: string, pass: string) => run((f) => f.auth.signInWithEmailAndPassword(f.authInst, email, pass));
export const registerEmail = (email: string, pass: string) => run((f) => f.auth.createUserWithEmailAndPassword(f.authInst, email, pass));
export const resetPassword = (email: string) => run((f) => f.auth.sendPasswordResetEmail(f.authInst, email));
export const signOutUser = () => run((f) => f.auth.signOut(f.authInst));

/** Usuwa wszystkie dane z Firestore i samo konto. Dane lokalne zostają. */
export async function deleteAccount() {
  await run(async (f) => {
    if (!user) return;
    const uid = user.uid;
    const snap = await f.fs.getDocs(f.fs.collection(f.db, 'users', uid, 'profiles'));
    await Promise.all(snap.docs.map((d) => f.fs.deleteDoc(d.ref)));
    await f.fs.deleteDoc(f.fs.doc(f.db, 'users', uid));
    await f.auth.deleteUser(user);
  });
}
