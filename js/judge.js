// 몸 동작 판정: 관절 33개 → 사람마다 "손 들었나 · 가만히 있나 · 팔을 흔드나 · 어디를 보나"
// 캐릭터는 뒷모습이라 언제나 거울처럼(좌우 뒤집어) 읽음 — 내 왼손 = 캐릭터 왼손
// 모든 거리는 어깨 폭 단위로 재서 아이·어른, 가까이·멀리 서도 같은 기준 (점수·판정은 넉넉하게)
export const TUNE = {
  handHold: 0.35,          // 손을 이만큼(초) 들고 있으면 인정
  walkOn: 0.9,             // 팔 흔들기로 보는 손목 속도 (어깨폭/초)
  walkFull: 3.2,           // 이 정도면 가장 빠른 걸음
  moveBad: 1.9,            // 빨간불에 이보다 크게 움직이면 '움직였다'
  moveBadHold: 0.45,
  yaw: 0.13, yawKid: 0.08, // 고개 돌림: 코가 귀 가운데에서 벗어난 정도 (어깨폭 단위)
  gone: 1.6,               // 이만큼 안 보이면 자리 비움 (그 사람은 안 기다림)
};
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export class Judge {
  constructor() { this.players = []; this._at = 0; }
  reset() { this.players = []; this._at = 0; }

  get active() { return this.players.filter((p) => !p.gone); }

  // cam: Camera. 새 결과가 들어왔을 때만 계산
  update(cam, now, kid) {
    for (const p of this.players) p.gone = now - p.seen > TUNE.gone * 1000;
    if (!cam.peopleAt || cam.peopleAt === this._at) return;
    const dt = clamp((cam.peopleAt - this._at) / 1000, 0.015, 0.25);
    this._at = cam.peopleAt;
    const A = cam.aspect;
    const bodies = cam.people.map((lm) => {
      const P = (i) => ({ x: (1 - lm[i * 3]) * A, y: lm[i * 3 + 1], v: lm[i * 3 + 2] });
      const L = P(11), R = P(12);
      if (L.v < 0.4 || R.v < 0.4) return null;
      const hip = (P(23).y + P(24).y) / 2, cy = (L.y + R.y) / 2;
      // 옆으로 서면 어깨 폭이 0에 가까워져서, 몸통 길이로도 재서 큰 쪽을 씀
      const sw = Math.max(Math.hypot(L.x - R.x, L.y - R.y), Math.abs(hip - cy) * 0.55, 0.02);
      return { P, L, R, sw, cx: (L.x + R.x) / 2, cy };
    }).filter(Boolean).sort((a, b) => b.sw - a.sw).slice(0, 4);

    // 같은 사람 따라가기: 가까운 것끼리 짝짓기
    const pairs = [];
    bodies.forEach((b, i) => this.players.forEach((p, j) => pairs.push([Math.abs(b.cx - p.cx) / b.sw, i, j])));
    pairs.sort((a, b) => a[0] - b[0]);
    const ub = new Set(), up = new Set();
    for (const [d, i, j] of pairs) {
      if (ub.has(i) || up.has(j) || d > (this.players[j].gone ? 6 : 2.6)) continue;
      ub.add(i); up.add(j); this._read(this.players[j], bodies[i], dt, now, kid);
    }
    bodies.forEach((b, i) => {
      if (ub.has(i)) return;
      // 새 사람: 빈 자리가 있으면 물려받고, 없으면 넷까지 새로
      let p = this.players.find((q) => q.gone && !up.has(this.players.indexOf(q)));
      if (!p) { if (this.players.length >= 4) return; p = newPlayer(this.players.length); this.players.push(p); }
      Object.assign(p, newPlayer(p.id)); this._read(p, b, dt, now, kid);
    });
  }

  _read(p, b, dt, now, kid) {
    const { P, L, R, sw } = b;
    p.seen = now; p.gone = false; p.cx = b.cx; p.age += dt;
    const nose = P(0);
    // 팔: 화면 왼쪽 팔(arms[0])·오른쪽 팔(arms[1]) — 뒷모습 캐릭터와 같은 쪽
    // 속도는 0.1초 넘게 모아서 잼 → 카메라가 빠르든 느리든 같은 값, 가만히 있을 때의 떨림은 작게
    p.gapT += dt; const meas = p.gapT >= 0.1;
    let speed = 0, up = false;
    const sides = [[L, P(13), P(15)], [R, P(14), P(16)]].sort((a, c) => a[0].x - c[0].x);
    sides.forEach(([s, e, w], i) => {
      const arm = p.arms[i];
      const end = w.v > 0.35 ? w : e.v > 0.35 ? { x: e.x * 2 - s.x, y: e.y * 2 - s.y } : null;
      if (!end) { arm.has = false; arm.rx = null; return; }
      const nx = (end.x - s.x) / sw, ny = (end.y - s.y) / sw;
      const isUp = w.v > 0.35 ? w.y < (kid ? s.y - sw * 0.15 : Math.min(nose.y, s.y - sw * 0.35)) : e.y < s.y - sw * 0.2;
      if (meas) {
        if (arm.has && arm.rx != null) { const d = Math.hypot(nx - arm.rx, ny - arm.ry) - 0.035; if (d > 0) speed += Math.min(d / p.gapT, 12); }
        arm.rx = nx; arm.ry = ny;
      }
      arm.x = nx; arm.y = ny; arm.has = true; arm.up = isUp;
      arm.ang = Math.atan2(nx, ny);                             // 0 = 아래로, ±π = 위로
      if (isUp) up = true;
    });
    if (meas) { p.energy += (speed - p.energy) * (1 - Math.exp(-p.gapT * 5)); p.gapT = 0; }
    p.upT = up ? p.upT + dt : Math.max(0, p.upT - dt * 2);
    p.up = p.upT > TUNE.handHold;
    p.upNow = up;
    p.walk = p.energy < TUNE.walkOn * (kid ? 0.6 : 1) ? 0 : clamp(p.energy / (TUNE.walkFull * (kid ? 0.6 : 1)), 0.35, 1);
    p.badT = p.energy > TUNE.moveBad * (kid ? 1.5 : 1) ? p.badT + dt : 0;
    p.moving = p.badT > TUNE.moveBadHold;
    // 고개: 평소 방향을 천천히 익혀 두고, 거기서 얼마나 벗어났는지
    const e1 = P(7), e2 = P(8);
    if (nose.v > 0.3) {
      const raw = (nose.x - (e1.x + e2.x) / 2) / sw;
      if (p.base == null) p.base = raw;
      if (!p.lockBase) p.base += (raw - p.base) * Math.min(1, dt * 1.2);
      p.yaw += (raw - p.base - p.yaw) * (1 - Math.exp(-dt * 12));
    }
    const th = kid ? TUNE.yawKid : TUNE.yaw;
    p.look = p.yaw < -th ? -1 : p.yaw > th ? 1 : 0;
  }
}

function newPlayer(id) {
  return { id, cx: 0, seen: 0, gone: false, age: 0, arms: [{ x: 0, y: 1, ang: 0, has: false, up: false }, { x: 0, y: 1, ang: 0, has: false, up: false }],
    energy: 0, gapT: 0, upT: 0, up: false, upNow: false, walk: 0, badT: 0, moving: false, yaw: 0, base: null, look: 0, lockBase: false };
}
