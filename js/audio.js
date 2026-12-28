// 효과음: 파일 없이 Web Audio 로 그때그때 만들어 냄 (끼익·부릉·삐뽀·발소리). 목소리 녹음만 파일로 틈
let ctx = null, master = null;
export const sound = { on: localStorage.getItem('ppippo.sound') !== '0' };

export function unlockAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    const comp = ctx.createDynamicsCompressor(); comp.connect(ctx.destination);
    master = ctx.createGain(); master.gain.value = 0.7; master.connect(comp);
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
}

const files = new Map();
export async function playFile(url, gain = 1) {
  if (!ctx) return null;
  try {
    if (!files.has(url)) files.set(url, fetch(url).then((r) => { if (!r.ok) throw new Error(url); return r.arrayBuffer(); }).then((b) => ctx.decodeAudioData(b)));
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = await files.get(url); g.gain.value = gain * 1.4;
    s.connect(g); g.connect(master); s.start();
    return { stop() { try { s.stop(); } catch { /* 이미 끝남 */ } } };
  } catch { files.delete(url); return null; }
}

function tone({ f0, f1 = f0, dur = 0.15, type = 'sine', vol = 0.4, at = 0, attack = 0.005, hold = false }) {
  if (!ctx || !sound.on) return;
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  if (hold) g.gain.setValueAtTime(vol, t + dur * 0.85);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
}

let noiseBuf = null;
function noise({ dur = 0.2, vol = 0.4, at = 0, freq = 1200, f1 = freq, q = 0.8, type = 'bandpass', attack = 0.005 }) {
  if (!ctx || !sound.on) return;
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t = ctx.currentTime + at, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; s.loop = true;
  f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random()); s.stop(t + dur + 0.02);
}

const SCALE = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568];
let siren = null;
export const sfx = {
  // 손맛: 낮은 '퍽' 위에 짧은 '착' (p = 세기 0~1). 다른 소리와 겹쳐서 맞는 느낌을 더함
  pow(p = 0.5) {
    tone({ f0: 150 + p * 50, f1: 55, dur: 0.1 + p * 0.06, type: 'sine', vol: 0.2 + p * 0.25 });
    noise({ dur: 0.05, vol: 0.1 + p * 0.14, freq: 3000, q: 1 });
  },
  // 지나가는 차: 부우웅
  car(big = false) { noise({ dur: 1.1, vol: 0.1, freq: big ? 180 : 320, f1: big ? 110 : 190, q: 0.7, attack: 0.45 }); },
  // 끼익! 멈춤
  screech(at = 0) {
    tone({ f0: 1500, f1: 900, dur: 0.38, type: 'sawtooth', vol: 0.06, at });
    tone({ f0: 1580, f1: 1010, dur: 0.36, type: 'square', vol: 0.03, at });
    noise({ dur: 0.4, vol: 0.2, freq: 2600, f1: 1300, q: 3, at });
    tone({ f0: 120, f1: 60, dur: 0.16, vol: 0.35, at: at + 0.36 });
  },
  honk() { for (const at of [0, 0.16]) { tone({ f0: 440, dur: 0.11, type: 'square', vol: 0.06, at, hold: true }); tone({ f0: 554, dur: 0.11, type: 'square', vol: 0.05, at, hold: true }); } },
  // 초록불 소리: 띠띠띠
  walkBeep() { tone({ f0: 1760, dur: 0.07, type: 'triangle', vol: 0.1 }); },
  signal(green) { (green ? [659, 988] : [659, 440]).forEach((f, i) => tone({ f0: f, dur: 0.22, type: 'triangle', vol: 0.3, at: i * 0.12 })); },
  hand() { tone({ f0: 500, f1: 1250, dur: 0.2, vol: 0.35 }); tone({ f0: 1250, dur: 0.18, type: 'triangle', vol: 0.15, at: 0.15 }); },
  look() { tone({ f0: 880, f1: 1175, dur: 0.12, type: 'triangle', vol: 0.25 }); },
  step(n) {
    noise({ dur: 0.06, vol: 0.2, freq: 260, q: 1 });
    tone({ f0: SCALE[n % SCALE.length], dur: 0.2, type: 'triangle', vol: 0.26 });
  },
  oops() { tone({ f0: 330, f1: 294, dur: 0.18, type: 'triangle', vol: 0.3 }); tone({ f0: 262, f1: 247, dur: 0.26, type: 'triangle', vol: 0.3, at: 0.18 }); },
  bird() { for (let i = 0; i < 3; i++) tone({ f0: 2300, f1: 3100, dur: 0.08, vol: 0.12, at: i * 0.13 }); },
  bell() { for (const at of [0, 0.14]) { tone({ f0: 2093, dur: 0.35, vol: 0.18, at }); tone({ f0: 2637, dur: 0.3, vol: 0.1, at }); } },
  clap() { noise({ dur: 0.13, vol: 0.75, freq: 1700, q: 0.6 }); tone({ f0: 240, f1: 110, dur: 0.1, vol: 0.3 }); },
  stamp() { tone({ f0: 190, f1: 70, dur: 0.14, vol: 0.55 }); noise({ dur: 0.07, vol: 0.3, freq: 600 }); },
  star(i = 0) { tone({ f0: SCALE[2 + i], dur: 0.3, type: 'triangle', vol: 0.28, at: 0.05 }); },
  whoosh() { noise({ dur: 0.45, vol: 0.18, freq: 500, f1: 2400, q: 1, attack: 0.15 }); },
  cheer() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone({ f0: f, dur: 0.35, type: 'triangle', vol: 0.28, at: i * 0.09 })); },
  // 삐뽀삐뽀: level 0~1 (가까울수록 큼), 0 이면 끔. 아이 귀에 세지 않게 둥근 소리로
  siren(level) {
    if (!ctx) return;
    if (level <= 0 || !sound.on) {
      if (siren) { const s = siren; siren = null; s.g.gain.setTargetAtTime(0, ctx.currentTime, 0.08); s.o.stop(ctx.currentTime + 0.5); }
      return;
    }
    if (!siren) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'triangle'; g.gain.value = 0;
      const t = ctx.currentTime;
      for (let i = 0; i < 60; i++) o.frequency.setValueAtTime(i % 2 ? 740 : 960, t + i * 0.38);
      o.connect(g); g.connect(master); o.start();
      siren = { o, g };
    }
    siren.g.gain.setTargetAtTime(level * 0.22, ctx.currentTime, 0.1);
  },
};
