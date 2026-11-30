// =============================================================
// Przechowywanie w przeglądarce (localStorage).
// - Lista profili:   "e8mole:profiles"
// - Stan profilu:     "e8mole:profile:<id>"
// Gra zapisuje się sama: po każdej odpowiedzi, przy starcie/końcu
// lekcji oraz przy zamknięciu karty (visibilitychange, pagehide).
// =============================================================

import { defaultState, migrate, type AvatarOptions, type SaveState } from './state';

export const MAX_PROFILES = 4;
const PROFILES_KEY = 'e8mole:profiles';
const profileKey = (id: string) => `e8mole:profile:${id}`;

export interface ProfileMeta {
  id: string;
  nickname: string;
  avatar: AvatarOptions;
}

interface ProfilesFile {
  version: 1;
  list: ProfileMeta[];
  activeId: string | null;
}

/** Miejsce zapisu – w testach podmieniamy na obiekt w pamięci. */
export interface KV {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
  removeItem(k: string): void;
}

let kv: KV = typeof localStorage !== 'undefined' ? localStorage : memoryKV();

export function memoryKV(): KV {
  const m = new Map<string, string>();
  return {
    getItem: (k) => (m.has(k) ? m.get(k)! : null),
    setItem: (k, v) => void m.set(k, v),
    removeItem: (k) => void m.delete(k),
  };
}

/** Tylko dla testów. */
export function useStorage(store: KV) { kv = store; current = null; }

// ---------- profile ----------

function readProfiles(): ProfilesFile {
  try {
    const raw = kv.getItem(PROFILES_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* uszkodzony plik – zaczynamy od nowa, stany profili zostają */ }
  return { version: 1, list: [], activeId: null };
}

function writeProfiles(p: ProfilesFile) {
  kv.setItem(PROFILES_KEY, JSON.stringify(p));
}

export function listProfiles(): ProfileMeta[] {
  return readProfiles().list;
}

export function activeProfileId(): string | null {
  return readProfiles().activeId;
}

export function createProfile(nickname: string, avatar: AvatarOptions): SaveState {
  const p = readProfiles();
  if (p.list.length >= MAX_PROFILES) throw new Error(`Można mieć najwyżej ${MAX_PROFILES} profile.`);
  const id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const state = defaultState(id, nickname.trim().slice(0, 20) || 'Gracz', avatar);
  p.list.push({ id, nickname: state.nickname, avatar });
  writeProfiles(p);
  kv.setItem(profileKey(id), JSON.stringify(state));
  return state;
}

export function deleteProfile(id: string) {
  const p = readProfiles();
  p.list = p.list.filter((x) => x.id !== id);
  if (p.activeId === id) p.activeId = null;
  writeProfiles(p);
  kv.removeItem(profileKey(id));
  if (current?.profileId === id) current = null;
}

/** Wczytuje stan profilu (z migracją) i ustawia go jako aktywny. */
export function loadProfile(id: string): SaveState | null {
  const raw = kv.getItem(profileKey(id));
  if (!raw) return null;
  const state = migrate(JSON.parse(raw));
  const p = readProfiles();
  p.activeId = id;
  writeProfiles(p);
  current = state;
  return state;
}

/** Wczytuje stan BEZ aktywowania (np. do synchronizacji). */
export function peekProfile(id: string): SaveState | null {
  const raw = kv.getItem(profileKey(id));
  return raw ? migrate(JSON.parse(raw)) : null;
}

/** Zapisuje cały stan podanego profilu (np. z chmury). */
export function putProfile(state: SaveState) {
  const p = readProfiles();
  const meta = { id: state.profileId, nickname: state.nickname, avatar: state.avatar };
  const i = p.list.findIndex((x) => x.id === state.profileId);
  if (i >= 0) p.list[i] = meta;
  else {
    if (p.list.length >= MAX_PROFILES) throw new Error(`Można mieć najwyżej ${MAX_PROFILES} profile.`);
    p.list.push(meta);
  }
  writeProfiles(p);
  kv.setItem(profileKey(state.profileId), JSON.stringify(state));
  if (current?.profileId === state.profileId) current = state;
}

/** Kopia zapasowa (np. przegrana wersja przy konflikcie z chmurą). */
export function backupProfile(state: SaveState, label: string) {
  kv.setItem(`e8mole:backup:${state.profileId}:${label}`, JSON.stringify(state));
}

// ---------- bieżący stan + autozapis ----------

let current: SaveState | null = null;
type Listener = (s: SaveState) => void;
const listeners: Listener[] = [];

/** Bieżący (aktywny) profil. */
export function state(): SaveState {
  if (!current) throw new Error('Brak aktywnego profilu');
  return current;
}

export function hasState(): boolean {
  return current !== null;
}

/** Wywoływane po każdym zapisie (wskaźnik "zapisano", synchronizacja z chmurą). */
export function onSave(fn: Listener) {
  listeners.push(fn);
}

/** Zapisz bieżący stan teraz. */
export function save() {
  if (!current) return;
  current.updatedAt = Date.now();
  kv.setItem(profileKey(current.profileId), JSON.stringify(current));
  // Aktualizuj nazwę/awatar na liście profili.
  const p = readProfiles();
  const meta = p.list.find((x) => x.id === current!.profileId);
  if (meta && (meta.nickname !== current.nickname || JSON.stringify(meta.avatar) !== JSON.stringify(current.avatar))) {
    meta.nickname = current.nickname;
    meta.avatar = current.avatar;
    writeProfiles(p);
  }
  for (const fn of listeners) fn(current);
}

/** Zmień stan i od razu zapisz. */
export function update(fn: (s: SaveState) => void) {
  fn(state());
  save();
}

/** Zapis przy chowaniu/zamykaniu karty. */
export function installAutosave() {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') save();
  });
  window.addEventListener('pagehide', () => save());
}

// ---------- eksport / import ----------

/** Plik kopii zapasowej z postępem bieżącego profilu. */
export function exportJSON(): string {
  return JSON.stringify({ app: 'E8 Mole', exportedAt: new Date().toISOString(), state: state() }, null, 2);
}

/** Wczytuje kopię zapasową do bieżącego profilu. Stary stan zostaje jako kopia. */
export function importJSON(text: string) {
  const data = JSON.parse(text);
  const incoming = migrate(data.state ?? data);
  const cur = state();
  backupProfile(cur, 'before-import-' + Date.now());
  incoming.profileId = cur.profileId; // importujemy do bieżącego profilu
  current = incoming;
  save();
}
