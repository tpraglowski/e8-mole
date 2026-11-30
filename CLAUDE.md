# E8 Mole – notatki dla Claude Code

Duolingo-style PWA do nauki przed egzaminem ósmoklasisty (polski, matematyka, angielski). Interfejs po polsku. Kod ma być prosty i dobrze skomentowany (po polsku) – czyta go rodzic z dzieckiem.

## Stack
TypeScript + Vite + zwykły DOM (bez frameworka) + zwykły CSS (zmienne CSS na wszystkie kolory). Vitest. vite-plugin-pwa (service worker, manifest). Firebase Auth + Firestore (ładowane leniwie, tylko gdy `src/cloud/config.ts` ma konfigurację). Hosting: GitHub Pages (`base: '/e8-mole/'`).

## Układ folderów
- `content/grade<7|8>/semester<1|2>/<subject>/<section>.json` – sekcje (lekcje + pytania). `content/practice/*.json` – arkusze egzaminu próbnego. `content/review/grade<4|5|6>/<subject>.json` – banki powtórek z klas 4–6 (zakres: `docs/zakres-klas-4-6.md`), tylko do lekcji „Powtórka”.
- `src/engine/` – sprawdzanie odpowiedzi (`check.ts`), Leitner (`leitner.ts`), przebieg lekcji z adaptacją trudności (`adaptive.ts`), skład powtórki (`recap.ts`). Bez DOM.
- `src/state/` – zapisany stan profilu + migracje (`state.ts`), localStorage/profile/eksport (`store.ts`), XP/serie/odznaki/liga (`progress.ts`), raporty (`reports.ts`).
- `src/ui/` – szkielet i router (`app.ts`), ćwiczenia (`exercises.ts`), awatar, kret, ikonki; `src/ui/screens/*` – ekrany (każdy woła `register(...)`).
- `src/games/` – mini-gry (szablon + catch + boss). `src/fx/` – konfetti, dźwięk (Web Audio), mowa. `src/cloud/` – konto i synchronizacja.
- `tests/` – testy Vitest (sprawdzanie odpowiedzi, Leitner, migracja, profile, poprawność treści).
- `firestore.rules`, `firebase.json` – reguły bezpieczeństwa i konfiguracja emulatora.

## Komendy
- `npm install` – zależności
- `npm run dev` – serwer deweloperski (http://localhost:5173/e8-mole/)
- `npm test` – testy jednostkowe (uruchamiaj przed każdym wydaniem)
- `npm run build` – typecheck + build do `dist/`
- `npm run test:rules` – testy reguł Firestore na emulatorze (wymaga firebase-tools i Javy)
- `npm run icons` – wygeneruj favicon i ikony PWA z SVG kreta

## Zasady
- Każda zmiana zapisu (`SaveState`) = podbij `STATE_VERSION` i dopisz krok w `migrate()`. Nigdy nie kasuj postępu.
- Sekcja może mieć `refresher` (ściąga proponowana na start działu) i `lektury` (temat → pełny tytuł lektury, pokazywany w ramce nad pytaniem).
- Nowe pytanie musi mieć: `id` (unikalne), `type`, `topic`, `difficulty` (1–3), `grade`, `semester`, `prompt`, `explanation`.
- Pytania piszemy sami, w stylu egzaminu – nie kopiujemy arkuszy CKE ani podręczników. Fabuła i karty: własne postacie i nazwy.
- Kret pojawia się w logo, na ekranie ładowania, przy seriach 5/10/15 idealnych odpowiedzi i na podsumowaniu lekcji (decyzja właściciela) – nie jest gadającą maskotką. Ikonki jednokolorowe (SVG, currentColor), zawsze z tekstem lub aria-label.
- Commit po każdej skończonej zmianie, krótkie wiadomości po angielsku w trybie rozkazującym, push na `main`.

## Bezpieczeństwo (bez wyjątków)
- Publikujemy tylko to, na co właściciel się zgodził: repozytorium GitHub, GitHub Pages, projekt Firebase (plan Spark, bez płatności). Na wszystko inne – zapytaj.
- Żadnych sekretów w repo: bez kluczy z prawem zapisu, plików kont serwisowych, haseł, `.env` (są w `.gitignore`). Klucze admina nigdy w kodzie klienta.
- Konfiguracja webowa Firebase (apiKey, projectId) nie jest sekretem – dane chronią reguły.
- `firestore.rules`: domyślnie wszystko zabronione; zalogowany użytkownik czyta i pisze tylko `users/{swoje uid}/**`. Przed wydaniem przetestuj reguły na emulatorze.
- Przechowujemy tylko pseudonim, opcje awatara i postęp. Bez prawdziwych imion, e-maili dzieci, zdjęć, analityki i reklam.
- Jeśli jakiś klucz wycieknie – od razu powiedz właścicielowi, żeby go unieważnił i wygenerował nowy.
- Logowania (`gh auth login`, `firebase login`) robi właściciel w terminalu; nigdy nie proś o hasło ani token w czacie.
