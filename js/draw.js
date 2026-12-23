// 그림 그리기: 캐릭터·자동차·너구리 지킴이·신호등·배경. 단위는 모두 미터(발밑이 0, 위가 -)
// GPT 그림(sprites.js)이 들어오면 그걸 쓰고, 없으면 여기 코드 그림
import { ART } from './sprites.js';

export const INK = '#1c2b45';
export const TEAM = [
  { key: 'rabbit', coat: '#ff5a4d', dark: '#c9322a', fur: '#fff4ea', name: '토끼' },
  { key: 'bear', coat: '#2f8df5', dark: '#1c61b8', fur: '#b97a48', name: '곰' },
  { key: 'cat', coat: '#ffb300', dark: '#c98200', fur: '#f59a45', name: '고양이' },
  { key: 'dog', coat: '#2fb866', dark: '#1a8346', fur: '#e9cfa4', name: '강아지' },
];
const FONT = 'Pretendard, system-ui, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
const TAU = Math.PI * 2;

const write = (...a) => text(...a);
export function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function fs(g, fill, lw = 0.05) { g.fillStyle = fill; g.fill(); if (lw) { g.lineWidth = lw; g.strokeStyle = INK; g.stroke(); } }
function oval(g, x, y, a, b, fill, lw = 0.05, rot = 0) { g.beginPath(); g.ellipse(x, y, a, b, rot, 0, TAU); fs(g, fill, lw); }
function art(g, f, w, x = 0, y = 0) { const h = w * f.h / f.w; g.drawImage(f.cv, x - w / 2, y - h, w, h); }

export function text(g, s, x, y, size, fill, stroke = null, sw = 0.14, align = 'center') {
  g.font = `900 ${size}px ${FONT}`; g.textAlign = align; g.textBaseline = 'middle'; g.lineJoin = 'round';
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = size * sw * 2; g.strokeText(s, x, y); }
  g.fillStyle = fill; g.fillText(s, x, y);
}

// ───────── 우리 가족 (뒷모습). a: { arms:[왼,오] 각도(0 아래, ±π 위), look -1..1, step 걸음 위상, walk 0..1, bird 0..1 }
export function kid(g, i, a, t, rain) {
  const T = TEAM[i % 4], S = ART.sheet[T.key];
  const w = a.walk, ph = a.step * Math.PI, bob = Math.abs(Math.sin(ph)) * 0.05 * w + Math.sin(t * 2.4 + i) * 0.006;
  g.fillStyle = 'rgba(20,30,50,0.2)'; g.beginPath(); g.ellipse(0, 0.01, 0.36, 0.09, 0, 0, TAU); g.fill();
  g.lineCap = 'round'; g.lineJoin = 'round';
  const arm = (s) => {
    const raw = a.arms[s < 0 ? 0 : 1], up = Math.abs(raw) > 1.7, ang = S && up ? Math.sign(raw) * Math.min(Math.abs(raw), 2.72) : raw;   // 번쩍 든 팔은 머리 옆으로 살짝 벌림
    g.save(); g.translate(s * (S ? 0.185 : 0.225), (S ? -0.56 : -0.7) - bob); g.rotate(-ang);
    const f = S?.[5];
    if (f) { const h = up ? 0.6 : 0.42, aw = 0.42 * f.w / f.h * 0.88 * (up ? 1.12 : 1); g.drawImage(f.cv, -aw / 2, -0.06, aw, h); } else {
      rr(g, -0.075, -0.06, 0.15, 0.36, 0.075); fs(g, T.coat, 0.035);
      oval(g, 0, 0.33, 0.08, 0.08, T.fur, 0.035);
    }
    g.restore();
  };
  const upL = Math.abs(a.arms[0]) > 1.7, upR = Math.abs(a.arms[1]) > 1.7;
  if (!S) { if (!upL) arm(-1); if (!upR) arm(1); }
  if (S) {
    const pose = a.look < -0.4 ? 3 : a.look > 0.4 ? 4 : w > 0.2 ? (Math.sin(ph) > 0 ? 1 : 2) : 0;
    const f = S[pose] || S[0], k = 1.3 / (S[0]?.h || f.h);
    g.drawImage(f.cv, -f.ax * k, -f.h * k - bob, f.w * k, f.h * k);
  } else {
    // 다리
    for (const s of [-1, 1]) {
      const l = Math.max(0, Math.sin(ph) * s) * 0.13 * w;
      rr(g, s * 0.105 - 0.07, -0.26 - l, 0.14, 0.22, 0.05); fs(g, '#46618f', 0.035);
      rr(g, s * 0.105 - 0.09, -0.09 - l, 0.18, 0.1, 0.045); fs(g, T.dark, 0.035);
    }
    g.save(); g.translate(0, -bob);
    // 꼬리
    if (T.key === 'rabbit') oval(g, 0, -0.3, 0.085, 0.08, '#fff', 0.03);
    // 몸(외투) + 가방
    g.beginPath(); g.moveTo(-0.17, -0.76); g.quadraticCurveTo(-0.29, -0.5, -0.27, -0.24); g.quadraticCurveTo(0, -0.17, 0.27, -0.24); g.quadraticCurveTo(0.29, -0.5, 0.17, -0.76); g.closePath(); fs(g, T.coat, 0.04);
    rr(g, -0.16, -0.7, 0.32, 0.35, 0.09); fs(g, '#fff6d8', 0.035);
    rr(g, -0.12, -0.52, 0.24, 0.13, 0.05); fs(g, T.coat, 0.028);
    g.fillStyle = '#ffd62e'; g.fillRect(-0.12, -0.61, 0.24, 0.04);
    if (T.key === 'cat') { g.beginPath(); g.moveTo(0.2, -0.27); g.bezierCurveTo(0.42, -0.24, 0.3, -0.5, 0.42, -0.52 + Math.sin(t * 3) * 0.03); g.lineWidth = 0.11; g.strokeStyle = INK; g.stroke(); g.lineWidth = 0.055; g.strokeStyle = T.fur; g.stroke(); }
    if (T.key === 'dog') { g.save(); g.translate(0.2, -0.3); g.rotate(-0.7 + Math.sin(t * 9) * 0.25); rr(g, -0.045, -0.22, 0.09, 0.22, 0.045); fs(g, T.fur, 0.03); g.restore(); }
    if (T.key === 'bear') oval(g, 0, -0.27, 0.06, 0.055, T.fur, 0.03);
    head(g, T, a.look, rain);
    g.restore();
  }
  if (upL || S) arm(-1); if (upR || S) arm(1);
  if (a.bird > 0) { g.save(); g.translate(0.02, -1.32 - bob - (1 - a.bird) * (1 - a.bird) * 1.6); bird(g, t, a.bird < 1); g.restore(); }
}

