// =============================================================
// Czytanie na głos (speechSynthesis w przeglądarce).
// Polski tekst – polski głos, angielski – angielski.
// =============================================================

export function canSpeak(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

function pickVoice(lang: 'pl' | 'en'): SpeechSynthesisVoice | undefined {
  const voices = speechSynthesis.getVoices();
  const want = lang === 'pl' ? ['pl-PL', 'pl'] : ['en-GB', 'en-US', 'en'];
  for (const w of want) {
    const v = voices.find((x) => x.lang.replace('_', '-').toLowerCase().startsWith(w.toLowerCase()));
    if (v) return v;
  }
  return undefined;
}

/** Czyta tekst. Zwraca Promise, który kończy się po przeczytaniu. */
export function speak(text: string, lang: 'pl' | 'en', rate = 0.95): Promise<void> {
  return new Promise((resolve) => {
    if (!canSpeak()) return resolve();
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang === 'pl' ? 'pl-PL' : 'en-GB';
    const v = pickVoice(lang);
    if (v) u.voice = v;
    u.rate = rate;
    u.onend = () => resolve();
    u.onerror = () => resolve();
    speechSynthesis.speak(u);
  });
}

export function stopSpeaking() {
  if (canSpeak()) speechSynthesis.cancel();
}
