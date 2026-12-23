// Tiny WebAudio sound effects (no external assets).

let ctx: AudioContext | null = null;

function ac(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as any).webkitAudioContext;
  if (!Ctx) return null;
  if (!ctx) ctx = new Ctx();
  if (ctx.state === 'suspended') { ctx.resume().catch(() => {}); }
  return ctx;
}

function tone(freq: number, dur = 0.12, type: OscillatorType = 'sine', gain = 0.06, when = 0, slideTo?: number) {
  const c = ac(); if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, c.currentTime + when);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + when + dur);
  g.gain.setValueAtTime(0.0001, c.currentTime + when);
  g.gain.exponentialRampToValueAtTime(gain, c.currentTime + when + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + when + dur);
  o.connect(g); g.connect(c.destination);
  o.start(c.currentTime + when);
  o.stop(c.currentTime + when + dur + 0.02);
}

function noise(dur = 0.15, gain = 0.04) {
  const c = ac(); if (!c) return;
  const bufferSize = Math.floor(c.sampleRate * dur);
  const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource(); src.buffer = buffer;
  const g = c.createGain();
  g.gain.setValueAtTime(gain, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
  src.connect(g); g.connect(c.destination);
  src.start(); src.stop(c.currentTime + dur);
}

export function sfxTick() { tone(900, 0.06, 'square', 0.025); }
export function sfxTickUrgent() { tone(1200, 0.07, 'square', 0.035); tone(900, 0.06, 'square', 0.02, 0.06); }
export function sfxRound() { tone(523,0.1,'sine',0.05,0); tone(784,0.14,'sine',0.05,0.08); }
export function sfxWin() { tone(523,0.1,'sine',0.05,0); tone(659,0.1,'sine',0.05,0.1); tone(784,0.18,'sine',0.06,0.2); }
export function sfxPop() { tone(700,0.07,'sine',0.05,0,1200); }

export function sfxReaction(kind: string) {
  switch (kind) {
    case 'laugh':
      tone(520,0.08,'triangle',0.05,0); tone(760,0.08,'triangle',0.05,0.07); tone(620,0.1,'triangle',0.05,0.14); tone(860,0.12,'triangle',0.04,0.22);
      break;
    case 'cry':
      tone(520,0.18,'sine',0.04,0,260); tone(420,0.2,'sine',0.035,0.12,220);
      break;
    case 'wow':
      tone(300,0.25,'sawtooth',0.03,0,1400); noise(0.08,0.02);
      break;
    case 'love':
      tone(660,0.12,'sine',0.05,0); tone(880,0.16,'sine',0.05,0.1); tone(990,0.18,'sine',0.04,0.2);
      break;
    case 'confused':
      tone(340,0.1,'square',0.03,0); tone(280,0.12,'square',0.03,0.1); tone(320,0.12,'square',0.02,0.22);
      break;
    case 'fire':
      noise(0.18,0.05); tone(180,0.18,'sawtooth',0.035,0,90); tone(220,0.12,'triangle',0.03,0.05);
      break;
    default:
      sfxPop();
  }
}