function head(g, T, look, rain) {
  g.save(); g.translate(look * 0.045, -0.93);
  const ear = (s) => {
    if (T.key === 'rabbit') { g.save(); g.translate(s * 0.11 - look * 0.03, -0.12); g.rotate(s * 0.16); oval(g, 0, -0.17, 0.062, 0.2, T.fur, 0.035); g.restore(); }
    if (T.key === 'bear') oval(g, s * 0.21, -0.12, 0.085, 0.085, T.fur, 0.035);
    if (T.key === 'cat') { g.beginPath(); g.moveTo(s * 0.26, -0.03); g.lineTo(s * 0.25, -0.27); g.lineTo(s * 0.08, -0.17); g.closePath(); fs(g, T.fur, 0.035); }
  };
  ear(-1); ear(1);
  // 고개를 돌리면 옆얼굴(주둥이·코·눈)이 나옴
  if (Math.abs(look) > 0.1) {
    const s = Math.sign(look), k = Math.abs(look);
    oval(g, s * (0.16 + 0.12 * k), 0.06, 0.1, 0.075, T.key === 'bear' ? '#e8c39a' : '#fff', 0.03);
    oval(g, s * (0.24 + 0.13 * k), 0.035, 0.032, 0.026, INK, 0);
  }
  oval(g, 0, 0, 0.255, 0.225, T.fur, 0.04);
  if (Math.abs(look) > 0.5) { const s = Math.sign(look); oval(g, s * 0.19, -0.01, 0.022, 0.034, INK, 0); g.fillStyle = 'rgba(255,110,110,0.5)'; g.beginPath(); g.ellipse(s * 0.17, 0.075, 0.035, 0.024, 0, 0, TAU); g.fill(); }
  if (T.key === 'dog') for (const s of [-1, 1]) { g.save(); g.translate(s * 0.22, -0.08); g.rotate(-s * 0.25); oval(g, 0, 0.09, 0.07, 0.14, '#a9743f', 0.035); g.restore(); }
  // 노란 안전 모자
  g.beginPath(); g.ellipse(0, -0.075, 0.235, 0.2, 0, Math.PI, TAU); g.closePath(); fs(g, '#ffd62e', 0.035);
  g.beginPath(); g.ellipse(look * 0.12, -0.07, 0.265, 0.05, 0, 0, TAU); fs(g, '#ffc400', 0.03);
  g.strokeStyle = '#e8a800'; g.lineWidth = 0.02; g.beginPath(); g.moveTo(0, -0.27); g.lineTo(0, -0.12); g.stroke();
  oval(g, 0, -0.275, 0.03, 0.022, '#ffc400', 0.02);
  if (rain) { g.fillStyle = 'rgba(255,255,255,0.8)'; for (const [x, y] of [[-0.12, -0.2], [0.1, -0.22], [0.16, -0.14]]) { g.beginPath(); g.arc(x, y, 0.014, 0, TAU); g.fill(); } }
  g.restore();
}

export function bird(g, t, fly) {
  const f = ART.sheet.props?.[0];
  if (f) { art(g, f, 0.24); return; }
  oval(g, 0, -0.085, 0.1, 0.085, '#4fb7ff', 0.025);
  oval(g, 0.02, -0.06, 0.06, 0.05, '#fff', 0);
  g.beginPath(); g.moveTo(0.09, -0.11); g.lineTo(0.15, -0.09); g.lineTo(0.09, -0.07); g.closePath(); fs(g, '#ffb300', 0.018);
  oval(g, 0.045, -0.115, 0.012, 0.015, INK, 0);
  g.save(); g.translate(-0.03, -0.1); g.rotate(fly ? Math.sin(t * 30) * 0.9 - 0.5 : 0.2); oval(g, -0.03, 0, 0.065, 0.035, '#1e86d6', 0.02); g.restore();
}

// ───────── 너구리 지킴이 (앞모습). pose: stand · stop · hand · left · right · walk · five
export function guard(g, pose, t, opt = {}) {
  const S = ART.sheet.guard, idx = { stand: 0, stop: 1, hand: 2, left: 3, right: 4, walk: 0, five: 5 }[pose] ?? 0;
  const bob = pose === 'walk' ? Math.abs(Math.sin(t * 6)) * 0.05 : Math.sin(t * 2.2) * 0.012;
  if (!opt.bust) { g.fillStyle = 'rgba(20,30,50,0.2)'; g.beginPath(); g.ellipse(0, 0.01, 0.42, 0.09, 0, 0, TAU); g.fill(); }
  if (S?.[idx]) { const f = S[idx], h = 1.6 * f.h / (S[0]?.h || f.h); g.drawImage(f.cv, -h * f.ax / f.h, -h - bob, h * f.w / f.h, h); return; }
  g.lineCap = 'round'; g.lineJoin = 'round';
  const look = pose === 'left' ? -1 : pose === 'right' ? 1 : 0;
  // 꼬리
  g.save(); g.translate(0.24, -0.3); g.rotate(0.5 + Math.sin(t * 3) * 0.12);
  oval(g, 0.1, -0.16, 0.13, 0.24, '#8a7363', 0.04, 0.3);
  g.strokeStyle = '#4d3b31'; g.lineWidth = 0.055; for (const y of [-0.27, -0.12]) { g.beginPath(); g.moveTo(0.01, y + 0.03); g.lineTo(0.2, y); g.stroke(); }
  g.restore();
  for (const s of [-1, 1]) {
    const l = pose === 'walk' ? Math.max(0, Math.sin(t * 6) * s) * 0.09 : 0;
    rr(g, s * 0.13 - 0.085, -0.25 - l, 0.17, 0.2, 0.05); fs(g, '#5d4a3e', 0.04); rr(g, s * 0.13 - 0.11, -0.1 - l, 0.22, 0.11, 0.05); fs(g, '#33445f', 0.04);
  }
  g.save(); g.translate(0, -bob);
  const arm = (s, ang, flag) => {
    g.save(); g.translate(s * 0.28, -0.76); g.rotate(-ang);
    rr(g, -0.085, -0.06, 0.17, 0.4, 0.085); fs(g, '#fff', 0.04);
    if (flag) { g.strokeStyle = INK; g.lineWidth = 0.055; g.beginPath(); g.moveTo(0, 0.4); g.lineTo(0, 1.05); g.stroke(); g.strokeStyle = '#d9b26b'; g.lineWidth = 0.028; g.stroke();
      g.beginPath(); g.moveTo(0, 0.68); g.quadraticCurveTo(s * 0.2, 0.72 + Math.sin(t * 5) * 0.04, s * 0.42, 0.68); g.lineTo(s * 0.42, 1.0); g.quadraticCurveTo(s * 0.2, 1.05 + Math.sin(t * 5) * 0.04, 0, 1.0); g.closePath(); fs(g, '#ffd62e', 0.035); }
    oval(g, 0, 0.38, 0.095, 0.1, pose === 'stop' || pose === 'five' ? '#ffcf9f' : '#6b574a', 0.04);
    g.restore();
  };
  // 거울처럼: 지킴이의 '왼쪽'은 보는 아이 기준 왼쪽
  const A = { stand: [-0.25, 2.4], stop: [-1.45, 1.45], hand: [-0.25, 2.85], left: [-1.5, 0.25], right: [-0.25, 1.5], walk: [-0.3 - Math.sin(t * 6) * 0.9, 0.3 - Math.sin(t * 6) * 0.9], five: [-2.5 - Math.sin(t * 8) * 0.1, 2.5 + Math.sin(t * 8) * 0.1] }[pose];
  if (Math.abs(A[0]) < 1.7) arm(-1, A[0]); if (Math.abs(A[1]) < 1.7) arm(1, A[1]);
  // 몸 + 형광 조끼
  g.beginPath(); g.moveTo(-0.22, -0.84); g.quadraticCurveTo(-0.38, -0.5, -0.33, -0.22); g.quadraticCurveTo(0, -0.14, 0.33, -0.22); g.quadraticCurveTo(0.38, -0.5, 0.22, -0.84); g.closePath(); fs(g, '#b7ef2a', 0.045);
  g.strokeStyle = '#ff8a1f'; g.lineWidth = 0.065; g.beginPath(); g.moveTo(-0.17, -0.82); g.lineTo(-0.2, -0.22); g.moveTo(0.17, -0.82); g.lineTo(0.2, -0.22); g.moveTo(-0.33, -0.42); g.quadraticCurveTo(0, -0.35, 0.33, -0.42); g.stroke();
  // 머리
  g.save(); g.translate(look * 0.05, -1.08);
  for (const s of [-1, 1]) { oval(g, s * 0.27, -0.2, 0.1, 0.1, '#6b574a', 0.04); oval(g, s * 0.27, -0.19, 0.05, 0.05, '#ffcfb5', 0); }
  oval(g, 0, 0, 0.37, 0.3, '#a58c79', 0.045);
  g.save(); g.beginPath(); g.ellipse(0, 0, 0.35, 0.28, 0, 0, TAU); g.clip();
  oval(g, look * 0.1, 0.16, 0.21, 0.16, '#fff3e2', 0);
  for (const s of [-1, 1]) oval(g, s * 0.15 + look * 0.1, 0.01, 0.13, 0.085, '#4d3b31', 0, s * 0.35);
  g.restore();
  const blink = Math.sin(t * 1.3) > 0.985 ? 0.15 : 1, ex = look * 0.12;
  for (const s of [-1, 1]) {
    if (pose === 'five' || pose === 'walk') { g.strokeStyle = '#fff'; g.lineWidth = 0.035; g.beginPath(); g.arc(s * 0.14 + ex, 0.02, 0.05, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); } else {
      oval(g, s * 0.14 + ex, 0, 0.055, 0.062 * blink, '#fff', 0); oval(g, s * 0.14 + ex + look * 0.025, 0.004, 0.034, 0.042 * blink, INK, 0);
    }
  }
  oval(g, ex * 1.1, 0.085, 0.05, 0.036, INK, 0);
  if (opt.talk) { oval(g, ex, 0.185, 0.055, 0.02 + 0.035 * Math.abs(Math.sin(t * 13)), '#c9322a', 0.022); } else { g.strokeStyle = INK; g.lineWidth = 0.026; g.beginPath(); g.arc(ex, 0.12, 0.07, 0.35, Math.PI - 0.35); g.stroke(); }
  // 지킴이 모자
  g.beginPath(); g.ellipse(0, -0.17, 0.28, 0.21, 0, Math.PI, TAU); g.closePath(); fs(g, '#2f8df5', 0.04);
  g.beginPath(); g.ellipse(look * 0.1, -0.16, 0.31, 0.055, 0, 0, TAU); fs(g, '#1c61b8', 0.035);
  oval(g, look * 0.08, -0.27, 0.055, 0.055, '#ffd62e', 0.028);
  g.restore();
  if (Math.abs(A[0]) >= 1.7) arm(-1, A[0]); if (Math.abs(A[1]) >= 1.7) arm(1, A[1], pose === 'stand');
  g.restore();
}

