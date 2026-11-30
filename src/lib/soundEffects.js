// Smart hardware / modular gadget Web Audio API sound effects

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

function triggerGadgetClick(ctx, { pitch = 1120, volume = 0.12 } = {}) {
  const now = ctx.currentTime;

  // 1. Crisp micro-switch mechanical snap
  const snapOsc = ctx.createOscillator();
  const snapGain = ctx.createGain();
  snapOsc.type = 'triangle';
  snapOsc.frequency.setValueAtTime(1600, now);
  snapOsc.frequency.exponentialRampToValueAtTime(340, now + 0.02);

  snapGain.gain.setValueAtTime(0.001, now);
  snapGain.gain.linearRampToValueAtTime(volume * 0.9, now + 0.002);
  snapGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);

  snapOsc.connect(snapGain);
  snapGain.connect(ctx.destination);
  snapOsc.start(now);
  snapOsc.stop(now + 0.025);

  // 2. Subtle smart-gadget electronic lock-in blip
  const blipOsc = ctx.createOscillator();
  const blipGain = ctx.createGain();
  blipOsc.type = 'sine';
  blipOsc.frequency.setValueAtTime(pitch, now + 0.008);
  blipOsc.frequency.exponentialRampToValueAtTime(pitch * 1.28, now + 0.048);

  blipGain.gain.setValueAtTime(0.0001, now + 0.008);
  blipGain.gain.linearRampToValueAtTime(volume * 0.65, now + 0.013);
  blipGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.052);

  blipOsc.connect(blipGain);
  blipGain.connect(ctx.destination);
  blipOsc.start(now + 0.008);
  blipOsc.stop(now + 0.056);
}

export function playClickSound({ pitch = 1120, volume = 0.12 } = {}) {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      ctx
        .resume()
        .then(() => triggerGadgetClick(ctx, { pitch, volume }))
        .catch(() => {});
    } else {
      triggerGadgetClick(ctx, { pitch, volume });
    }
  } catch {
    // Ignore audio errors when browser policy restricts playback
  }
}

export function playSelectSound() {
  playClickSound({ pitch: 1320, volume: 0.12 });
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
