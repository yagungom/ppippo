// 삐뽀! 신호등 건너기 — 놀이 순서와 장면 그리기
//  한 건널목 = 도착 → (깜빡이는 초록불 보내기) → 빨간불 멈추기 → 초록불 손 번쩍(차가 끼익!) → 왼쪽·오른쪽 살피기
//             → (구급차 비켜 주기) → 팔 흔들며 건너기 → 하이파이브 → 안전 도장
//  실패는 없음. 잊으면 너구리 지킴이가 알려 주고 다시 기회를 줌
import { sfx } from './audio.js';
import { voice } from './voice.js';
import { LINES } from './lines.js';
import { Judge } from './judge.js';
import { ART } from './sprites.js';
import { TEAM, PLACES, STAMPS, INK, kid, guard, car, light, lamp, backdrop, stamp, bird, text, rr, CARS } from './draw.js';
import { Juice } from './juice.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const rand = (a, b) => a + Math.random() * (b - a);
const mix = (a, b, k) => a + (b - a) * k;
const ease = (k) => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
const near = (v, to, dt, k) => v + (to - v) * (1 - Math.exp(-dt * k));
const START = -0.85;           // 기다리는 자리 (길 가장자리 = 0)
const LANE = 3.1;              // 차로 하나의 폭(m)
const TEAMCOL = TEAM.map((t) => t.coat);