// ───────── 자동차 (오른쪽을 봄, 앞바퀴 쪽이 +x). 길이·높이(m)
export const CARS = {
  red: { len: 3.9, sheet: 'cars', i: 0, c: '#ff5a4d', d: '#c9322a', who: '#f2c08a' },
  taxi: { len: 4.0, sheet: 'cars', i: 1, c: '#ff9a1f', d: '#cf6a00', who: '#cfd6de', cap: '택시' },
  truck: { len: 4.6, sheet: 'cars', i: 2, c: '#2f8df5', d: '#1c61b8', who: '#b97a48', kind: 'truck' },
  bus: { len: 6.2, sheet: 'cars', i: 3, c: '#2fb866', d: '#1a8346', who: '#e9cfa4', kind: 'bus', cap: '마을버스' },
  school: { len: 5.4, sheet: 'cars', i: 4, c: '#ffc81e', d: '#d39400', who: '#fff4ea', kind: 'bus', cap: '어린이 보호' },
  ice: { len: 4.6, sheet: 'cars', i: 5, c: '#7fe0cf', d: '#3da999', who: '#fff', kind: 'ice' },
  ambulance: { len: 5.2, sheet: 'trucks', i: 0, c: '#ffffff', d: '#c3cfdb', who: '#fff4ea', kind: 'amb', cap: '119' },
  firetruck: { len: 6.6, sheet: 'trucks', i: 1, c: '#f2382c', d: '#b01c14', who: '#e9cfa4', kind: 'fire', cap: '119' },
  bike: { len: 1.8, sheet: 'trucks', i: 3, kind: 'bike' },
  scooter: { len: 1.9, sheet: 'trucks', i: 4, c: '#ff5a4d', d: '#c9322a', who: '#b97a48' },
};
function wheel(g, x, r, roll) {
  oval(g, x, -r, r, r, '#2b3445', 0.05); oval(g, x, -r, r * 0.52, r * 0.52, '#e6ecf2', 0.03);
  g.save(); g.translate(x, -r); g.rotate(roll / r); g.strokeStyle = '#8794a6'; g.lineWidth = 0.05; for (let i = 0; i < 2; i++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(-r * 0.42, 0); g.lineTo(r * 0.42, 0); g.stroke(); } g.restore();
}
function driver(g, x, y, s, fur, wave, t) {
  g.save(); g.translate(x, y); g.scale(s, s);
  for (const k of [-1, 1]) oval(g, k * 0.17, -0.17, 0.08, 0.08, fur, 0.035);
  oval(g, 0, 0, 0.24, 0.21, fur, 0.04);
  oval(g, 0.1, 0.06, 0.1, 0.07, '#fff', 0); oval(g, 0.15, 0.03, 0.035, 0.028, INK, 0);
  for (const k of [-0.02, 0.15]) oval(g, k, -0.04, 0.022, 0.032, INK, 0);
  if (wave) { g.save(); g.translate(-0.26, 0.12); g.rotate(-0.4 + Math.sin(t * 9) * 0.35); rr(g, -0.05, -0.3, 0.1, 0.32, 0.05); fs(g, fur, 0.035); g.restore(); }
  g.restore();
}
// c: { type, dir, roll, tilt(앞으로 숙임), wave, blink(전조등) }
export function car(g, c, t, night) {
  const K = CARS[c.type], L = K.len, f = ART.sheet[K.sheet]?.[K.i];
  g.fillStyle = 'rgba(20,30,50,0.22)'; g.beginPath(); g.ellipse(0, 0.02, L * 0.52, 0.16, 0, 0, TAU); g.fill();
  g.save();
  if (c.dir < 0) g.scale(-1, 1);
  if (night && K.kind !== 'bike') { const gr = g.createLinearGradient(L / 2, 0, L / 2 + 4.5, 0); gr.addColorStop(0, 'rgba(255,240,170,0.6)'); gr.addColorStop(1, 'rgba(255,240,170,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(L / 2 - 0.1, -0.62); g.lineTo(L / 2 + 4.5, -1.1); g.lineTo(L / 2 + 4.5, 0.25); g.lineTo(L / 2 - 0.1, -0.42); g.fill(); }
  g.translate(L * 0.4, 0); g.rotate(c.tilt || 0); g.translate(-L * 0.4, 0);
  g.lineJoin = 'round';
  if (f) art(g, f, L);
  else if (K.kind === 'bike') bikeArt(g, c, t);
  else if (c.type === 'scooter') bikeArt(g, c, t);
  else carArt(g, K, c, t, L);
  // 사이렌 불빛
  if (K.kind === 'amb' || K.kind === 'fire') {
    const on = Math.floor(t * 6) % 2, y = K.kind === 'amb' ? -2.28 : -2.35, x = K.kind === 'amb' ? 0.5 : L * 0.3;
    for (const s of [0, 1]) if (on === s) { const gx = x + (s ? 0.3 : -0.3), gr = g.createRadialGradient(gx, y, 0, gx, y, 1.5); gr.addColorStop(0, s ? 'rgba(255,60,50,0.75)' : 'rgba(60,130,255,0.75)'); gr.addColorStop(1, 'rgba(255,60,50,0)'); g.fillStyle = gr; g.beginPath(); g.arc(gx, y, 1.5, 0, TAU); g.fill(); }
  }
  g.restore();
}
function carArt(g, K, c, t, L) {
  const h = L / 2, glass = '#bfe8ff', roll = c.roll || 0;
  const light = (x, y) => { oval(g, x, y, 0.1, 0.13, c.blink ? '#fffbd0' : '#ffe98a', 0.04); if (c.blink) { g.fillStyle = 'rgba(255,245,170,0.5)'; g.beginPath(); g.arc(x, y, 0.4, 0, TAU); g.fill(); } };
  const label = (s, x, y, size, col) => { g.save(); g.translate(x, y); if (c.dir < 0) g.scale(-1, 1); text(g, s, 0, 0, size, col); g.restore(); };
  if (!K.kind) { // 승용차·택시
    g.beginPath(); g.moveTo(-h * 0.62, -0.92); g.quadraticCurveTo(-h * 0.5, -1.62, -h * 0.12, -1.64); g.lineTo(h * 0.14, -1.64); g.quadraticCurveTo(h * 0.42, -1.6, h * 0.56, -0.92); g.closePath(); fs(g, K.c, 0.07);
    g.beginPath(); g.moveTo(-h * 0.5, -0.94); g.quadraticCurveTo(-h * 0.4, -1.46, -h * 0.13, -1.48); g.lineTo(-h * 0.06, -1.48); g.lineTo(-h * 0.06, -0.94); g.closePath(); fs(g, glass, 0.045);
    g.beginPath(); g.moveTo(h * 0.03, -0.94); g.lineTo(h * 0.03, -1.48); g.lineTo(h * 0.13, -1.48); g.quadraticCurveTo(h * 0.35, -1.42, h * 0.45, -0.94); g.closePath(); fs(g, glass, 0.045);
    g.save(); g.clip(); driver(g, h * 0.2, -1.12, 0.95, K.who, c.wave, t); g.restore();
    rr(g, -h, -0.98, L, 0.68, [0.3, 0.36, 0.16, 0.16]); fs(g, K.c, 0.07);
    g.fillStyle = K.d; g.beginPath(); g.roundRect(-h + 0.05, -0.52, L - 0.1, 0.19, 0.08); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.roundRect(-h + 0.3, -0.9, L * 0.5, 0.07, 0.04); g.fill();
    g.strokeStyle = INK; g.lineWidth = 0.045; g.beginPath(); g.moveTo(-0.03, -0.92); g.lineTo(-0.03, -0.42); g.moveTo(0.12, -0.74); g.lineTo(0.3, -0.74); g.stroke();
    if (K.cap) { rr(g, -0.36, -1.9, 0.72, 0.28, 0.08); fs(g, '#fff', 0.05); label(K.cap, 0, -1.755, 0.22, INK); }
    light(h - 0.1, -0.72); oval(g, -h + 0.06, -0.72, 0.07, 0.12, '#ff3b30', 0.04);
    wheel(g, -h * 0.58, 0.36, roll); wheel(g, h * 0.58, 0.36, roll);
  } else if (K.kind === 'bus') {
    const top = -2.35;
    rr(g, -h, top, L, 2.02, [0.32, 0.4, 0.16, 0.16]); fs(g, K.c, 0.07);
    g.fillStyle = K.d; g.fillRect(-h + 0.06, -0.62, L - 0.12, 0.24);
    const n = Math.round(L / 1.25), ww = (L - 1.5) / n;
    for (let i = 0; i < n; i++) { rr(g, -h + 0.25 + i * ww, top + 0.28, ww - 0.15, 0.72, 0.12); fs(g, glass, 0.045); if (i % 2 === 0) { g.save(); g.clip(); driver(g, -h + 0.2 + (i + 0.5) * ww, top + 0.8, 0.9, ['#fff4ea', '#f59a45', '#b97a48'][i % 3], false, t); g.restore(); } }
    rr(g, h - 1.15, top + 0.28, 1.02, 0.86, [0.12, 0.26, 0.1, 0.1]); fs(g, glass, 0.045); g.save(); g.clip(); driver(g, h - 0.62, top + 0.82, 1.1, K.who, c.wave, t); g.restore();
    label(K.cap, -0.3, -0.98, 0.32, c.type === 'school' ? INK : '#fff');
    light(h - 0.1, -0.78); wheel(g, -h * 0.6, 0.4, roll); wheel(g, h * 0.62, 0.4, roll);
  } else if (K.kind === 'truck' || K.kind === 'ice') {
    if (K.kind === 'truck') { rr(g, -h, -1.1, L * 0.66, 0.68, 0.06); fs(g, '#d9e2ec', 0.07); for (const [x, y, col] of [[-1.7, -1.22, '#ff8a2a'], [-1.25, -1.26, '#ff5a4d'], [-0.8, -1.22, '#ff8a2a'], [-0.35, -1.25, '#7bc84a'], [-1.45, -1.55, '#7bc84a'], [-0.98, -1.57, '#ff8a2a'], [-0.55, -1.54, '#ff5a4d']]) oval(g, x, y, 0.26, 0.25, col, 0.05); rr(g, -h, -1.1, L * 0.66, 0.68, 0.06); fs(g, '#d9e2ec', 0.07); }
    else { rr(g, -h, -2.2, L * 0.68, 1.85, 0.14); fs(g, '#fff6e6', 0.07); g.fillStyle = K.c; g.fillRect(-h + 0.05, -0.85, L * 0.68 - 0.1, 0.45);
      rr(g, -h + 0.35, -1.75, L * 0.68 - 0.7, 0.75, 0.08); fs(g, glass, 0.05); for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? '#fff' : '#ff6b5e'; g.beginPath(); g.moveTo(-h + 0.2 + i * 0.54, -2.02); g.lineTo(-h + 0.74 + i * 0.54, -2.02); g.arc(-h + 0.47 + i * 0.54, -1.72, 0.27, 0, Math.PI); g.fill(); }
      g.beginPath(); g.moveTo(-0.95, -2.25); g.lineTo(-0.7, -1.98); g.lineTo(-0.45, -2.25); g.closePath(); fs(g, '#e0a258', 0.05); oval(g, -0.7, -2.42, 0.28, 0.24, '#ffb3c1', 0.05); oval(g, -0.7, -2.68, 0.08, 0.08, '#ff3b30', 0.04); }
    rr(g, h - L * 0.35, -1.85, L * 0.35, 1.5, [0.2, 0.45, 0.16, 0.08]); fs(g, K.c, 0.07); g.fillStyle = K.d; g.fillRect(h - L * 0.35 + 0.05, -0.62, L * 0.35 - 0.1, 0.2);
    rr(g, h - L * 0.35 + 0.22, -1.68, L * 0.35 - 0.42, 0.72, [0.1, 0.3, 0.08, 0.08]); fs(g, glass, 0.045); g.save(); g.clip(); driver(g, h - 0.75, -1.24, 1.05, K.who, c.wave, t); g.restore();
    light(h - 0.1, -0.78); wheel(g, -h * 0.55, 0.38, roll); wheel(g, h * 0.62, 0.38, roll);
  } else if (K.kind === 'amb') {
    g.beginPath(); g.moveTo(-h, -0.4); g.lineTo(-h, -2.05); g.quadraticCurveTo(-h, -2.2, -h + 0.15, -2.2); g.lineTo(h * 0.38, -2.2); g.quadraticCurveTo(h * 0.62, -2.15, h * 0.76, -1.2); g.quadraticCurveTo(h, -1.1, h, -0.8); g.lineTo(h, -0.4); g.closePath(); fs(g, '#fff', 0.07);
    g.fillStyle = '#ff7a1f'; g.fillRect(-h + 0.05, -0.98, L - 0.2, 0.22); g.fillStyle = '#ffd62e'; g.fillRect(-h + 0.05, -0.74, L - 0.12, 0.09);
    rr(g, -h + 0.3, -1.9, 1.15, 0.6, 0.1); fs(g, glass, 0.045); label('119', -0.25, -1.55, 0.6, '#f2382c');
    g.beginPath(); g.moveTo(h * 0.24, -1.22); g.lineTo(h * 0.24, -1.98); g.lineTo(h * 0.38, -1.98); g.quadraticCurveTo(h * 0.55, -1.9, h * 0.65, -1.22); g.closePath(); fs(g, glass, 0.05); g.save(); g.clip(); driver(g, h * 0.4, -1.45, 1.05, K.who, c.wave, t); g.restore();
    rr(g, 0.05, -2.42, 0.9, 0.24, 0.1); fs(g, '#dfe7ef', 0.05); g.fillStyle = '#3c82ff'; g.fillRect(0.11, -2.37, 0.36, 0.14); g.fillStyle = '#ff3b30'; g.fillRect(0.53, -2.37, 0.36, 0.14);
    light(h - 0.12, -0.72); wheel(g, -h * 0.58, 0.4, roll); wheel(g, h * 0.62, 0.4, roll);
  } else { // 소방차
    rr(g, -h, -1.9, L * 0.7, 1.52, 0.1); fs(g, K.c, 0.07);
    for (let i = 0; i < 3; i++) { rr(g, -h + 0.25 + i * 1.42, -1.6, 1.25, 0.72, 0.08); fs(g, '#dfe7ef', 0.05); g.strokeStyle = '#9fb0c2'; g.lineWidth = 0.035; for (let k = 1; k < 5; k++) { g.beginPath(); g.moveTo(-h + 0.32 + i * 1.42, -1.6 + k * 0.145); g.lineTo(-h + 1.42 + i * 1.42, -1.6 + k * 0.145); g.stroke(); } }
    g.save(); g.translate(-h + 0.1, -2.0); g.rotate(-0.035); rr(g, 0, -0.26, L * 0.78, 0.26, 0.04); fs(g, '#e6ecf2', 0.05); g.strokeStyle = INK; g.lineWidth = 0.045; for (let k = 1; k < 11; k++) { g.beginPath(); g.moveTo(k * L * 0.071, -0.24); g.lineTo(k * L * 0.071, -0.02); g.stroke(); } g.restore();
    rr(g, h - L * 0.3, -2.12, L * 0.3, 1.74, [0.12, 0.35, 0.14, 0.05]); fs(g, K.c, 0.07); rr(g, h - L * 0.3 + 0.25, -1.92, L * 0.3 - 0.42, 0.78, [0.08, 0.26, 0.08, 0.08]); fs(g, glass, 0.05); g.save(); g.clip(); driver(g, h - 0.85, -1.42, 1.15, K.who, c.wave, t); g.restore();
    g.fillStyle = '#fff'; g.fillRect(-h + 0.06, -0.74, L - 0.12, 0.13); label('119', h - 1.0, -0.96, 0.32, '#fff');
    rr(g, h - 1.65, -2.36, 0.9, 0.24, 0.1); fs(g, '#dfe7ef', 0.05); g.fillStyle = '#3c82ff'; g.fillRect(h - 1.59, -2.31, 0.36, 0.14); g.fillStyle = '#ff3b30'; g.fillRect(h - 1.17, -2.31, 0.36, 0.14);
    light(h - 0.12, -0.78); wheel(g, -h * 0.66, 0.42, roll); wheel(g, -h * 0.3, 0.42, roll); wheel(g, h * 0.64, 0.42, roll);
  }
}
function bikeArt(g, c, t) {
  const r = 0.33, roll = c.roll || 0;
  for (const x of [-0.55, 0.55]) { g.beginPath(); g.arc(x, -r, r, 0, TAU); g.lineWidth = 0.09; g.strokeStyle = INK; g.stroke(); g.save(); g.translate(x, -r); g.rotate(roll / r); g.lineWidth = 0.02; g.strokeStyle = '#8794a6'; for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 4); g.beginPath(); g.moveTo(-r, 0); g.lineTo(r, 0); g.stroke(); } g.restore(); }
  g.strokeStyle = '#ff5a4d'; g.lineWidth = 0.08; g.lineCap = 'round'; g.beginPath(); g.moveTo(-0.55, -r); g.lineTo(-0.15, -0.78); g.lineTo(0.42, -0.78); g.lineTo(0, -r); g.lineTo(-0.15, -0.78); g.moveTo(0, -r); g.lineTo(-0.55, -r); g.moveTo(0.55, -r); g.lineTo(0.38, -0.98); g.stroke();
  // 다람쥐
  g.save(); g.translate(-0.42, -0.98); g.rotate(-0.4 + Math.sin(t * 8) * 0.06); oval(g, -0.06, -0.2, 0.17, 0.32, '#c26a2c', 0.045, -0.3); g.restore();
  const p = roll * 2.2; g.strokeStyle = INK; g.lineWidth = 0.14; g.beginPath(); g.moveTo(-0.12, -0.82); g.lineTo(0.14, -0.6); g.lineTo(Math.cos(p) * 0.12, -r + Math.sin(p) * 0.12); g.stroke(); g.strokeStyle = '#46618f'; g.lineWidth = 0.09; g.stroke();
  oval(g, -0.06, -1.02, 0.2, 0.25, '#7bc84a', 0.045, 0.3);
  g.strokeStyle = INK; g.lineWidth = 0.13; g.beginPath(); g.moveTo(0.02, -1.1); g.lineTo(0.36, -0.98); g.stroke(); g.strokeStyle = '#e39a56'; g.lineWidth = 0.08; g.stroke();
  oval(g, 0.1, -1.42, 0.22, 0.2, '#e39a56', 0.045); oval(g, 0.22, -1.36, 0.1, 0.075, '#fff3e2', 0); oval(g, 0.3, -1.39, 0.03, 0.025, INK, 0); oval(g, 0.17, -1.45, 0.024, 0.034, INK, 0);
  g.beginPath(); g.ellipse(0.08, -1.48, 0.23, 0.19, -0.1, Math.PI, TAU); g.closePath(); fs(g, '#2f8df5', 0.045);
}

