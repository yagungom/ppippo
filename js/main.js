// 삐뽀! 신호등 건너기 — 화면 흐름 (첫 화면 → 고르기 → 카메라 준비 → 건너기 → 결과)
import { Game } from './game.js';
import { Camera } from './camera.js';
import { unlockAudio, sound, sfx } from './audio.js';
import { voice } from './voice.js';
import * as fs from './fullscreen.js';
import { wantsPractice, askPractice } from './coach.js';
import { startLearn, KEY as LEARN } from './learn.js';
import { loadArt } from './sprites.js';
import { STAMPS, stamp, shoe } from './draw.js';

const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const store = {
  get(k, d) { try { const v = localStorage.getItem(`ppippo.${k}`); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(`ppippo.${k}`, JSON.stringify(v)); } catch { /* noop */ } },
};
const camera = new Camera({ onStatus: (t) => t && lobbyMsg(t) });
const game = new Game($('#game'), { camera, onEvent });
game.showVideo = store.get('video', true);
if (camera.fake || new URLSearchParams(location.search).has('debug')) window.__g = game;   // 시험용

let screen = 'title', back = 'title', mode = 'camera';
let kid = store.get('kid', false), count = store.get('count', 1);

function show(name) {
  for (const s of $$('.screen')) s.classList.toggle('on', s.id === `scr-${name}`);
  screen = name; document.body.dataset.screen = name;
}
function toTitle() {
  game.guide?.close(); game.guide = null;
  camera.stop(); game.stop(); game.title(); show('title'); wakeOff();
  const b = store.get('best', null);
  $('#best-line').textContent = b ? `지금까지 최고 도장 ${b.n}개` : '';
}
addEventListener('pointerdown', () => { unlockAudio(); voice.unlock(); }, { capture: true });

$('#btn-cam').addEventListener('click', () => { mode = 'camera'; renderSetup(); show('setup'); });
$('#btn-phone').addEventListener('click', () => { mode = 'touch'; renderSetup(); show('setup'); });
$('#btn-help').addEventListener('click', () => { back = screen; show('help'); });
$('#btn-settings').addEventListener('click', () => { back = screen; renderSettings(); show('settings'); });
$('#btn-practice').addEventListener('click', () => { askPractice(); toTitle(); toast('카메라나 폰을 고르면 첫 건널목에서 같이 해 봐요'); });
for (const b of $$('[data-close]')) b.addEventListener('click', () => show(back));
for (const b of $$('[data-back]')) b.addEventListener('click', () => show('title'));

function renderSetup() {
  const cam = mode === 'camera';
  $('#setup-title').textContent = cam ? '얼마나 쉽게 할까?' : '누구랑 건널까?';
  $('#count-row').hidden = cam; $('#privacy').hidden = !cam;
  $('#btn-go').textContent = cam ? '카메라 켜기' : '출발!';
  for (const b of $$('#kid-row .seg-btn')) b.setAttribute('aria-checked', String((b.dataset.kid === '1') === kid));
  for (const b of $$('#count-row .seg-btn')) b.setAttribute('aria-checked', String(+b.dataset.n === count));
}
for (const b of $$('#kid-row .seg-btn')) b.addEventListener('click', () => { kid = b.dataset.kid === '1'; store.set('kid', kid); renderSetup(); });
for (const b of $$('#count-row .seg-btn')) b.addEventListener('click', () => { count = +b.dataset.n; store.set('count', count); renderSetup(); });

$('#btn-go').addEventListener('click', () => (mode === 'camera' ? openCamera() : play()));
async function openCamera() {
  show('lobby'); game.lobby(kid); lobbyMsg('카메라 켜는 중…');
  try {
    if (!camera.on) await camera.start();
    if (screen !== 'lobby') return;
    lobbyMsg('모두 손을 번쩍 들면 출발!'); voice.say('ready');
  } catch (e) {
    console.warn(e);
    const denied = e?.name === 'NotAllowedError' || e?.name === 'SecurityError';
    camera.stop(); game.title(); show('setup');
    toast(denied ? '카메라 사용을 허락해 주세요. 주소창 옆 자물쇠에서 바꿀 수 있어요.' : '카메라를 켤 수 없어요. 폰으로 해 볼까요?', 5000);
  }
}
function lobbyMsg(t) { $('#lobby-msg').textContent = t; }
$('#btn-lobby-back').addEventListener('click', () => { camera.stop(); game.stop(); game.title(); renderSetup(); show('setup'); });
$('#btn-lobby-go').addEventListener('click', () => { if (camera.ready) play(); });
$('#btn-flip').addEventListener('click', () => camera.flip().catch(() => toast('카메라를 바꿀 수 없어요')));

function play() {
  show('play'); game.start({ input: mode, kidMode: kid, count }); wakeOn();
  // 처음이면 첫 건널목에서 어린이·손가락 그림이 같이 해 보여 줌 (카메라와 폰은 따로)
  game.guide?.close(); game.guide = wantsPractice(LEARN, mode) ? startLearn(game, { host: $('#ui'), input: mode }) : null;
}

