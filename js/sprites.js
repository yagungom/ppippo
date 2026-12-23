// 그림 파일 불러오기 — GPT(ChatGPT·Codex)가 그려 넣은 그림이 있으면 쓰고, 없으면 코드 그림(draw.js)을 씀
//  · 무엇을 어디에 그리는지: docs/PROMPTS.md
//  · 시트(3칸 × 2줄)는 칸마다 그림이 있는 곳만 잘라 씀. 흰 배경이면 가장자리 흰색을 자동으로 지움
//  · .webp 를 먼저 찾고 없으면 .png. 일부만 넣어도 되고, 없는 그림은 코드 그림
export const BG_KEYS = ['alley', 'market', 'hospital', 'school', 'fire', 'playground'];
export const SHEETS = ['cars', 'trucks', 'guard', 'rabbit', 'bear', 'cat', 'dog', 'props'];
// sky: 구름·해·달 조각 (day-0~2, day-orb, rain-0~2, night-0~2, night-orb)와 장소별 빈 하늘(alley …). bg 는 하늘을 뺀 건물만. skyTop: 배경 그림 맨 위 하늘색
export const ART = { bg: {}, sheet: {}, sky: {}, skyTop: {} };

function loadImg(base) {
  return new Promise((resolve) => {
    const exts = ['webp', 'png'];
    const next = () => {
      const ext = exts.shift();
      if (!ext) { resolve(null); return; }
      const img = new Image();
      img.onload = () => resolve(img); img.onerror = next; img.src = `${base}.${ext}`;
    };
    next();
  });
}

// 흰 배경 → 가장자리에서 이어진 흰색만 투명하게 (캐릭터 안의 흰색은 그대로)
function clearWhiteBg(cv) {
  const { width: w, height: h } = cv, c = cv.getContext('2d', { willReadFrequently: true });
  const im = c.getImageData(0, 0, w, h), d = im.data;
  let clear = 0, n = 0;
  for (let x = 0; x < w; x += 7) for (const y of [0, h - 1]) { n++; if (d[(y * w + x) * 4 + 3] < 20) clear++; }
  if (clear / n > 0.5) return;
  const white = (i) => d[i + 3] > 0 && Math.min(d[i], d[i + 1], d[i + 2]) > 222 && Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]) < 26;
  const seen = new Uint8Array(w * h), stack = [];
  const push = (x, y) => { const p = y * w + x; if (!seen[p] && white(p * 4)) { seen[p] = 1; stack.push(p); } };
  for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); }
  for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y); }
  while (stack.length) {
    const p = stack.pop(), x = p % w, y = (p / w) | 0;
    d[p * 4 + 3] = 0;
    if (x > 0) push(x - 1, y); if (x < w - 1) push(x + 1, y); if (y > 0) push(x, y - 1); if (y < h - 1) push(x, y + 1);
  }
  c.putImageData(im, 0, 0);
}

function slice(img) {
  const cv = document.createElement('canvas'); cv.width = img.naturalWidth; cv.height = img.naturalHeight;
  const c = cv.getContext('2d', { willReadFrequently: true });
  c.drawImage(img, 0, 0); clearWhiteBg(cv);
  const W = cv.width, H = cv.height, cw = Math.floor(W / 3), ch = Math.floor(H / 2), d = c.getImageData(0, 0, W, H).data, out = [];
  for (let r = 0; r < 2; r++) for (let k = 0; k < 3; k++) {
    let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
    for (let y = r * ch; y < (r + 1) * ch; y++) for (let x = k * cw; x < (k + 1) * cw; x++) {
      if (d[(y * W + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    if (x1 < 0) { out.push(null); continue; }
    const w = x1 - x0 + 1, h = y1 - y0 + 1, o = document.createElement('canvas');
    o.width = w; o.height = h; o.getContext('2d').drawImage(cv, x0, y0, w, h, 0, 0, w, h);
    out.push({ cv: o, w, h, ax: (k + 0.5) * cw - x0 });   // ax: 칸 가운데(발 가운데)가 잘라 낸 그림의 어디인지
  }
  return out;
}

function topColor(img) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1;
  const c = cv.getContext('2d'); c.drawImage(img, 0, 0, img.naturalWidth, 8, 0, 0, 1, 1);
  const d = c.getImageData(0, 0, 1, 1).data; return `rgb(${d[0]},${d[1]},${d[2]})`;
}

// 저장소에 올라온 그림만 부름 (assets/art.json 목록. 없는 파일을 찾느라 404 를 내지 않게)
export async function loadArt() {
  let list = [];
  try { const r = await fetch('assets/art.json', { cache: 'no-cache' }); if (r.ok) list = await r.json(); } catch { return; }
  await Promise.all(list.map(async (p) => {
    const key = p.split('/').pop(), img = await loadImg(`assets/${p}`);
    if (!img) return;
    if (p.startsWith('bg/')) { ART.bg[key] = img; } else if (p.startsWith('sky/')) { ART.sky[key] = img; if (BG_KEYS.includes(key)) ART.skyTop[key] = topColor(img); } else ART.sheet[key] = slice(img);
  }));
}