export class Game {
  constructor(canvas, { camera, onEvent }) {
    this.cv = canvas; this.g = canvas.getContext('2d');
    this.camera = camera; this.onEvent = onEvent || (() => {});
    this.judge = new Judge();
    this.showVideo = true;
    this.phase = 'title'; this.input = 'touch'; this.kidMode = false;
    this.t = 0; this.pt = 0;
    this.av = []; this.cars = []; this.parts = []; this.pops = []; this.confetti = [];
    this.place = PLACES[0]; this.camZ = 0; this.pan = 0; this.panTo = 0;
    this.sig = 'red'; this.num = null; this.pose = 'stand'; this.say = null; this.iris = 1;
    this.juice = new Juice({ ink: INK }); // 번쩍·짝! 하는 순간 손맛 (js/juice.js)
    this.resize();
    addEventListener('resize', () => this.resize());
    canvas.addEventListener('pointerdown', () => { if (this.phase === 'five' && this.input === 'touch') this.av.forEach((a) => { a.clap = true; }); });
    let last = performance.now();
    const loop = (now) => { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (!this.paused) { this.juice.update(dt); for (let i = 0; i < (this.fast || 1); i++) this.step(dt); } this.draw(); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }

  resize() {
    const r = this.cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
    this.W = r.width || innerWidth; this.H = r.height || innerHeight; this.dpr = dpr;
    this.cv.width = Math.round(this.W * dpr); this.cv.height = Math.round(this.H * dpr);
    const tall = this.W < this.H;
    this.tall = tall; this.D = 4.5;
    this.F = tall ? Math.min(this.H * 0.68, this.W * 1.35) : Math.min(this.H * 1.08, this.W * 0.72);
    this.hor = this.H * (tall ? 0.37 : 0.38);
    const foot = this.H * (tall ? 0.72 : 0.9);
    this.camH = (foot - this.hor) * this.D / this.F;
    this.half = clamp(this.W / this.F * (tall ? 1.75 : 1.35), 1.35, 2.5);   // 횡단보도 반쪽 폭
    this.u = Math.min(this.W * (tall ? 1.7 : 1), this.H * 1.6);              // 글자 크기 기준
  }

  // ───────── 시작 준비 ─────────
  title() {
    this.input = 'touch'; this.setPlace(0); this.go('title');
    this.av = [this._avatar(0), this._avatar(1)]; this.sig = 'red'; this.iris = 1; this.say = null; this.pose = 'hand'; this.confetti = [];
  }
  lobby(kidMode) {
    this.input = 'camera'; this.kidMode = kidMode; this.judge.reset(); this.av = [];
    this.setPlace(0); this.sig = 'red'; this.iris = 1; this.say = null; this.go('lobby'); this.raiseT = 0;
  }
  start({ input, kidMode, count }) {
    this.input = input; this.kidMode = kidMode;
    if (input === 'touch') this.av = Array.from({ length: count }, (_, i) => this._avatar(i));
    this.route = kidMode ? [0, 2, 3] : [0, 1, 2, 3, 4];
    this.ri = 0; this.stamps = this.route.map(() => [false, false, false]);
    this.playT = 0; this.confetti = [];
    this.setPlace(this.route[0]); voice.say('go'); sfx.cheer(); this.go('arrive');
  }
  stop() { sfx.siren(0); voice.stop(); this.go('idle'); this.say = null; }
  pause(on) { this.paused = on; if (on) { sfx.siren(0); voice.stop(); } }

  _avatar(i) {
    return { i, x: 0, tx: 0, arms: [-0.12, 0.12], look: 0, step: 0, walk: 0, bird: 0, stillT: 0, hand: false, looked: [false, false], five: false, clap: false, hop: 0, alpha: 1, tap: 0 };
  }

  setPlace(i) {
    this.pi = i; this.place = PLACES[i]; this.road = this.place.lanes * LANE; this.cars = []; this.pan = this.panTo = 0;
    this.camZ = START; this.z = START; this.back = 0; this.spawnT = 0; this.num = null; this.parts = []; this.pops = [];
    backdrop(this.place.key); backdrop(this.place.key, true);
  }

  // ───────── 놀이 순서 ─────────
  go(phase) {
    this.phase = phase; this.pt = 0; this.sub = 0; this.nag = 0; this.done = false; this.pressed = false;
    if (this.camera) this.camera.hint = { red: 'still', blink: 'still', siren: 'still', raise: 'raise', look: 'left', walk: 'walk', five: 'raise', lobby: 'raise' }[phase] || 'still';
    for (const p of this.judge.players) p.lockBase = phase === 'look';
    const pad = this.input === 'touch' ? { blink: 'signal', red: 'signal', raise: 'signal', look: 'look', siren: 'signal', walk: 'walk', five: 'five' }[phase] || '' : '';
    this.onEvent('pad', { pad, players: this.av.length });
    const P = this.place;
    switch (phase) {
      case 'arrive': this.sig = P.blink ? 'green' : 'red'; this.num = null; this.pose = 'walk'; this.z = -3.6; break;
      case 'blink': this.sig = 'blink'; this.num = 3; this.pose = 'stop'; this.talk('blink'); break;
      case 'red': this.sig = 'red'; this.num = null; this.pose = 'stop'; sfx.signal(false); this.still = 0; this.slips = 0; this.talk(this.input === 'touch' ? 'redTap' : 'red'); this.av.forEach((a) => { a.stillT = 0; }); break;
      case 'raise': this.sig = 'green'; this.num = null; this.pose = 'hand'; sfx.signal(true); this.talk(this.input === 'touch' ? 'greenTap' : 'green'); this.av.forEach((a) => { a.hand = false; a.bird = 0; }); this.late = false; break;
      case 'brake': this.pose = 'hand'; this.talk('stopped'); this._stoppers(); break;
      case 'look': this.pose = 'left'; this.dir = 0; this.talk('left'); this.av.forEach((a) => { a.looked = [false, false]; }); break;
      case 'bike': this.pose = 'stop'; this.talk('bike'); this.panTo = 1; this.cars.push({ type: 'bike', dir: -1, z: 0.75, x: this.half + 7, v: 4.2, roll: 0 }); sfx.bell(); break;
      case 'siren': this.pose = 'stop'; this.talk(P.siren); this.cars.push({ type: P.siren, dir: 1, z: this.road / 2, x: -34, v: 7.2, roll: 0, siren: true }); break;
      case 'walk': this.pose = 'walk'; this.panTo = 0; this.num = this.place.lanes * 6 + 9; this.numT = 0; this.stripe = 0; this.idle = 0; this.vel = 0; this.foot = -1; this.talk(this.input === 'touch' ? 'walkTap' : 'walk'); break;
      case 'five': this.pose = 'five'; this.talk('five'); this.av.forEach((a) => { a.five = false; a.clap = false; }); break;
      case 'stamp': this.pose = 'hand'; this.talk('good'); this.av.forEach((a) => { a.hop = 1; }); break;
      case 'finale': this.pose = 'five'; this.talk('finale'); sfx.cheer(); for (let i = 0; i < 120; i++) this.confetti.push(this._confetto()); this.sig = 'green'; break;
      default:
    }
  }
  talk(id, quiet) { this.say = { id, s: LINES[id], t: 0 }; if (!quiet) voice.say(id); }
  pop(s, x, y, c, size = 0.09) { this.pops.push({ s, x, y, c, size, t: 0 }); }

  // 폰 버튼: stop · go · left · right · footL · footR
  press(k) {
    if (this.paused || this.input !== 'touch') return;
    const ph = this.phase;
    if (ph === 'red' || ph === 'blink' || ph === 'siren') {
      if (k === 'stop') { if (!this.pressed) sfx.look(); this.pressed = true; if (ph === 'red' && this.pt > 1.2) this.talk('red'); }
      if (k === 'go') this._oops();
    } else if (ph === 'raise' && k === 'go') { for (const a of this.av) this._hand(a); }
    else if (ph === 'look') { if (k === 'left' && this.dir === 0) this.av.forEach((a) => { a.looked[0] = true; }); if (k === 'right' && this.dir === 1) this.av.forEach((a) => { a.looked[1] = true; }); }
    else if (ph === 'walk' && (k === 'footL' || k === 'footR')) {
      const f = k === 'footL' ? 0 : 1, good = f !== this.foot;
      this.foot = f; this.vel = Math.min(2.4, this.vel + (good ? 1.0 : 0.45)); this.idle = 0;
      if (this.av.length > 1) this.av[f].tap = 0.3;
    } else if (ph === 'five') this.av.forEach((a) => { a.clap = true; });
  }
  _oops() {
    if (this.nag > 0) return;
    this.nag = 2.4; this.slips++; sfx.oops(); this.talk('oopsRed'); this.pose = 'stop';
    this.av.forEach((a) => { a.stillT = 0; if (a.bird > 0) a.bird = -0.01; });
  }
  _hand(a) {
    if (a.hand) return;
    a.hand = true; sfx.hand(); const p = this.P(a.x, this.z, 1.9); this.juice.hit(p.x, p.y, { c: TEAM[a.i].coat, p: 0.45, pow: false, word: '번쩍!', dy: -this.juice.u * 5 });
  }

  step(dt) {
    this.t += dt; this.pt += dt; this.nag = Math.max(0, this.nag - dt);
    if (this.say) this.say.t += dt;
    if (this.input === 'camera' && this.camera.on) this._people(dt);
    const ph = this.phase, K = this.kidMode, live = this.av.filter((a) => !a.away), touch = this.input === 'touch';
    const all = (f) => live.length > 0 && live.every(f);
    if (ph !== 'title' && ph !== 'lobby' && ph !== 'idle') this.playT += dt;
    // 카메라 놀이 중 아무도 안 보이면 그대로 기다림
    const nobody = !touch && !live.length && !['lobby', 'arrive', 'stamp', 'finale'].includes(ph);
    this.nobody = nobody;

    if (ph === 'title') { this.pose = Math.floor(this.t / 2.5) % 2 ? 'hand' : 'stand'; const c = Math.floor(this.t / 6) % 2; const s = c ? 'green' : 'red'; if (s !== this.sig) { this.sig = s; if (c) this._stoppers(true); else this.cars.forEach((k) => { k.stop = null; k.v = Math.max(k.v, 3); }); } this.av.forEach((a, i) => { a.auto = c ? (i ? 1 : -1) : 0; }); }
    if (ph === 'lobby') {
      const ready = all((a) => a.up);
      this.raiseT = ready ? this.raiseT + dt : Math.max(0, this.raiseT - dt * 2);
      if (this.raiseT > 0.9) { this.raiseT = 0; this.onEvent('raise'); }
    }
    if (nobody) { this.pt -= dt; }
    else if (ph === 'arrive') {
      this.iris = Math.min(1, this.iris + dt * 1.6);
      this.z = mix(-3.6, START, ease(this.pt / 1.7)); live.forEach((a) => { a.walk = this.pt < 1.4 ? 0.8 : 0; a.step += dt * 4.5 * (1 - this.pt / 2.2); });
      if (this.pt > 0.5 && !this.done) { this.done = true; this.talk(`place${this.pi}`); }
      if (this.pt > 4) this.go(this.place.blink && !K ? 'blink' : 'red');
    } else if (ph === 'blink') {
      this.num = this.pt < 1.4 ? 3 : this.pt < 2.8 ? 2 : 1;
      if (live.some((a) => a.moving)) this._oops();
      if (this.pt > 4.7) this.go('red');
    } else if (ph === 'red') {
      const moved = live.some((a) => a.moving), wait = K ? 5 : 6.5;
      if (moved && this.pt > 1.2) this._oops();
      const ok = touch ? this.pressed || this.pt > 7 : !moved;
      if (ok && this.nag <= 0) this.still += dt;
      for (const a of live) {
        a.stillT = ok && !a.moving && this.nag <= 0 ? a.stillT + dt : 0;
        const want = a.stillT > 2.7 + a.i * 0.45;
        if (want && a.bird <= 0) { a.bird = 0.001; if (!this.done) { this.done = true; this.talk('still'); } sfx.bird(); }
        if (a.bird > 0 && a.bird < 1) a.bird = Math.min(1, a.bird + dt * 1.3);
      }
      if (this.still > wait || this.pt > wait * 2.6) { this.mark(0, K || this.slips < 2); this.go('raise'); }
    } else if (ph === 'raise') {
      if (Math.floor(this.pt / 0.5) !== Math.floor((this.pt - dt) / 0.5)) sfx.walkBeep();
      if (!touch) for (const a of live) if (a.up && this.pt > 0.3) this._hand(a);
      if (this.pt > (K ? 5 : 6) && !this.late && !all((a) => a.hand)) { this.late = true; sfx.oops(); this.talk('oopsHand'); }
      if (this.pt > (K ? 10 : 14)) live.forEach((a) => { a.auto = 1; this._hand(a); });   // 끝까지 기다려도 어려우면 같이 들어 줌
      if (all((a) => a.hand)) { this.mark(1, true); this.go('brake'); }
    } else if (ph === 'brake') { if (this.pt > 1.9) this.go('look'); } else if (ph === 'look') {
      const d = this.dir, sgn = d ? 1 : -1;
      if (!touch) for (const a of live) if (a.lookAt === sgn && this.pt > 0.25) { if (!a.looked[d]) sfx.look(); a.looked[d] = true; }
      const some = live.some((a) => a.looked[d]);
      if (some && !this.sub) { this.sub = this.pt; this.panTo = sgn; if (touch) sfx.look(); const c = this.cars.find((k) => k.stop != null && k.dir === -sgn); if (c) { c.wave = true; c.blink = 1.2; } }
      // 고개 돌리기는 잘 안 잡힐 수 있어서, 한 명만 봐도 되고 조금 지나면 같이 봐 줌
      if (!some && this.pt > (K ? 2.6 : 4)) live[0].looked[d] = true;
      if (this.sub && this.pt > this.sub + 1.5) {
        if (!d) { this.dir = 1; this.pt = 0; this.sub = 0; this.pose = 'right'; this.talk('right'); if (this.camera) this.camera.hint = 'right'; }
        else { this.mark(2, true); if (this.place.bike) this.go('bike'); else this.go(this.place.siren ? 'siren' : 'walk'); }
      }
    } else if (ph === 'bike') {
      const b = this.cars.find((c) => c.type === 'bike');
      if (b && b.x < 1.5 && !this.sub) { this.sub = 1; this.panTo = 0; sfx.bell(); }
      if ((!b || b.x < -this.half - 1) && this.sub === 1) { this.sub = 2; this.talk('bikeOk'); this.pose = 'hand'; this.pt = 0; }
      if (this.sub === 2 && this.pt > 2.7) this.go('walk');
    } else if (ph === 'siren') {
      this.back = near(this.back, 0.7, dt, 3);
      const e = this.cars.find((c) => c.siren);
      sfx.siren(e ? clamp(1.15 - Math.abs(e.x) / 24, 0.08, 1) * (K ? 0.6 : 1) : 0);
      if (this.pt > 1 && live.some((a) => a.moving)) this._oops();
      this.panTo = e && e.x < -6 ? -0.8 : 0;
      if (e && e.x > this.half + 3 && !this.sub) { this.sub = 1; this.talk('thanks'); this.pose = 'hand'; this.cars.forEach((c) => { c.aside = 0; }); }
      if (!e) { sfx.siren(0); if (this.sub !== 2) { this.sub = 2; this.pt = 0; } else if (this.pt > 1.1) this.go('walk'); }
    } else if (ph === 'walk') this._walk(dt, live, K, touch);
    else if (ph === 'five') {
      for (const a of live) if (!a.five && this.pt > 0.7 && (touch ? a.clap : a.upNow)) {
        a.five = true; sfx.clap(); this.shake = 0.25; const p = this.P(a.x * 0.5, this.z + 0.8, 1.45); sfx.pow(0.7);
        this.juice.hit(p.x, p.y, { c: '#ffd62e', p: 1, word: '짝!', wc: '#ff4a3d', dy: 0 }); this.juice.wave(p.x, p.y, { n: 2 }); this.burst(p.x, p.y, 16);
        if (touch) this.juice.buzz(30);
      }
      if ((all((a) => a.five) && this.pt > 1.4) || this.pt > (K ? 5 : 7)) { if (!this.sub) this.sub = this.pt; }
      if (this.sub && this.pt > this.sub + 0.7) this.go('stamp');
    } else if (ph === 'stamp') {
      const s = this.stamps[this.ri];
      for (let i = 0; i < 3; i++) { const at = 0.35 + i * 0.45; if (this.pt >= at && this.pt - dt < at && s[i]) { sfx.stamp(); sfx.star(i); sfx.pow(0.6); this.shake = 0.06; const r = this.u * 0.062; this.juice.hit(this.W / 2 + (i - 1) * r * 2.7, this.H * (this.tall ? 0.27 : 0.26), { c: '#ffd62e', p: 0.5, r, pow: false }); } } // 도장 쾅
      if (this.pt > 3.1) this.iris = Math.max(0, this.iris - dt * 2);
      if (this.pt > 3.75) {
        this.ri++;
        if (this.ri < this.route.length) { this.setPlace(this.route[this.ri]); this.go('arrive'); } else { this.setPlace(5); this.z = START; this.go('finale'); }
      }
    } else if (ph === 'finale') {
      this.iris = Math.min(1, this.iris + dt * 1.6); live.forEach((a) => { a.auto = Math.sin(this.t * 7 + a.i) > 0 ? 1 : -1; a.walk = 0.7; a.step += dt * 3; });
      if (this.confetti.length < 90) this.confetti.push(this._confetto());
      if (this.pt > 5.2 && !this.done) { this.done = true; this.onEvent('over', this.stats()); }
    }
    this._world(dt);
    this.guide?.update(dt); // 첫 건널목 따라 하기 (js/learn.js)
  }

  _walk(dt, live, K, touch) {
    const goal = this.road + 0.7;
    let v;
    if (touch) { this.vel *= Math.exp(-dt * 1.3); v = this.vel; } else {
      const sum = live.reduce((s, a) => s + a.swing, 0) / live.length;
      this.vel = near(this.vel, sum * 1.75, dt, 4); v = this.vel;
    }
    this.idle = v < 0.2 ? this.idle + dt : 0;
    if (this.idle > 3.2 && this.nag <= 0) { this.nag = 5; this.talk('walkMore'); }
    if (this.idle > (K ? 3 : 7)) v = 0.45;                         // 너무 오래 서 있으면 살살 밀어 줌
    this.back = near(this.back, 0, dt, 3);
    this.z += v * dt;
    for (const a of live) { a.walk = near(a.walk, clamp(v / 1.1, 0, 1), dt, 8); a.step += v * dt * 1.55; }
    // 흰 줄을 밟을 때마다 도레미
    const n = Math.floor((this.z - 0.25) / 0.9);
    if (n >= this.stripe && this.z < this.road) { this.stripe = n + 1; sfx.step(n); for (const a of live) { const p = this.P(a.x, this.z); this.parts.push({ x: p.x, y: p.y, vx: 0, vy: -20, t: 0, life: 0.45, k: 'ring', s: p.s * 0.45, c: '#fff' }); } }
    // 남은 시간: 모자라도 지킴이가 기다려 줌
    this.numT += dt; if (this.numT > 1) { this.numT = 0; if (this.num > 3) this.num--; sfx.walkBeep(); }
    this.sig = this.num <= 6 ? 'blink' : 'green';
    if (this.z >= goal) { this.z = goal; live.forEach((a) => { a.walk = 0; }); this.go('five'); }
  }

  mark(i, ok) { if (this.stamps) this.stamps[this.ri][i] = ok; }
  stats() { const n = this.stamps.flat().filter(Boolean).length; return { stamps: n, total: this.stamps.length * 3, by: [0, 1, 2].map((i) => this.stamps.filter((s) => s[i]).length), places: this.stamps.length, seconds: Math.round(this.playT), people: this.av.length, kid: this.kidMode, input: this.input }; }

  // 카메라에 보이는 사람 → 캐릭터
  _people(dt) {
    const J = this.judge; J.update(this.camera, performance.now(), this.kidMode);
    for (const p of J.players) {
      let a = this.av.find((q) => q.i === p.id);
      if (!a) { if (p.age < 0.4) continue; a = this._avatar(p.id); a.hop = 1; this.av.push(a); if (this.phase !== 'lobby') a.hand = this.phase !== 'raise'; sfx.hand(); }
      if (p.gone && this.phase === 'lobby') { this.av = this.av.filter((q) => q !== a); J.players = J.players.filter((q) => q !== p); continue; }
      a.away = p.gone; a.cx = p.cx;
      a.up = p.up; a.upNow = p.upNow; a.moving = p.moving; a.swing = p.walk; a.lookAt = p.look;
      p.arms.forEach((m, i) => { if (m.has) a.arms[i] = turn(a.arms[i], m.ang, 1 - Math.exp(-dt * 16)); });
      a.look = near(a.look, p.gone ? 0 : p.look, dt, 12);
    }
  }

  _stoppers(soft) {
    // 손을 들면 끼익! 양쪽에서 차가 와서 멈춤 선 앞에 섬
    const n = this.place.lanes, list = this.place.cars;
    this.cars = this.cars.filter((c) => Math.abs(c.x) < 14);
    for (let i = 0; i < n; i++) {
      const dir = i < n / 2 ? 1 : -1, type = list[(i + this.pi) % list.length], L = CARS[type].len;
      this.cars.push({ type, dir, z: (i + 0.5) * LANE, x: -dir * (this.half + L / 2 + 9 + (i % 2) * 1.5), v: 11, stop: -dir * (this.half + 0.75 + L / 2), roll: 0, quiet: soft || i > 1 });
    }
  }

  _world(dt) {
    // 자리 잡기
    const live = this.av.filter((a) => !a.away), order = [...live].sort((a, b) => (a.cx ?? a.i) - (b.cx ?? b.i)), gap = Math.min(1.05, (this.half * 1.5) / Math.max(1, live.length));
    const meet = ['five', 'stamp', 'finale'].includes(this.phase), L = Math.ceil(order.length / 2), g2 = Math.min(0.85, gap);
    order.forEach((a, k) => {
      a.tx = (k - (order.length - 1) / 2) * gap;
      if (meet) a.tx = order.length === 1 ? -0.5 : k < L ? -0.78 - (L - 1 - k) * g2 : 0.78 + (k - L) * g2;   // 가운데는 지킴이 자리
      if (this.phase === 'title') a.tx = (k ? 1 : -1) * (this.tall ? 0.6 : 2.25);
    });
    const ph = this.phase, touch = this.input === 'touch';
    for (const a of this.av) {
      a.x = near(a.x, a.tx, dt, 6); a.alpha = near(a.alpha, a.away ? 0.25 : 1, dt, 6); a.hop = Math.max(0, a.hop - dt * 1.6); a.tap = Math.max(0, a.tap - dt);
      if (a.bird < 0) { a.bird -= dt; if (a.bird < -0.5) a.bird = 0; }
      if (touch || ph === 'title' || ph === 'finale' || ph === 'stamp') {
        // 팔 각도: 0 = 아래, 왼팔은 -, 오른팔은 + 가 바깥쪽
        let L = -0.12, R = 0.12; const s = Math.sin(a.step * Math.PI);
        if (ph === 'walk') { L = -0.42 - s * 0.42; R = 2.9; }
        else if (ph === 'arrive') { L -= (0.3 + s * 0.3) * a.walk; R += (0.3 - s * 0.3) * a.walk; }
        else if (a.hand && ['raise', 'brake', 'look', 'bike', 'siren'].includes(ph)) R = 2.95 + Math.sin(this.t * 4) * 0.06;
        else if (ph === 'five' || ph === 'stamp') { L = -2.65; R = 2.65; }
        else if (ph === 'title') { if (a.auto > 0) R = 2.9; if (a.auto < 0) L = -2.9; }
        else if (ph === 'finale') { L = -2.5 - Math.sin(this.t * 9) * 0.4; R = 2.5 + Math.sin(this.t * 9 + 1) * 0.4; }
        const q = 1 - Math.exp(-dt * 11);
        a.arms[0] = turn(a.arms[0], L, q); a.arms[1] = turn(a.arms[1], R, q);
        if (touch) a.look = near(a.look, ph === 'look' ? this.sub ? this.panTo : 0 : ph === 'siren' || ph === 'bike' ? this.panTo * 0.9 : 0, dt, 9);
      }
      if (!['walk', 'arrive', 'finale'].includes(ph)) a.walk = near(a.walk, 0, dt, 8);
    }
    if (ph === 'walk' || ph === 'five' || ph === 'stamp') this.panTo = 0;
    this.pan = near(this.pan, this.panTo, dt, 4.5);
    this.camZ = near(this.camZ, this.z - this.back * 0.6, dt, 5);
    // 달리는 차
    const flow = ph === 'red' || (ph === 'title' && this.sig === 'red') || ph === 'lobby' || (ph === 'arrive' && !this.place.blink && this.pt > 0.6) || ph === 'idle';
    const soon = ph === 'red' && this.still > (this.kidMode ? 5 : 6.5) - 3.3;   // 초록불이 되기 전에 찻길이 비게
    if (flow && !soon) {
      this.spawnT -= dt;
      if (this.spawnT <= 0) {
        const n = this.place.lanes, i = (Math.random() * n) | 0, dir = i < n / 2 ? 1 : -1, z = (i + 0.5) * LANE;
        if (!this.cars.some((c) => c.z === z && c.x * dir < -this.half - 1)) {
          const list = this.place.cars, type = list[(Math.random() * list.length) | 0];
          this.cars.push({ type, dir, z, x: -dir * (this.half + 11), v: rand(5.5, 7.5), roll: 0 }); if (ph !== 'title' && ph !== 'idle') sfx.car(type === 'bus');
        }
        this.spawnT = rand(0.9, 1.7) / Math.sqrt(this.place.lanes / 2);
      }
    }
    for (const c of this.cars) {
      if (c.stop != null) {
        const d = (c.stop - c.x) * c.dir;
        if (!c.skid && d < 3.6) { c.skid = true; if (!c.quiet) { sfx.screech(); const p = this.P(c.stop + c.dir * CARS[c.type].len * 0.3, c.z, 2.3); this.pop('끼익!', clamp(p.x, this.u * 0.09, this.W - this.u * 0.09), p.y, '#f2382c', 0.075); this.shake = 0.18; } }
        c.v = Math.min(c.v, Math.max(0, d) * 3.1 + 0.02);
        const prev = c.tilt || 0; c.tilt = near(prev, c.v > 0.4 && c.skid ? 0.05 : 0, dt, 9);
        if (c.skid && c.v > 2 && Math.random() < 0.5) { const p = this.P(c.x - c.dir * CARS[c.type].len * 0.35, c.z); this.parts.push({ x: p.x, y: p.y, vx: rand(-40, 40), vy: rand(-60, -10), t: 0, life: 0.6, k: 'dust', s: p.s * 0.16, c: '#eef2f6' }); }
      }
      c.x += c.v * c.dir * dt; c.roll += c.v * dt; if (c.blink) c.blink = Math.max(0, c.blink - dt);
    }
    if (ph === 'five' && this.pt > 2.2) for (const c of this.cars) if (c.stop != null) { c.stop = null; c.wave = false; c.v = 1; }
    for (const c of this.cars) if (c.stop == null && !c.siren && c.type !== 'bike' && c.v < 6) c.v += dt * 4;
    this.cars = this.cars.filter((c) => (c.stop != null || c.x * c.dir < this.half + (c.siren ? 13 : 16)));
    for (const p of this.parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.k === 'star') p.vy += this.H * 0.9 * dt; }
    this.parts = this.parts.filter((p) => p.t < p.life);
    for (const p of this.pops) p.t += dt; this.pops = this.pops.filter((p) => p.t < 1.1);
    for (const c of this.confetti) { c.t += dt; c.x += (c.vx + Math.sin(c.t * 3 + c.r) * 30) * dt; c.y += c.vy * dt; c.r += c.vr * dt; }
    this.confetti = this.confetti.filter((c) => c.y < this.H + 20);
    this.shake = Math.max(0, (this.shake || 0) - dt);
  }
  burst(x, y, n) { for (let i = 0; i < n; i++) { const a = rand(0, 6.28), s = rand(0.15, 0.5) * this.H; this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - this.H * 0.15, t: 0, life: rand(0.5, 0.9), k: 'star', s: rand(0.012, 0.024) * this.H, c: ['#ffd62e', '#fff', '#ff5a4d', '#2f8df5'][i % 4] }); } }
  _confetto() { return { x: rand(0, this.W), y: rand(-this.H * 0.6, -10), vx: rand(-40, 40), vy: rand(0.14, 0.32) * this.H, r: rand(0, 6), vr: rand(-7, 7), w: this.H * rand(0.012, 0.022), t: 0, c: ['#ff5a4d', '#ffd62e', '#2f8df5', '#2fb866', '#fff', '#ff9a1f'][(Math.random() * 6) | 0] }; }

  // ───────── 원근: (x, z, 높이) m → 화면 ─────────
  P(x, z, h = 0) {
    const d = Math.max(0.35, z - this.camZ + this.D), s = this.F / d;
    return { x: this.W / 2 + x * s - this.pan * this.W * 0.14, y: this.hor + (this.camH - h) * s, s, d };
  }

  draw() {
    const g = this.g, W = this.W, H = this.H, t = this.t, pl = this.place;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.juice.fit(W, H); this.juice.push(g);
    if (this.shake > 0) g.translate(rand(-1, 1) * this.shake * 26, rand(-1, 1) * this.shake * 18);
    // 배경 (다가갈수록 조금씩 커짐)
    const back = this.road + 3.2, gy = this.P(0, back).y, im = backdrop(pl.key), side = backdrop(pl.key, true), iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
    const prog = clamp((this.camZ - START) / this.road, -0.3, 1.1), bh = Math.max(gy * 1.08, H * (this.tall ? 0.4 : 0.92)) * (1 + prog * 0.2), bw = bh * iw / ih, bx = W / 2 - bw / 2 - this.pan * W * 0.12;
    g.fillStyle = ART.skyTop[pl.key] || pl.sky[0]; g.fillRect(-30, -30, W + 60, H + 60);
    // 화면이 그림보다 넓으면 양옆은 뒤집어 이어 붙임
    const tile = (L, R) => { for (let k = -2; k <= 2; k++) { const x = bx + k * bw; if (x > W + 30 || x + bw < -30) continue; g.save(); if (k % 2) { g.translate(x + bw, 0); g.scale(-1, 1); } else g.translate(x, 0); g.drawImage(k ? R : L, 0, gy - bh * 0.985, bw + 1, bh); g.restore(); } };
    const sky = ART.sky[pl.key];
    if (sky) { tile(sky, sky); this._sky(g, pl, bh); }
    tile(im, side);
    if (!sky && !pl.night) for (let i = 0; i < 4; i++) { const cx = ((i * 0.31 + t * 0.008 * (1 + i % 2)) % 1.3 - 0.15) * W - this.pan * W * 0.1, cy = H * (0.025 + (i * 37 % 9) / 100), r = H * 0.028 * (1 + i % 2 * 0.4); g.fillStyle = pl.rain ? '#dfe7ee' : '#fff'; g.beginPath(); for (const [dx, dy, k] of [[0, 0, 1], [1.1, 0.2, 0.8], [-1.1, 0.25, 0.75], [0.3, -0.5, 0.8]]) { g.moveTo(cx + dx * r + k * r, cy + dy * r); g.arc(cx + dx * r, cy + dy * r, k * r, 0, 6.29); } g.fill(); }
    this._ground(g, back);
    // 뒤에서 앞으로
    const items = [];
    const hx = this.half + 0.75;
    const ld = this.P(0, this.road + 0.55).d, la = clamp((ld - 5.2) / 1.6, 0, 1);   // 다 건너서 코앞이면 스르르 사라짐
    if (la > 0 && !pl.park && this.phase !== 'title') items.push([this.road + 0.55, () => { g.globalAlpha = la; this.at(g, this.tall ? hx - 0.1 : hx, this.road + 0.55, 1, () => light(g, this.sig, t, this.num)); g.globalAlpha = 1; }]);
    const gz = ['five', 'stamp', 'finale'].includes(this.phase) ? this.z + 1.15 : this.road + 0.9;
    const gx = ['five', 'stamp', 'finale'].includes(this.phase) ? (live1(this.av) ? 0.42 : 0) : this.tall ? -0.55 : [0, -0.7, 0, -1.4, 0][this.av.length] ?? -0.7;
    this.gz = near(this.gz ?? gz, gz, 0.016, 8); if (Math.abs(this.gz - gz) > 6) this.gz = gz; this.gx = near(this.gx ?? gx, gx, 0.016, 8);
    items.push([this.gz, () => this.at(g, this.gx, this.gz, 1.12, () => guard(g, this.pose, t, { talk: this.say && this.say.t < 1.8 }))]);
    for (const c of this.cars) {
      const aside = this.phase === 'siren' && c.stop != null ? (c.z < this.road / 2 ? -0.7 : 0.7) : 0; c.az = near(c.az || 0, aside, 0.016, 3);
      items.push([c.z + c.az, () => { if (c.z + c.az - this.camZ + this.D > (['five', 'stamp'].includes(this.phase) ? 3.6 : 0.9)) this.at(g, c.x, c.z + c.az, 1, () => car(g, c, t, pl.night)); }]);
    }
    for (const a of this.av) items.push([this.z - this.back - 0.01 * a.i, () => { g.globalAlpha = a.alpha; this.at(g, a.x, this.z - this.back - (this.phase === 'title' && this.tall ? 1.35 : 0), 1, () => { g.translate(0, -Math.abs(Math.sin(a.hop * 6)) * 0.12 * a.hop - (a.tap > 0 ? 0.04 : 0)); kid(g, a.i, a.bird < 0 ? { ...a, bird: 0 } : a, t, pl.rain); if (a.bird < 0) { g.save(); g.translate(-a.bird * 1.6, -1.35 + a.bird * 2.4); bird(g, t, true); g.restore(); } }); g.globalAlpha = 1; }]);
    items.sort((a, b) => b[0] - a[0]).forEach((k) => k[1]());
    for (const p of this.parts) {
      const k = p.t / p.life; g.globalAlpha = 1 - k; g.fillStyle = p.c;
      if (p.k === 'ring') { g.strokeStyle = p.c; g.lineWidth = 4; g.beginPath(); g.ellipse(p.x, p.y, p.s * (0.5 + k), p.s * 0.22 * (0.5 + k), 0, 0, 6.29); g.stroke(); } else if (p.k === 'star') { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -1.57 + i * 0.6283, r = i % 2 ? p.s * 0.45 : p.s; g.lineTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r); } g.fill(); } else { g.beginPath(); g.arc(p.x, p.y, p.s * (0.6 + k), 0, 6.29); g.fill(); }
      g.globalAlpha = 1;
    }
    if (pl.night) { g.fillStyle = 'rgba(12,24,70,0.16)'; g.fillRect(-30, -30, W + 60, H + 60); }
    if (pl.rain) { g.strokeStyle = 'rgba(235,245,255,0.6)'; g.lineWidth = Math.max(1.5, H * 0.0025); g.beginPath(); for (let i = 0; i < 90; i++) { const x = ((i * 97.3 + t * 60) % 110) / 100 * W - W * 0.05, y = ((i * 53.7 + t * (150 + i % 5 * 18)) % 110) / 100 * H - H * 0.05; g.moveTo(x, y); g.lineTo(x - H * 0.006, y + H * 0.035); } g.stroke(); }
    for (const p of this.pops) { const k = p.t / 1.1, s = k < 0.12 ? ease(k / 0.12) * 1.2 : 1.2 - Math.min(0.2, (k - 0.12)); g.save(); g.globalAlpha = 1 - clamp((k - 0.65) / 0.35, 0, 1); g.translate(p.x, p.y - k * H * 0.05); g.rotate(-0.06); g.scale(s, s); text(g, p.s, 0, 0, this.u * 0.625 * p.size, p.c, '#fff', 0.16); g.restore(); }
    for (const c of this.confetti) { g.save(); g.translate(c.x, c.y); g.rotate(c.r); g.fillStyle = c.c; g.fillRect(-c.w / 2, -c.w / 4, c.w, c.w * 0.5 * Math.abs(Math.cos(c.t * 6)) + 1); g.restore(); }
    this._hud(g); this.juice.draw(g);
    if (this.iris < 1) { g.fillStyle = INK; g.beginPath(); g.rect(-30, -30, W + 60, H + 60); g.arc(W / 2, H * 0.62, Math.max(0.01, this.iris * Math.hypot(W, H) * 0.75), 0, 6.29, true); g.fill(); }
  }
  // 그림 구름·해·달: 구름은 천천히 흘러가고 해는 숨 쉬듯 커졌다 작아짐
  _sky(g, pl, bh) {
    const { W, H, t } = this, tag = pl.night ? 'night' : pl.rain ? 'rain' : 'day', k = bh / 1024, pan = this.pan * W;
    const orb = ART.sky[tag + '-orb'];
    if (orb) { const s = k * (1 + Math.sin(t * 1.6) * 0.03), x = W * (this.tall ? 0.8 : 0.79) - pan * 0.06, y = H * (this.tall ? 0.2 : 0.14); g.save(); g.translate(x, y); g.rotate(Math.sin(t * 0.5) * 0.08); g.drawImage(orb, -orb.naturalWidth * s / 2, -orb.naturalHeight * s / 2, orb.naturalWidth * s, orb.naturalHeight * s); g.restore(); }
    for (let i = 0; i < 4; i++) {
      const im = ART.sky[`${tag}-${pl.rain ? i % 2 : i % 3}`]; if (!im) continue;
      const w = im.naturalWidth * k * (i === 3 ? 0.8 : 1), h = w * im.naturalHeight / im.naturalWidth;
      const x = ((i * 0.29 + 0.06 + t * 0.006 * (1 + i % 2)) % 1.4 - 0.2) * W - pan * 0.1, y = H * [0.05, 0.17, 0.27, 0.1][i];
      g.drawImage(im, x, y + Math.sin(t * 0.7 + i) * H * 0.004, w, h);
    }
    const bow = pl.rain && ART.sky['rain-2']; if (bow) { const w = bow.naturalWidth * k * 1.3; g.drawImage(bow, W * 0.68 - pan * 0.08, H * 0.3, w, w * bow.naturalHeight / bow.naturalWidth); }
  }
  at(g, x, z, k, fn) { const p = this.P(x, z); g.save(); g.translate(p.x, p.y); g.scale(p.s * k, p.s * k); fn(); g.restore(); }

  _quad(g, x0, x1, z0, z1, c) {
    const zn = this.camZ - this.D + 0.6; if (z1 < zn) return; z0 = Math.max(z0, zn);
    const a = this.P(x0, z0), b = this.P(x1, z0), c1 = this.P(x1, z1), d = this.P(x0, z1);
    g.fillStyle = c; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.lineTo(c1.x, c1.y); g.lineTo(d.x, d.y); g.closePath(); g.fill();
  }
  _ground(g, back) {
    if (this.place.park) { this._quad(g, -40, 40, -8, back + 0.4, '#8fd873'); this._quad(g, -40, 40, 3.2, 3.35, '#7cc862'); this._quad(g, -this.half, this.half, -8, back + 0.4, '#f4dfae'); return; }
    const pl = this.place, R = this.road, h = this.half, X = 40, road = pl.night ? '#39445f' : pl.rain ? '#596775' : '#69778a', white = pl.night ? '#dfe6f5' : '#ffffff', curb = pl.night ? '#8793b3' : '#c9d1d9';
    this._quad(g, -X, X, R, back + 0.4, pl.near); this._quad(g, -X, X, R, R + 0.3, curb);
    for (let x = -14; x <= 14; x += 1.6) this._quad(g, x, x + 0.05, R + 0.3, back, 'rgba(60,70,90,0.18)');
    this._quad(g, -X, X, 0, R, road);
    // 차선
    this._quad(g, -X, -h - 0.5, R / 2 - 0.07, R / 2 + 0.07, '#ffd02e'); this._quad(g, h + 0.5, X, R / 2 - 0.07, R / 2 + 0.07, '#ffd02e');
    if (pl.lanes > 2) for (const z of [LANE, LANE * 3]) for (let x = h + 0.8; x < 16; x += 3) { this._quad(g, x, x + 1.6, z - 0.05, z + 0.05, white); this._quad(g, -x - 1.6, -x, z - 0.05, z + 0.05, white); }
    // 멈춤 선
    this._quad(g, -h - 0.62, -h - 0.36, 0.15, R / 2 - 0.15, white); this._quad(g, h + 0.36, h + 0.62, R / 2 + 0.15, R - 0.15, white);
    // 횡단보도 흰 줄: 밟은 줄은 노랗게
    const n = Math.floor((R - 0.35) / 0.9);
    for (let i = 0; i < n; i++) { const z = 0.35 + i * 0.9; this._quad(g, -h, h, z, z + 0.5, this.phase !== 'title' && this.stripe > i && ['walk', 'five', 'stamp'].includes(this.phase) ? '#ffe46b' : white); }
    if (pl.rain) for (const [x, z, r] of [[-3.4, 1.2, 0.8], [2.9, 4.2, 1.1], [-0.6, 4.9, 0.6], [4.5, 1.6, 0.7]]) { const p = this.P(x, z); if (p.d < 1) continue; g.fillStyle = 'rgba(190,220,240,0.45)'; g.beginPath(); g.ellipse(p.x, p.y, r * p.s, r * 0.16 * p.s, 0, 0, 6.29); g.fill(); }
    // 이쪽 보도 + 노란 안전 발판
    this._quad(g, -X, X, -8, 0, pl.near); for (let x = -13; x <= 13; x += 1.3) this._quad(g, x, x + 0.04, -8, -0.25, 'rgba(60,70,90,0.16)'); for (const z of [-1.7, -3, -4.3]) this._quad(g, -X, X, z, z + 0.04, 'rgba(60,70,90,0.16)');
    this._quad(g, -h, h, -1.35, -0.25, pl.night ? '#c79a2a' : '#ffcb2e'); this._quad(g, -X, X, -0.25, 0, curb);
    this._quad(g, -h, h, R + 0.3, R + 1.2, pl.night ? '#c79a2a' : '#ffcb2e');
  }

  _hud(g) {
    const W = this.W, H = this.H, u = this.u, t = this.t, ph = this.phase, m = u * 0.018;
    if (['title', 'idle'].includes(ph)) return;
    // 지킴이 말풍선
    if (this.say && ph !== 'lobby') {
      const k = ease(this.say.t / 0.25), fsz = u * (this.tall ? 0.034 : 0.036); g.font = `900 ${fsz}px Pretendard, sans-serif`;
      const max = W - m * 2 - (this.tall ? 0 : u * 0.34), av = u * 0.085, lines = wrap(g, this.say.s, max - av * 1.5), tw = Math.max(...lines.map((s) => g.measureText(s).width));
      const bw = tw + av + fsz * 1.7, bh = Math.max(av * 0.92, lines.length * fsz * 1.25 + fsz * 0.7), x = W / 2 - bw / 2, y = this.tall ? H * 0.085 : m;
      g.save(); g.translate(W / 2, y + bh / 2); g.scale(0.8 + 0.2 * k, 0.8 + 0.2 * k); g.translate(-W / 2, -y - bh / 2);
      const red = ['red', 'redTap', 'oopsRed', 'blink', 'bike', 'ambulance', 'firetruck'].includes(this.say.id), grn = ['green', 'greenTap', 'walk', 'walkTap', 'walkMore', 'oopsHand'].includes(this.say.id);
      rr(g, x, y + u * 0.006, bw, bh, bh * 0.42); g.fillStyle = INK; g.fill(); rr(g, x, y, bw, bh, bh * 0.42); g.fillStyle = red ? '#ff4a3d' : grn ? '#1fb65c' : '#fff'; g.fill();
      g.save(); g.beginPath(); g.arc(x + av * 0.56, y + bh / 2, av * 0.4, 0, 6.29); g.fillStyle = '#bfe8ff'; g.fill(); g.clip(); g.translate(x + av * 0.56, y + bh / 2 + av * 0.92); g.scale(av * 0.86, av * 0.86); guard(g, ['left', 'right', 'five'].includes(this.pose) ? this.pose : 'stand', t, { bust: true, talk: this.say.t < 1.8 }); g.restore();
      lines.forEach((s, i) => text(g, s, x + av + (bw - av) / 2 - fsz * 0.1, y + bh / 2 + (i - (lines.length - 1) / 2) * fsz * 1.25 + fsz * 0.04, fsz, red || grn ? '#fff' : INK));
      g.restore();
    }
    // 가는 길: 건널목마다 도장 3개
    if (this.stamps && ph !== 'lobby') {
      const n = this.route.length, r = u * 0.0078, w = r * 9, x0 = this.tall ? W / 2 - (n * w) / 2 : m, y = this.tall ? H * 0.045 : H - m - r * 3.4;
      rr(g, x0 - r * 0.5, y - r * 1.9, n * w + r * 1.6, r * 3.8, r * 1.9); g.fillStyle = '#fff'; g.fill();
      for (let k = 0; k < n; k++) for (let i = 0; i < 3; i++) { const on = this.stamps[k][i], x = x0 + k * w + r * (2 + i * 2.5); if (k === this.ri) { g.fillStyle = '#ffe9a3'; g.beginPath(); g.arc(x, y, r * 1.35, 0, 6.29); g.fill(); } g.fillStyle = on ? STAMPS[i].c : '#cfd8e2'; g.beginPath(); g.arc(x, y, r, 0, 6.29); g.fill(); }
    }
    // 빨간불: 얼마나 더 기다리나
    if (ph === 'red') {
      const k = clamp(this.still / (this.kidMode ? 5 : 6.5), 0, 1), r = u * 0.042, x = this.tall ? W - r * 1.5 : W - r * 1.7, y = this.tall ? H * 0.24 : H * 0.5;
      g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r * 1.22, 0, 6.29); g.fill(); g.lineCap = 'round'; g.lineWidth = r * 0.26; g.strokeStyle = '#ffd9d5'; g.beginPath(); g.arc(x, y, r, 0, 6.29); g.stroke(); g.strokeStyle = '#ff4a3d'; g.beginPath(); g.arc(x, y, r, -1.571, -1.571 + k * 6.283); g.stroke();
      stamp(g, 0, x, y, r * 0.74);
    }
    if (ph === 'look' && !this.sub && this.input === 'camera') {
      const s = this.dir ? 1 : -1, x = W / 2 + s * W * (this.tall ? 0.36 : 0.4) + Math.sin(t * 7) * s * u * 0.012, y = H * 0.52, r = u * 0.055;
      g.save(); g.translate(x, y); g.scale(s, 1); g.lineJoin = 'round'; g.beginPath(); g.moveTo(r, 0); g.lineTo(-r * 0.1, -r); g.lineTo(-r * 0.1, -r * 0.42); g.lineTo(-r, -r * 0.42); g.lineTo(-r, r * 0.42); g.lineTo(-r * 0.1, r * 0.42); g.lineTo(-r * 0.1, r); g.closePath(); g.lineWidth = r * 0.42; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#2f8df5'; g.fill(); g.restore();
    }
    if (ph === 'stamp') {
      const s = this.stamps[this.ri], r = u * 0.062;
      for (let i = 0; i < 3; i++) { const k = (this.pt - 0.35 - i * 0.45) / 0.22, x = W / 2 + (i - 1) * r * 2.7, y = H * (this.tall ? 0.27 : 0.26); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r * 1.22, 0, 6.29); g.fill(); g.lineWidth = r * 0.05; g.setLineDash([r * 0.16, r * 0.14]); g.strokeStyle = '#b8c5d3'; g.beginPath(); g.arc(x, y, r, 0, 6.29); g.stroke(); g.setLineDash([]); if (s[i] && k > 0) { g.save(); g.translate(x, y); g.rotate(-0.12); stamp(g, i, 0, 0, r * (1 + 1.2 * (1 - ease(k)))); g.restore(); } text(g, STAMPS[i].name, x, y + r * 1.62, r * 0.46, '#fff', INK, 0.16); }
    }
    if (ph === 'lobby' && this.av.length) {
      const k = clamp(this.raiseT / 0.9, 0, 1), bw = u * 0.3, bh = u * 0.026, y = H * 0.2; if (k > 0) { rr(g, W / 2 - bw / 2, y, bw, bh, bh / 2); g.fillStyle = '#fff'; g.fill(); rr(g, W / 2 - bw / 2 + 3, y + 3, Math.max(bh - 6, (bw - 6) * k), bh - 6, bh / 2); g.fillStyle = '#1fb65c'; g.fill(); }
    }
    // 아직 손 안 든 사람 표시
    if ((ph === 'raise' && this.input === 'camera') || ph === 'lobby') for (const a of this.av) if (!a.away) {
      const p = this.P(a.x, this.z, 1.72), ok = ph === 'raise' ? a.hand : a.up, r = u * 0.024, y = p.y + Math.sin(t * 6 + a.i) * r * 0.2; g.fillStyle = '#fff'; g.beginPath(); g.arc(p.x, y, r * 1.2, 0, 6.29); g.fill(); stamp(g, 1, p.x, y, r, ok);
    }
    if (this.input === 'camera') this._mirror(g, u, m);
    if (this.nobody) { const y = H * 0.55, f = u * 0.045; rr(g, W / 2 - f * 6.4, y - f, f * 12.8, f * 2, f); g.fillStyle = '#fff'; g.fill(); text(g, '어디 갔지? 카메라 앞에 서요', W / 2, y + f * 0.05, f * 0.92, INK); }
  }
  // 작은 거울: 내 모습이 잘 보이는지 확인
  _mirror(g, u, m) {
    const cam = this.camera, w = u * (this.phase === 'lobby' ? 0.26 : 0.17), h = w / cam.aspect, x = this.W - w - m, y = this.H - h - m;
    rr(g, x - 4, y - 4, w + 8, h + 8, 14); g.fillStyle = '#fff'; g.fill(); g.save(); rr(g, x, y, w, h, 11); g.clip(); g.fillStyle = '#cfe6f7'; g.fillRect(x, y, w, h);
    if (this.showVideo && cam.ready && !cam.fake && cam.video.videoWidth) { g.save(); g.translate(x + w, y); g.scale(-1, 1); g.drawImage(cam.video, 0, 0, w, h); g.restore(); }
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const p of this.judge.active) { const lm = this._lm(p); if (!lm) continue; const Q = (i) => [x + (1 - lm[i * 3]) * w, y + lm[i * 3 + 1] * h]; g.strokeStyle = TEAMCOL[p.id]; g.lineWidth = w * 0.02; g.beginPath(); [15, 13, 11, 12, 14, 16].forEach((i, k) => (k ? g.lineTo(...Q(i)) : g.moveTo(...Q(i)))); g.stroke(); const [nx, ny] = Q(0); g.fillStyle = TEAMCOL[p.id]; g.beginPath(); g.arc(nx, ny, w * 0.02, 0, 6.29); g.fill(); }
    g.restore();
  }
  _lm(p) { let best = null, bd = 0.15; for (const lm of this.camera.people) { const c = (1 - (lm[33] + lm[36]) / 2) * this.camera.aspect, d = Math.abs(c - p.cx); if (d < bd) { bd = d; best = lm; } } return best; }
}

const live1 = (av) => av.filter((a) => !a.away).length === 1;
function turn(a, b, k) { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return a + d * k; }
function wrap(g, s, max) {
  if (g.measureText(s).width <= max) return [s];
  const w = s.split(' '); let best = [s], bd = 1e9;
  for (let i = 1; i < w.length; i++) { const a = w.slice(0, i).join(' '), b = w.slice(i).join(' '), d = Math.max(g.measureText(a).width, g.measureText(b).width); if (d < bd) { bd = d; best = [a, b]; } }
  return best;
}
