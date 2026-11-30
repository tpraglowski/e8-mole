// Osobna konfiguracja do testów reguł (wymaga działającego emulatora Firestore).
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { environment: 'node', include: ['rules-tests/**/*.test.ts'], testTimeout: 20000 },
});
