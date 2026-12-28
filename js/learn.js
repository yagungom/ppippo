// 따라 하기 (처음 한 번): 첫 건널목을 건너는 동안 지킴이 말에 맞춰 어린이(카메라)·손가락(폰)이 같이 해 보여 줌.  틀은 js/coach.js
//  놀이가 차례와 말을 다 이끌어서, 여기서는 '지금 이렇게' 그림만 보탬
import { Coach, at } from './coach.js';

export const KEY = 'ppippo.learned';
const ORDER = ['arrive', 'red', 'raise', 'brake', 'look', 'walk', 'five', 'stamp'];

export function startLearn(G, opts) {
  const touch = opts.input === 'touch', shirt = '#ff5a4d', down = { L: [-58, 74], R: [58, 74] };
  const past = (phase) => G.ri > 0 || ORDER.indexOf(G.phase) > ORDER.indexOf(phase), now = (phase) => () => G.phase === phase;
  const button = (k) => () => { // 눌러야 할 버튼 (글자를 가리지 않게 조금 오른쪽)
    const b = opts.host.querySelector(`.pad-btn[data-k="${k}"]`)?.getBoundingClientRect(), h = opts.host.getBoundingClientRect();
    return b?.width ? { x: (b.left + b.width * 0.74 - h.left) / h.width, y: (b.top + b.height * 0.5 - h.top) / h.height } : null;
  };
  const up = (q, a = 0.3) => at(q, a, 0, a + 0.4, 1, 1.9, 1, 2.3, 0);
  const steps = [
    { id: 'stop', now: () => G.phase === 'red' && !G.pressed, done: () => past('red'), kid: () => ({ shirt, ...down, face: 'smile' }), finger: button('stop') },
    { id: 'raise', now: now('raise'), done: () => past('raise'), loop: 2.4, kid: (q) => ({ shirt, L: down.L, R: [58, 74 - 170 * up(q)], face: up(q) > 0.7 ? 'open' : 'smile' }), finger: button('go') },
    { id: 'left', side: 'R', now: () => G.phase === 'look' && !G.dir && !G.sub, done: () => past('look') || (G.phase === 'look' && G.dir === 1), loop: 2.4, kid: (q) => ({ shirt, L: down.L, R: [58, -96], look: -up(q), tilt: -0.08 * up(q) }), finger: button('left') },
    { id: 'right', now: () => G.phase === 'look' && G.dir === 1 && !G.sub, done: () => past('look'), loop: 2.4, kid: (q) => ({ shirt, L: down.L, R: [58, -96], look: up(q), tilt: 0.08 * up(q) }), finger: button('right') },
    { id: 'walk', now: now('walk'), done: () => past('walk'), loop: Math.PI / 3, kid: (q) => { const s = Math.sin(q * 6); return { shirt, step: q * 6, L: [-60 + s * 6, 60 - s * 26], R: [60 + s * 6, 60 + s * 26], face: 'open' }; },
      finger: () => button(G.foot === 0 ? 'footR' : 'footL')() },
    { id: 'five', now: now('five'), done: () => past('five'), loop: 2, kid: (q) => { const k = at(q, 0.2, 0, 0.6, 1, 1.5, 1, 1.9, 0); return { shirt, L: [-58 + 6 * k, 74 - 165 * k], R: [58 - 6 * k, 74 - 165 * k], face: 'open' }; }, finger: button('five') },
  ];
  return new Coach({ ...opts, key: KEY, beside: true, here: () => touch || !G.nobody, steps: steps.map((s) => ({ ...s, kid: touch ? null : s.kid, finger: touch ? s.finger : null })) });
}
