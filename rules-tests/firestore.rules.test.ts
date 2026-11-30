// Testy reguł Firestore na emulatorze: `npm run test:rules`
// Sprawdzają, że każdy widzi TYLKO swoje dane, a reszta bazy jest zamknięta.
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';
import fs from 'node:fs';
import {
  assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, deleteDoc, collection, getDocs } from 'firebase/firestore';

let env: RulesTestEnvironment;
const profile = (id: string) => ({ version: 2, profileId: id, nickname: 'Rakieta', xp: 10 });

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-e8-mole',
    firestore: { rules: fs.readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 },
  });
});
afterAll(async () => { await env.cleanup(); });
beforeEach(async () => { await env.clearFirestore(); });

describe('reguły Firestore', () => {
  it('właściciel czyta i zapisuje swój dokument konta i profile', async () => {
    const db = env.authenticatedContext('alice').firestore();
    await assertSucceeds(setDoc(doc(db, 'users/alice'), { updatedAt: 1 }));
    await assertSucceeds(setDoc(doc(db, 'users/alice/profiles/p1'), profile('p1')));
    await assertSucceeds(getDoc(doc(db, 'users/alice/profiles/p1')));
    await assertSucceeds(getDocs(collection(db, 'users/alice/profiles')));
    await assertSucceeds(deleteDoc(doc(db, 'users/alice/profiles/p1')));
  });

  it('inny zalogowany użytkownik nie ma dostępu', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'users/alice/profiles/p1'), profile('p1'));
    });
    const bob = env.authenticatedContext('bob').firestore();
    await assertFails(getDoc(doc(bob, 'users/alice/profiles/p1')));
    await assertFails(getDocs(collection(bob, 'users/alice/profiles')));
    await assertFails(setDoc(doc(bob, 'users/alice/profiles/p1'), profile('p1')));
    await assertFails(deleteDoc(doc(bob, 'users/alice/profiles/p1')));
    await assertFails(getDoc(doc(bob, 'users/alice')));
  });

  it('niezalogowany nie ma dostępu do niczego', async () => {
    const anon = env.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(anon, 'users/alice')));
    await assertFails(setDoc(doc(anon, 'users/alice/profiles/p1'), profile('p1')));
  });

  it('profil musi mieć pole version i zgodny profileId', async () => {
    const db = env.authenticatedContext('alice').firestore();
    await assertFails(setDoc(doc(db, 'users/alice/profiles/p1'), { nickname: 'X' }));
    await assertFails(setDoc(doc(db, 'users/alice/profiles/p1'), profile('inny')));
  });

  it('inne kolekcje są zamknięte', async () => {
    const db = env.authenticatedContext('alice').firestore();
    await assertFails(setDoc(doc(db, 'scores/x'), { a: 1 }));
    await assertFails(getDoc(doc(db, 'scores/x')));
  });
});