// ───────── 보행자 신호등. on: 'red' | 'green' | 'blink'
export function light(g, on, t, num) {
  g.fillStyle = 'rgba(20,30,50,0.2)'; g.beginPath(); g.ellipse(0, 0.01, 0.4, 0.08, 0, 0, TAU); g.fill();
  rr(g, -0.09, -2.0, 0.18, 2.0, 0.04); fs(g, '#8a97a8', 0.05);
  lamp(g, 0, -3.15, 1, on, t, num);
}
// 신호등 머리 (가운데 기준, 높이 약 2.5k)
export function lamp(g, x, y, k, on, t, num) {
  g.save(); g.translate(x, y); g.scale(k, k);
  rr(g, -0.68, -1.27, 1.36, 2.54, 0.26); fs(g, '#26344d', 0.07);
  const off = on === 'blink' && Math.floor(t * 3.2) % 2;
  const face = (cy, lit, c, dim) => {
    if (lit) { const gr = g.createRadialGradient(0, cy, 0.3, 0, cy, 1.5); gr.addColorStop(0, c + 'aa'); gr.addColorStop(1, c + '00'); g.fillStyle = gr; g.beginPath(); g.arc(0, cy, 1.5, 0, TAU); g.fill(); }
    g.beginPath(); g.arc(0, cy, 0.52, 0, TAU); fs(g, lit ? c : dim, 0.05);
  };
  const R = on === 'red', G = !R && !off;
  face(-0.62, R, '#ff3b30', '#5b2b32'); face(0.62, G, '#1fc765', '#1f4a3f');
  man(g, 0, -0.62, R ? '#fff' : '#8b4b50', false, t); man(g, 0, 0.62, G ? '#fff' : '#3f7564', true, t);
  g.restore();
  if (num != null && !R) { g.save(); rr(g, x + 0.78 * k, y + 0.2 * k, 0.95 * k, 0.86 * k, 0.16 * k); fs(g, '#26344d', 0.06 * k); text(g, String(num), x + 1.25 * k, y + 0.66 * k, 0.62 * k, off ? '#3f7564' : '#5dff9b'); g.restore(); }
}
function man(g, x, y, c, walk, t) {
  g.save(); g.translate(x, y); g.fillStyle = c; g.strokeStyle = c; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.arc(0, -0.28, 0.095, 0, TAU); g.fill(); g.lineWidth = 0.12;
  if (walk) { const s = Math.sin(t * 6) * 0.06; g.beginPath(); g.moveTo(0, -0.1); g.lineTo(0, 0.08); g.lineTo(0.13 + s, 0.33); g.moveTo(0, 0.08); g.lineTo(-0.13 - s, 0.33); g.stroke(); g.lineWidth = 0.08; g.beginPath(); g.moveTo(0, -0.1); g.lineTo(-0.19, 0.06); g.moveTo(0, -0.1); g.lineTo(0.19, 0.04); g.stroke(); }
  else { g.beginPath(); g.moveTo(0, -0.1); g.lineTo(0, 0.08); g.stroke(); g.lineWidth = 0.09; g.beginPath(); g.moveTo(-0.045, 0.08); g.lineTo(-0.045, 0.34); g.moveTo(0.045, 0.08); g.lineTo(0.045, 0.34); g.moveTo(-0.13, -0.08); g.lineTo(-0.14, 0.1); g.moveTo(0.13, -0.08); g.lineTo(0.14, 0.1); g.stroke(); }
  g.restore();
}

