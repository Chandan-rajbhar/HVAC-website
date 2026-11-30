// Subtle native Web Audio API tactile click feedback for buttons, links, and swatches

let audioCtx = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) {
      audioCtx = new Ctx();
    }
  }
  return audioCtx;
}

function triggerTone(ctx, { pitch, duration, volume }) {
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(pitch, now);
  osc.frequency.exponentialRampToValueAtTime(pitch * 0.42, now + duration);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.01);
}

export function playClickSound({ pitch = 680, duration = 0.048, volume = 0.14 } = {}) {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      ctx
        .resume()
        .then(() => triggerTone(ctx, { pitch, duration, volume }))
        .catch(() => {});
    } else {
      triggerTone(ctx, { pitch, duration, volume });
    }
  } catch {
    // Ignore audio errors when browser policy restricts playback
  }
}

export function playSelectSound() {
  playClickSound({ pitch: 820, duration: 0.042, volume: 0.14 });
}

export function initGlobalClickAudio() {
  if (typeof document === 'undefined') return () => {};

  const handleGlobalClick = (e) => {
    const target = e.target?.closest?.(
      'button, [role="button"], [role="option"], a[href], input[type="color"], input[type="checkbox"], input[type="radio"], select, label'
    );
    if (!target || target.disabled) return;
    playClickSound();
  };

  // Use capture phase so stopPropagation() in nested components never blocks audio feedback
  document.addEventListener('pointerdown', handleGlobalClick, { capture: true, passive: true });
  return () => document.removeEventListener('pointerdown', handleGlobalClick, { capture: true });
}
