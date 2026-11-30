# E8 Mole

Gra do nauki przed **egzaminem ósmoklasisty** z języka polskiego, matematyki i angielskiego – w stylu krótkich, codziennych lekcji. Działa na telefonie, tablecie i komputerze, także bez internetu (PWA).

## Co jest w środku

- **Mapa sekcji** – przedmioty na zmianę: polski → matematyka → angielski. Kolejna sekcja otwiera się po ukończeniu poprzedniej.
- **Lekcje** – krótka karta z wyjaśnieniem, potem ok. 8 ćwiczeń (5–7 minut). Zła odpowiedź: od razu wyjaśnienie, a pytanie wraca na koniec lekcji.
- **12 rodzajów ćwiczeń** – jedna/kilka odpowiedzi, prawda/fałsz, luki, wpisywanie, układanie wyrazów, pary, słuchanie (max 2 odsłuchania), czytanie, fiszki, zadania tekstowe z częściami a/b/c, zadania otwarte z wzorcową odpowiedzią.
- **Powtórka na start każdej sesji** – zaległe pytania (5 pudełek Leitnera: 1, 3, 7, 14, 30 dni) plus mieszanka z bieżącego i wcześniejszego semestru oraz z klas 4–6. Do tego **tryb błędów** i **wyzwanie dnia** za podwójne XP.
- **Mini-gry** (łap odpowiedź, walka z bossem), **egzamin próbny** z limitem czasu, **odznaki**, **liga tygodniowa**, **karty kolekcjonerskie**, **statystyki**, **raport tygodnia**, **pojedynek rodzic kontra dziecko**.
- **Do 4 profili** na urządzeniu, awatar składany z części, wybór klasy (7/8) i semestru (1/2) z osobnym postępem.
- **Autozapis** w przeglądarce, eksport/import pliku z postępem, opcjonalne konto rodzica z synchronizacją (Firebase).
- Motyw jasny/ciemny, rozmiar tekstu, czcionka łatwa do czytania, czytanie na głos, klawiatura matematyczna, sterowanie klawiaturą (1–4, Enter, Esc).

## Uruchomienie

Potrzebny jest [Node.js](https://nodejs.org) (wersja 20 lub nowsza).

```bash
npm install      # raz, pobiera biblioteki
npm run dev      # wersja robocza: http://localhost:5173/e8-mole/
npm test         # testy
npm run build    # wersja do publikacji (folder dist/)
```

## Jak dodać pytania lub sekcję

Cała treść jest w plikach JSON w folderze `content/`:

```
content/grade8/semester1/math/ulamki.json   ← jedna sekcja = jeden plik
content/practice/math.json                  ← arkusz egzaminu próbnego
content/review/grade5/math.json             ← bank powtórek z klasy 5 (tylko do powtórek, bez mapy)
```

Zakres materiału z klas 4–6 dla banków powtórek jest w [docs/zakres-klas-4-6.md](docs/zakres-klas-4-6.md).

Nowa sekcja = nowy plik w odpowiednim folderze (klasa, semestr, przedmiot). Kod się nie zmienia. Po dodaniu uruchom `npm test` – testy sprawdzą, czy plik ma poprawną budowę.

Przykład pytania:

```json
{
  "id": "mat-frac-001",
  "type": "single_choice",
  "topic": "fractions-basics",
  "difficulty": 1,
  "grade": 8,
  "semester": 1,
  "prompt": "Ile to jest 1/2 + 1/4?",
  "options": ["1/4", "2/6", "3/4", "1"],
  "answer": 2,
  "explanation": "1/2 = 2/4, więc 2/4 + 1/4 = 3/4."
}
```

Kolejność odpowiedzi jest losowana w aplikacji, więc poprawna odpowiedź może stać w pliku na dowolnym miejscu.

## Prywatność

- Postęp zapisuje się w przeglądarce. Bez konta nic nie wychodzi z urządzenia.
- Z kontem w chmurze trzymamy tylko: pseudonim, wybrane części awatara i postęp. Bez prawdziwych imion, zdjęć, e-maili dzieci, reklam i analityki.
- Pytania są oryginalne, napisane w stylu egzaminu – nie są kopiami arkuszy CKE ani podręczników.

## Technologia

TypeScript, Vite, zwykły DOM i CSS, Vitest, vite-plugin-pwa, Firebase (Authentication + Firestore). Strona: GitHub Pages.
