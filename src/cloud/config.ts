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

export const firebaseConfig = {
  apiKey: 'AIzaSyBT5evJu9Qgm2Df8tr_XRsvnfIYx66eA80',
  authDomain: 'e8-mole-app.firebaseapp.com',
  projectId: 'e8-mole-app',
  storageBucket: 'e8-mole-app.firebasestorage.app',
  messagingSenderId: '568417690254',
  appId: '1:568417690254:web:75561bac6e1c5e80be1fdf'
} as FirebaseWebConfig | null;
