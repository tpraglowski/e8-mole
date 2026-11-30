// Testy zapisu: migracja starych wersji i rozdzielność profili.
import { beforeEach, describe, expect, it } from 'vitest';
import { comboOf, defaultState, migrate, STATE_VERSION } from '../src/state/state';
import {
  createProfile, deleteProfile, exportJSON, importJSON, listProfiles, loadProfile, memoryKV, save, state, useStorage,
} from '../src/state/store';

const AV = { body: 'round', color: 'mint', hair: 'none', acc: 'none' };

describe('migracja zapisu', () => {
  it('wersja 1 → bieżąca: ukończone lekcje trafiają do kombinacji 8-1', () => {
    const v1 = { version: 1, profileId: 'p1', nickname: 'Ala', xp: 120, completed: ['l1', 'l2'] };
    const s = migrate(v1);
    expect(s.version).toBe(STATE_VERSION);
    expect(s.xp).toBe(120);
    expect(s.combos['8-1'].completedLessons).toEqual(['l1', 'l2']);
    expect((s as any).completed).toBeUndefined();
  });
  it('uzupełnia brakujące pola, nie ruszając istniejących', () => {
    const s = migrate({ version: 2, profileId: 'p1', nickname: 'Ola', xp: 5, settings: { theme: 'dark' } });
    expect(s.settings.theme).toBe('dark');
    expect(s.settings.sound).toBe(true);
    expect(s.xp).toBe(5);
    expect(s.history).toEqual({});
    expect(s.streak.count).toBe(0);
  });
  it('zapis bez numeru wersji traktuje jak wersję 1', () => {
    const s = migrate({ profileId: 'x', nickname: 'X', completed: ['a'] });
    expect(s.combos['8-1'].completedLessons).toEqual(['a']);
  });
  it('odrzuca uszkodzone dane', () => {
    expect(() => migrate(null)).toThrow();
  });
  it('postęp w kombinacjach klasa+semestr jest osobny', () => {
    const s = defaultState('p', 'P');
    comboOf(s, '7-1').completedLessons.push('a');
    comboOf(s, '8-2').completedLessons.push('b');
    expect(comboOf(s, '7-1').completedLessons).toEqual(['a']);
    expect(comboOf(s, '8-2').completedLessons).toEqual(['b']);
  });
});

describe('profile', () => {
  beforeEach(() => useStorage(memoryKV()));

  it('każdy profil ma osobny postęp oraz wybór klasy i semestru', () => {
    const a = createProfile('Ala', AV);
    const b = createProfile('Bartek', AV);
    loadProfile(a.profileId);
    state().xp = 300;
    state().grade = 8; state().semester = 1;
    save();
    loadProfile(b.profileId);
    expect(state().xp).toBe(0);
    expect(state().grade).toBeNull();
    loadProfile(a.profileId);
    expect(state().xp).toBe(300);
    expect(state().grade).toBe(8);
  });
  it('najwyżej 4 profile', () => {
    for (let i = 0; i < 4; i++) createProfile('P' + i, AV);
    expect(() => createProfile('Piąty', AV)).toThrow();
    expect(listProfiles()).toHaveLength(4);
  });
  it('usunięcie profilu nie rusza innych', () => {
    const a = createProfile('Ala', AV);
    const b = createProfile('Bartek', AV);
    loadProfile(b.profileId); state().xp = 42; save();
    deleteProfile(a.profileId);
    expect(listProfiles().map((p) => p.nickname)).toEqual(['Bartek']);
    expect(loadProfile(b.profileId)!.xp).toBe(42);
    expect(loadProfile(a.profileId)).toBeNull();
  });
  it('eksport i import przenoszą postęp do bieżącego profilu', () => {
    const a = createProfile('Ala', AV);
    loadProfile(a.profileId); state().xp = 77; save();
    const file = exportJSON();
    const b = createProfile('Bartek', AV);
    loadProfile(b.profileId);
    importJSON(file);
    expect(state().xp).toBe(77);
    expect(state().profileId).toBe(b.profileId);
    expect(loadProfile(a.profileId)!.xp).toBe(77);
  });
});
