// =============================================================
// Własne, małe konfetti i fajerwerki na <canvas> (bez bibliotek).
// Każda animacja trwa poniżej 4 sekund; dotknięcie ją przerywa.
// =============================================================

interface Particle {
  x: number; y: number; vx: number; vy: number;
  size: number; color: string; rot: number; vr: number; life: number; shape: 'rect' | 'dot';
}

export interface ConfettiOptions {
  colors: string[];
  duration?: number;        // ms, maks. 3800
  fireworks?: boolean;      // dodatkowe wybuchy fajerwerków
  count?: number;
}

/**
 * Odpala konfetti na pełnym ekranie.
 * Zwraca Promise kończący się, gdy animacja się skończy lub zostanie pominięta.
 */
export function confetti(opts: ConfettiOptions): Promise<void> {
  const duration = Math.min(opts.duration ?? 2500, 3800);
  const canvas = document.createElement('canvas');
  canvas.className = 'fx-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  const g = canvas.getContext('2d')!;
  const dpr = window.devicePixelRatio || 1;
  const W = window.innerWidth, H = window.innerHeight;
  canvas.width = W * dpr; canvas.height = H * dpr;
  g.scale(dpr, dpr);

  const parts: Particle[] = [];
  const pick = () => opts.colors[Math.floor(Math.random() * opts.colors.length)];

  // Wybuch konfetti z dołu-środka
  const burst = (cx: number, cy: number, n: number, speed: number, shape: Particle['shape']) => {
    for (let i = 0; i < n; i++) {
      const a = shape === 'dot' ? Math.random() * Math.PI * 2 : -Math.PI / 2 + (Math.random() - 0.5) * 1.6;
      const v = speed * (0.4 + Math.random() * 0.8);
      parts.push({
        x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        size: shape === 'dot' ? 2 + Math.random() * 2 : 5 + Math.random() * 6,
        color: pick(), rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3,
        life: 1, shape,
      });
    }
  };
  burst(W / 2, H * 0.75, opts.count ?? 140, Math.max(W, H) / 55, 'rect');

  return new Promise((resolve) => {
    const start = performance.now();
    let nextFirework = 300;
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      canvas.remove();
      window.removeEventListener('pointerdown', finish);
      resolve();
    };
    window.addEventListener('pointerdown', finish); // dotknięcie = pomiń

    const frame = (now: number) => {
      if (done) return;
      const t = now - start;
      if (opts.fireworks && t > nextFirework && t < duration - 900) {
        burst(W * (0.2 + Math.random() * 0.6), H * (0.15 + Math.random() * 0.3), 60, 6, 'dot');
        nextFirework += 450;
      }
      g.clearRect(0, 0, W, H);
      for (const p of parts) {
        p.vy += p.shape === 'dot' ? 0.06 : 0.25;  // grawitacja
        p.vx *= 0.99;
        p.x += p.vx; p.y += p.vy; p.rot += p.vr;
        if (p.shape === 'dot') p.life -= 0.012;
        if (t > duration - 600) p.life -= 0.03;     // wygaszanie na końcu
        g.globalAlpha = Math.max(0, p.life);
        g.fillStyle = p.color;
        if (p.shape === 'rect') {
          g.save(); g.translate(p.x, p.y); g.rotate(p.rot);
          g.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
          g.restore();
        } else {
          g.beginPath(); g.arc(p.x, p.y, p.size, 0, Math.PI * 2); g.fill();
        }
      }
      if (t < duration) requestAnimationFrame(frame);
      else finish();
    };
    requestAnimationFrame(frame);
  });
}
