// Subtle native Web Audio API tactile click feedback for buttons and swatches

let audioCtx = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) {
      audioCtx = new Ctx();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playClickSound({ pitch = 520, duration = 0.032, volume = 0.035 } = {}) {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(pitch * 0.55, now + duration);

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration);
  } catch {
    // Ignore audio errors when browser autoplay/audio policy restricts playback
  }
}

export function playSelectSound() {
  playClickSound({ pitch: 680, duration: 0.028, volume: 0.03 });
}

export function initGlobalClickAudio() {
  if (typeof document === 'undefined') return () => {};

  const handleGlobalClick = (e) => {
    const target = e.target?.closest?.(
      'button, [role="button"], a[href], input[type="color"], input[type="checkbox"], input[type="radio"]'
    );
    if (!target || target.disabled) return;
    playClickSound();
  };

  document.addEventListener('click', handleGlobalClick, { passive: true });
  return () => document.removeEventListener('click', handleGlobalClick);
}