// ───────── 폰 버튼 ─────────
let pad = '';
function setPad(p) {
  pad = p;
  for (const d of $$('.pad')) d.hidden = d.dataset.pad !== p;
  for (const b of $$('.pad-btn')) b.classList.remove('hint', 'down');
}
for (const b of $$('.pad-btn')) {
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.classList.add('down'); b.classList.remove('hint'); game.press(b.dataset.k); });
  for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => b.classList.remove('down'));
}
for (const c of $$('canvas[data-stamp]')) stamp(c.getContext('2d'), +c.dataset.stamp, 80, 80, 78);
for (const c of $$('canvas[data-shoe]')) shoe(c.getContext('2d'), +c.dataset.shoe);
// 2초쯤 헤매면 눌러야 할 버튼이 콩닥콩닥
setInterval(() => {
  if (!pad || screen !== 'play') return;
  const ph = game.phase, slow = game.pt > (kid ? 1.4 : 2.6);
  const want = !slow ? '' : ph === 'raise' ? 'go' : ['red', 'blink', 'siren'].includes(ph) ? (game.pressed ? '' : 'stop') : ph === 'look' ? (game.sub ? '' : game.dir ? 'right' : 'left') : ph === 'walk' && game.idle > 1.5 ? (game.foot === 0 ? 'footR' : 'footL') : ph === 'five' ? 'five' : '';
  for (const b of $$('.pad-btn')) b.classList.toggle('hint', b.dataset.k === want);
}, 250);
// 컴퓨터: 왼쪽·오른쪽 화살표 키로도
addEventListener('keydown', (e) => {
  if (screen !== 'play' || e.repeat) return;
  const i = e.key === 'ArrowLeft' ? 0 : e.key === 'ArrowRight' || e.key === ' ' ? 1 : -1;
  const b = i >= 0 && ($$(`.pad[data-pad="${pad}"] .pad-btn`)[i] || $(`.pad[data-pad="${pad}"] .pad-btn`));
  if (b) { e.preventDefault(); game.press(b.dataset.k); }
});

$('#btn-pause').addEventListener('click', () => { game.pause(true); show('pause'); });
$('#btn-resume').addEventListener('click', () => { game.pause(false); show('play'); });
$('#btn-quit').addEventListener('click', () => { game.pause(false); toTitle(); });

function onEvent(type, d) {
  if (type === 'pad') setPad(d.pad);
  else if (type === 'raise' && screen === 'lobby') play();
  else if (type === 'over') finish(d);
}
function finish(st) {
  const best = store.get('best', null), top = !best || st.stamps > best.n;
  if (top) store.set('best', { n: st.stamps });
  $('#r-stamps').textContent = String(st.stamps); $('#r-total').textContent = ` / ${st.total}`;
  $('#r-msg').textContent = st.stamps === st.total ? '하나도 안 빠졌어요. 안전왕 가족!' : top && best ? '새 기록이에요!' : '차근차근 잘 건넜어요!';
  $('#r-stats').replaceChildren(...STAMPS.map((s, i) => {
    const d = document.createElement('div'), c = document.createElement('canvas'), k = document.createElement('span'), v = document.createElement('span');
    c.width = c.height = 120; stamp(c.getContext('2d'), i, 60, 60, 58);
    k.className = 'k'; k.textContent = s.name; v.className = 'v'; v.textContent = `${st.by[i]} / ${st.places}`;
    d.append(c, k, v); return d;
  }));
  show('result'); setPad(''); wakeOff(); if (top) sfx.cheer();
}
$('#btn-again').addEventListener('click', () => { voice.say('again'); if (mode === 'camera') openCamera(); else play(); });
$('#btn-home').addEventListener('click', toTitle);

function renderSettings() { $('#set-video').checked = game.showVideo; $('#set-sound').checked = sound.on; $('#set-voice').checked = voice.on; }
$('#set-video').addEventListener('change', (e) => { game.showVideo = e.target.checked; store.set('video', game.showVideo); });
$('#set-sound').addEventListener('change', (e) => { sound.on = e.target.checked; store.set('sound', sound.on ? 1 : 0); });
$('#set-voice').addEventListener('change', (e) => { voice.on = e.target.checked; store.set('voice', voice.on ? 1 : 0); if (!voice.on) voice.stop(); });

const fsBtn = $('[data-fs]');
if (fs.isStandalone()) fsBtn.hidden = true;
fsBtn.addEventListener('click', async () => {
  if (fs.supported()) { await fs.toggle(); return; }
  const g = fs.guide(); toast(g.steps.length ? `${g.title} ${g.steps.join(' → ')}` : g.note, 6000);
});
let wake = null;
async function wakeOn() { try { wake = await navigator.wakeLock?.request('screen'); } catch { wake = null; } }
function wakeOff() { try { wake?.release(); } catch { /* noop */ } wake = null; }
document.addEventListener('visibilitychange', () => { if (document.hidden && screen === 'play') { game.pause(true); show('pause'); } });

let toastTimer = 0;
function toast(t, ms = 3500) { const el = $('#toast'); el.textContent = t; el.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; }, ms); }

document.fonts?.load('900 40px Pretendard', '가').catch(() => {});
toTitle();
loadArt();
