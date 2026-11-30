// =============================================================
// Konfiguracja Firebase (aplikacja webowa).
// To NIE są sekrety – te dane i tak trafiają do przeglądarki.
// Dane chronią reguły bezpieczeństwa w pliku firestore.rules.
// Gdy config jest null, aplikacja działa tylko lokalnie (tryb gościa).
// =============================================================

export interface FirebaseWebConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId: string;
}

export const firebaseConfig = null as FirebaseWebConfig | null;