// ───────── 배경 (1536×1024, 맨 아래 = 건너편 보도 끝). 장소마다 한 번만 그려 둠
export const PLACES = [
  { key: 'alley', name: '우리 동네 골목', lanes: 2, sky: ['#4fb4f5', '#c9ecff'], cars: ['red', 'taxi', 'ice'], near: '#f1d9a8' },
  { key: 'market', name: '시장 앞', lanes: 2, sky: ['#36a7f2', '#ffeec4'], cars: ['truck', 'red', 'bus'], blink: true, near: '#e9cf9f' },
  { key: 'hospital', name: '병원 앞 큰길', lanes: 4, sky: ['#3aa0ec', '#d8f1ff'], cars: ['taxi', 'bus', 'red', 'truck'], siren: 'ambulance', near: '#dfe3e6' },
  { key: 'school', name: '비 오는 학교 앞', lanes: 2, sky: ['#7c9ab5', '#c4d6e2'], cars: ['school', 'taxi', 'red'], rain: true, bike: true, near: '#c3ccd2' },
  { key: 'fire', name: '밤, 소방서 앞', lanes: 4, sky: ['#14285a', '#3f5f9e'], cars: ['bus', 'taxi', 'truck', 'ice'], night: true, siren: 'firetruck', near: '#6f7ea0' },
  { key: 'playground', name: '놀이터', lanes: 2, sky: ['#36a7f2', '#d2f2ff'], cars: ['red'], park: true, near: '#f1d9a8' },
];
const cache = {};
// plain: 양옆에 뒤집어 붙이는 것 — 글자가 거꾸로 보이지 않게 간판을 비워 둠
export function backdrop(key, plain = false) {
  if (ART.bg[key]) return ART.bg[key];
  const id = key + (plain ? '-' : '');
  if (cache[id]) return cache[id];
  const text = (...a) => { if (!plain) write(...a); };
  const cv = document.createElement('canvas'); cv.width = 1536; cv.height = 1024;
  const g = cv.getContext('2d'), P = PLACES.find((p) => p.key === key);
  g.lineJoin = 'round'; g.lineCap = 'round';
  const sky = g.createLinearGradient(0, 0, 0, 1024); sky.addColorStop(0, P.sky[0]); sky.addColorStop(0.85, P.sky[1]); g.fillStyle = sky; g.fillRect(0, 0, 1536, 1024);
  const R = (x, y, w, h, c, r = 6, lw = 5) => { rr(g, x, y, w, h, r); fs(g, c, lw); };
  const win = P.night ? '#ffe28a' : '#c8ecff';
  const base = 985;
  if (P.night) { g.fillStyle = '#fff6cf'; for (let i = 0; i < 70; i++) { g.beginPath(); g.arc((i * 397) % 1536, (i * 211) % 560, 1.5 + (i % 3), 0, TAU); g.fill(); } g.beginPath(); g.arc(300, 210, 62, 0, TAU); g.fill(); g.fillStyle = P.sky[0]; g.beginPath(); g.arc(330, 192, 54, 0, TAU); g.fill(); }
  else if (!P.rain) { g.fillStyle = '#fff3b0'; g.beginPath(); g.arc(330, 230, 78, 0, TAU); g.fill(); g.fillStyle = '#ffd84a'; g.beginPath(); g.arc(330, 230, 62, 0, TAU); g.fill(); }
  // 먼 산·건물 그림자
  g.fillStyle = P.night ? '#24407a' : P.rain ? '#8fa9ba' : '#93d38a';
  g.beginPath(); g.moveTo(0, base); for (let x = 0; x <= 1536; x += 48) g.lineTo(x, 660 - Math.sin(x / 210) * 55 - Math.sin(x / 97 + 1) * 22); g.lineTo(1536, base); g.fill();
  const tree = (x, s, c = P.night ? '#2c6b52' : P.rain ? '#4b8a64' : '#4db05a') => { R(x - 11 * s, base - 130 * s, 22 * s, 135 * s, '#8a5a35'); for (const [dx, dy, r] of [[-42, -150, 52], [42, -150, 52], [0, -200, 64]]) { g.beginPath(); g.arc(x + dx * s, base + dy * s, r * s, 0, TAU); fs(g, c, 5); } g.fillStyle = c; g.beginPath(); g.arc(x, base - 165 * s, 56 * s, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,0.22)'; g.beginPath(); g.arc(x - 18 * s, base - 222 * s, 20 * s, 0, TAU); g.fill(); };
  const house = (x, w, h, wall, roof, o = {}) => {
    R(x, base - h, w, h, wall);
    if (o.flat) R(x - 10, base - h - 18, w + 20, 26, roof); else { g.beginPath(); g.moveTo(x - 24, base - h + 6); g.lineTo(x + w / 2, base - h - w * 0.36); g.lineTo(x + w + 24, base - h + 6); g.closePath(); fs(g, roof, 6); }
    const n = Math.max(1, Math.round(w / 95)), rows = Math.max(1, Math.floor((h - 130) / 95));
    for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) { const wx = x + (i + 0.5) * (w / n) - 26, wy = base - h + 32 + r * 95; R(wx, wy, 52, 54, (i + r) % 4 === 3 && P.night ? '#56699a' : win); g.beginPath(); g.moveTo(wx + 26, wy); g.lineTo(wx + 26, wy + 54); g.lineWidth = 4; g.stroke(); }
    if (o.shop) { const n2 = Math.round(w / 42); R(x + 16, base - 105, w - 32, 105, o.in || '#fff1cf'); for (let i = 0; i < n2; i++) { const sw = (w + 16) / n2, sx = x - 8 + i * sw; g.beginPath(); g.moveTo(sx, base - 150); g.lineTo(sx + sw, base - 150); g.lineTo(sx + sw, base - 112); g.arc(sx + sw / 2, base - 112, sw / 2, 0, Math.PI); g.closePath(); fs(g, i % 2 ? '#fff' : o.shop, 4); } if (o.goods) for (let i = 0; i < Math.floor((w - 50) / 30); i++) { g.beginPath(); g.arc(x + 40 + i * 30, base - 28 - (i % 2) * 9, 14, 0, TAU); fs(g, o.goods[i % o.goods.length], 4); } }
    else R(x + w / 2 - 28, base - 88, 56, 88, o.door || '#c9774a');
    if (o.sign) { const tw = o.sign.length * 38 + 30; R(x + w / 2 - tw / 2, base - h * (o.sy || 0.42) - 30, tw, 56, o.sc || '#fff', 12); text(g, o.sign, x + w / 2, base - h * (o.sy || 0.42) - 1, 36, o.st || INK); }
  };
  if (key === 'alley') { house(20, 250, 230, '#ffe6bd', '#ff7a5c'); tree(330, 0.9); house(400, 220, 300, '#ffd2c2', '#c9553d'); house(640, 270, 200, '#fff', '#3a9ef5', { shop: '#ff5a4d', sign: '빵집', sy: 0.93 }); house(930, 210, 320, '#d8efc9', '#4a9a5a'); tree(1195, 1); house(1265, 250, 240, '#fff0b8', '#e88a2f'); }
  if (key === 'market') { house(-20, 300, 250, '#ffe1b0', '#d9663d', { flat: 1, shop: '#ff5a4d', goods: ['#ff5a4d', '#ffb300'], sign: '과일', sy: 0.84 }); house(300, 290, 280, '#fff', '#2fb866', { flat: 1, shop: '#2fb866', goods: ['#7bc84a', '#ff8a2a', '#e9e2c0'], sign: '채소', sy: 0.8 }); house(610, 310, 310, '#ffd9a0', '#b5522f', { flat: 1, shop: '#ffb300', goods: ['#e0a258', '#fff1cf'], sign: '떡볶이', sy: 0.76 }); house(940, 280, 260, '#cfe9ff', '#2f8df5', { flat: 1, shop: '#2f8df5', goods: ['#8fb7d9', '#ff8a7a'], sign: '생선', sy: 0.84 }); house(1240, 300, 290, '#ffe9c9', '#ff8a2a', { flat: 1, shop: '#ff8a2a', goods: ['#ffd62e', '#ff5a4d', '#7bc84a'], sign: '꽃집', sy: 0.78 }); }
  if (key === 'hospital') { tree(70, 1.1); house(150, 260, 420, '#e8eef4', '#8a97a8', { flat: 1 }); house(440, 560, 520, '#e9f4fc', '#3a9ef5', { flat: 1, sign: '튼튼 병원', sy: 1.13, sc: '#3a9ef5', st: '#fff', door: '#9fd6ff' }); house(1030, 240, 360, '#ffe6bd', '#e88a2f', { flat: 1, shop: '#2fb866', sign: '약국', sy: 0.52 }); tree(1330, 1.2); tree(1470, 0.9); }
  if (key === 'school') { tree(80, 1.1); house(180, 980, 330, '#ffdca8', '#c9553d', { flat: 1, door: '#7c4a2c' }); R(590, base - 470, 160, 140, '#ffdca8'); g.beginPath(); g.arc(670, base - 400, 46, 0, TAU); fs(g, '#fff', 6); g.beginPath(); g.moveTo(670, base - 400); g.lineTo(670, base - 432); g.moveTo(670, base - 400); g.lineTo(692, base - 392); g.stroke(); R(520, base - 175, 300, 58, '#2fb866', 12); text(g, '새싹 초등학교', 670, base - 145, 38, '#fff'); tree(1240, 1.2); tree(1420, 1); }
  if (key === 'fire') { house(30, 250, 380, '#5b6fa6', '#33447a', { flat: 1 }); house(300, 200, 280, '#6d7fb5', '#3b4d85', { flat: 1 }); R(530, base - 400, 560, 400, '#e2503f'); R(515, base - 420, 590, 30, '#a82c20'); for (let i = 0; i < 3; i++) { R(560 + i * 175, base - 210, 150, 210, '#ffe9b0'); for (let k = 1; k < 5; k++) { g.beginPath(); g.moveTo(560 + i * 175, base - 210 + k * 42); g.lineTo(710 + i * 175, base - 210 + k * 42); g.lineWidth = 3; g.stroke(); } } for (let i = 0; i < 5; i++) R(575 + i * 102, base - 300, 62, 52, win); R(680, base - 385, 260, 62, '#fff', 12); text(g, '소방서', 810, base - 353, 44, '#d1281b'); house(1120, 180, 330, '#6d7fb5', '#33447a', { flat: 1 }); house(1320, 230, 250, '#5b6fa6', '#3b4d85', { flat: 1, shop: '#ffb300', in: '#ffe9b0' }); }
  if (key === 'playground') {
    tree(60, 1.2); tree(190, 0.9); tree(1380, 1.1); tree(1490, 1.3);
    R(420, base - 330, 26, 330, '#ffb300'); R(560, base - 330, 26, 330, '#ffb300'); R(400, base - 250, 206, 24, '#ff5a4d'); g.beginPath(); g.moveTo(385, base - 330); g.lineTo(503, base - 420); g.lineTo(620, base - 330); g.closePath(); fs(g, '#ff5a4d', 6);
    g.beginPath(); g.moveTo(606, base - 245); g.quadraticCurveTo(720, base - 215, 800, base - 30); g.lineTo(880, base - 24); g.lineWidth = 54; g.strokeStyle = INK; g.stroke(); g.lineWidth = 42; g.strokeStyle = '#2f8df5'; g.stroke(); g.strokeStyle = INK;
    for (let i = 0; i < 5; i++) R(430, base - 50 - i * 45, 146, 14, '#fff', 4, 4);
    g.lineWidth = 20; g.strokeStyle = INK; g.beginPath(); g.moveTo(960, base); g.lineTo(1010, base - 330); g.lineTo(1290, base - 330); g.lineTo(1340, base); g.stroke(); g.lineWidth = 11; g.strokeStyle = '#2fb866'; g.stroke();
    for (const x of [1085, 1215]) { g.lineWidth = 5; g.strokeStyle = INK; g.beginPath(); g.moveTo(x - 32, base - 328); g.lineTo(x - 32, base - 95); g.moveTo(x + 32, base - 328); g.lineTo(x + 32, base - 95); g.stroke(); R(x - 46, base - 102, 92, 20, '#ffd62e'); }
  }
  g.fillStyle = P.night ? '#4b7a5e' : P.rain ? '#6fa37a' : '#7ed06d'; g.fillRect(0, base - 6, 1536, 60);
  cache[id] = cv; return cv;
}

