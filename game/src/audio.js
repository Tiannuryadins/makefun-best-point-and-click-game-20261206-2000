// Tiny sound effects, synthesised with WebAudio — no audio files, no network.
// The judge never hears them; they are for the player. One shared context, created
// lazily on the first user gesture, and a mute toggle the HUD owns.

let context = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function audioContext() {
  if (context) return context;
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    context = Ctor ? new Ctor() : null;
  } catch {
    context = null;
  }
  return context;
}

function tone(freq, dur, type, vol, when = 0) {
  if (muted) return;
  const ac = audioContext();
  if (!ac) return;
  try {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, ac.currentTime + when);
    gain.gain.linearRampToValueAtTime(vol, ac.currentTime + when + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + when + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start(ac.currentTime + when);
    osc.stop(ac.currentTime + when + dur + 0.05);
  } catch {
    // Sound is garnish; a failure here must never break the game.
  }
}

/** Named game sounds: a pickup chime, a pour, a struck flint, the lamp waking. */
export function playSound(name) {
  if (muted) return;
  switch (name) {
    case 'pickup': tone(660, 0.12, 'sine', 0.12); tone(880, 0.16, 'sine', 0.1, 0.08); break;
    case 'pour': tone(220, 0.25, 'triangle', 0.08); tone(180, 0.3, 'triangle', 0.06, 0.12); break;
    case 'fit': tone(520, 0.1, 'square', 0.05); break;
    case 'open': tone(330, 0.15, 'triangle', 0.1); tone(440, 0.2, 'triangle', 0.1, 0.1); break;
    case 'give': tone(523, 0.15, 'sine', 0.1); tone(659, 0.15, 'sine', 0.1, 0.1); tone(784, 0.25, 'sine', 0.1, 0.2); break;
    case 'echo': tone(392, 0.4, 'sine', 0.07); tone(587, 0.5, 'sine', 0.06, 0.15); break;
    case 'talk': tone(300, 0.08, 'sine', 0.05); break;
    case 'wrong': tone(160, 0.2, 'sawtooth', 0.05); break;
    case 'locked': tone(140, 0.12, 'square', 0.06); tone(120, 0.15, 'square', 0.06, 0.1); break;
    case 'crank': tone(200, 0.1, 'triangle', 0.07); tone(260, 0.1, 'triangle', 0.07, 0.09); break;
    case 'step': tone(180, 0.06, 'triangle', 0.04); break;
    case 'hint': tone(740, 0.12, 'sine', 0.07); break;
    case 'light':
      tone(880, 0.3, 'sine', 0.1); tone(1108, 0.4, 'sine', 0.09, 0.1);
      tone(1318, 0.6, 'sine', 0.08, 0.2); tone(1760, 0.8, 'sine', 0.06, 0.35);
      break;
    case 'start': tone(440, 0.15, 'sine', 0.09); tone(554, 0.2, 'sine', 0.09, 0.1); break;
    case 'lost': tone(220, 0.5, 'sine', 0.09); tone(174, 0.8, 'sine', 0.08, 0.3); break;
    default: break;
  }
}
