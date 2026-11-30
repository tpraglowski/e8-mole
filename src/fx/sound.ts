// =============================================================
// Dźwięki generowane w przeglądarce (Web Audio) – bez plików mp3.
// Przeglądarki pozwalają grać dopiero po pierwszym kliknięciu,
// więc AudioContext tworzymy przy pierwszym dotknięciu ekranu.
// =============================================================

let ctx: AudioContext | null = null;
let soundOn = true;
let musicOn = false;
let musicTimer: number | null = null;

/** Wywołaj raz przy starcie – czeka na pierwsze dotknięcie. */
export function initAudioOnFirstTap() {
  const start = () => {
    if (!ctx) {
      try { ctx = new AudioContext(); } catch { ctx = null; }
    }
    if (musicOn) startMusic();
    window.removeEventListener('pointerdown', start);
    window.removeEventListener('keydown', start);
  };
  window.addEventListener('pointerdown', start);
  window.addEventListener('keydown', start);
}

export function setSound(on: boolean) { soundOn = on; }
export function setMusic(on: boolean) {
  musicOn = on;
  if (on) startMusic(); else stopMusic();
}

/** Jeden krótki ton. */
function tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', vol = 0.12) {
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  const t = ctx.currentTime + start;
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(vol, t + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

export function sfx(name: 'correct' | 'wrong' | 'lesson' | 'celebrate' | 'tap') {
  if (!soundOn || !ctx) return;
  switch (name) {
    case 'correct': tone(660, 0, 0.15); tone(880, 0.09, 0.22); break;
    case 'wrong': tone(220, 0, 0.25, 'triangle', 0.1); tone(180, 0.12, 0.3, 'triangle', 0.08); break;
    case 'lesson': [523, 659, 784].forEach((f, i) => tone(f, i * 0.12, 0.3)); break;
    case 'celebrate': [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.35, 'triangle')); break;
    case 'tap': tone(440, 0, 0.06, 'sine', 0.05); break;
  }
}

// ---------- spokojna muzyka w tle (opcjonalna) ----------

const MELODY = [262, 330, 392, 330, 294, 349, 440, 349, 262, 330, 392, 523, 392, 330, 294, 262];

function startMusic() {
  if (!ctx || musicTimer !== null) return;
  let i = 0;
  musicTimer = window.setInterval(() => {
    if (!musicOn) return;
    tone(MELODY[i % MELODY.length], 0, 0.9, 'sine', 0.025);
    if (i % 4 === 0) tone(MELODY[i % MELODY.length] / 2, 0, 1.6, 'sine', 0.02);
    i++;
  }, 600);
}

function stopMusic() {
  if (musicTimer !== null) { clearInterval(musicTimer); musicTimer = null; }
}