// 도장 3개: 멈추기 · 손 번쩍 · 살피기
export const STAMPS = [{ c: '#ff4a3d', name: '멈추기' }, { c: '#1fb65c', name: '손 번쩍' }, { c: '#2f8df5', name: '살피기' }];
export function stamp(g, i, x, y, r, on = true) {
  g.save(); g.translate(x, y); g.scale(r, r); g.lineJoin = 'round'; g.lineCap = 'round';
  const f = ART.sheet.props?.[i + 1];
  if (f && on) { g.drawImage(f.cv, -1, -1, 2, 2); g.restore(); return; }
  g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.fillStyle = on ? STAMPS[i].c : '#dfe5ec'; g.fill();
  g.beginPath(); g.arc(0, 0, 0.84, 0, TAU); g.lineWidth = 0.07; g.strokeStyle = '#fff'; g.stroke();
  g.fillStyle = '#fff'; g.strokeStyle = '#fff';
  if (i === 0) { g.lineWidth = 0.17; for (const [x0, h] of [[-0.3, 0.34], [-0.1, 0.48], [0.1, 0.46], [0.3, 0.32]]) { g.beginPath(); g.moveTo(x0, 0.05); g.lineTo(x0, -h); g.stroke(); } g.beginPath(); g.roundRect(-0.385, -0.05, 0.77, 0.52, 0.2); g.fill(); g.beginPath(); g.moveTo(-0.36, 0.2); g.lineTo(-0.56, -0.05); g.stroke(); }
  if (i === 1) { g.beginPath(); g.arc(-0.1, -0.12, 0.19, 0, TAU); g.fill(); g.beginPath(); g.roundRect(-0.32, 0.12, 0.44, 0.42, 0.14); g.fill(); g.lineWidth = 0.17; g.beginPath(); g.moveTo(0.05, 0.22); g.lineTo(0.32, -0.08); g.lineTo(0.32, -0.5); g.stroke(); }
  if (i === 2) { for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 0.27, -0.08, 0.2, 0.26, 0, 0, TAU); g.fill(); g.fillStyle = on ? STAMPS[2].c : '#dfe5ec'; g.beginPath(); g.arc(s * 0.27 + 0.05, -0.05, 0.1, 0, TAU); g.fill(); g.fillStyle = '#fff'; } g.lineWidth = 0.1; g.beginPath(); g.moveTo(-0.45, 0.42); g.lineTo(0.45, 0.42); g.moveTo(-0.32, 0.3); g.lineTo(-0.45, 0.42); g.lineTo(-0.32, 0.54); g.moveTo(0.32, 0.3); g.lineTo(0.45, 0.42); g.lineTo(0.32, 0.54); g.stroke(); }
  g.restore();
}

// 폰 '왼발·오른발' 버튼의 신발 (위에서 본 모양). side: -1 왼발, 1 오른발
export function shoe(g, side) {
  g.save(); g.translate(80, 80); g.scale(side * 70, 70); g.rotate(0.12); g.lineJoin = 'round';
  g.beginPath(); g.moveTo(-0.3, 0.72); g.bezierCurveTo(-0.42, 0.2, -0.62, -0.2, -0.5, -0.62); g.bezierCurveTo(-0.38, -1.06, 0.3, -1.06, 0.42, -0.6); g.bezierCurveTo(0.5, -0.2, 0.32, 0.2, 0.32, 0.72); g.bezierCurveTo(0.26, 1.0, -0.24, 1.0, -0.3, 0.72); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 0.09; g.strokeStyle = INK; g.stroke();
  g.beginPath(); g.ellipse(0, 0.42, 0.2, 0.36, 0, 0, TAU); fs(g, '#46618f', 0.07);
  g.lineCap = 'round'; g.lineWidth = 0.1; g.strokeStyle = '#ff5a4d'; for (const y of [-0.12, -0.34, -0.56]) { g.beginPath(); g.moveTo(-0.22, y); g.lineTo(0.18, y + 0.05); g.stroke(); }
  g.restore();
}
