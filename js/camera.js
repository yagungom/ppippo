// 카메라 + 몸 인식. 사람마다 관절 33개(0~1 비율)와 방을 지우고 오려 낸 사람 그림(cutout)을 넘겨줌
// 개인정보: 카메라 영상은 이 기기의 메모리 안에서만 처리되고, 저장·전송되지 않습니다.
import { Cutout } from './cutout.js';

const abs = (p) => new URL(p, document.baseURI).href;
const CFG = {
  bundleUrl: abs('vendor/mediapipe/vision_bundle.mjs'),
  wasmBase: abs('vendor/mediapipe/wasm'),
  model: abs('models/pose_landmarker_lite.task'),
  maxPeople: 4,
};
const FW = 640;  // 인식에 보내는 그림의 긴 쪽
const SHOW = 640; // 작은 거울에 보여 줄 사람 그림의 긴 쪽

export class Camera {
  constructor({ onStatus } = {}) {
    this.onStatus = onStatus || (() => {});
    this.video = document.createElement('video');
    this.video.muted = true; this.video.playsInline = true; this.video.setAttribute('playsinline', '');
    this.people = [];       // 최근 결과: Float32Array(99) 목록
    this.peopleAt = 0;      // 결과가 들어온 시각
    this.cutout = new Cutout();
    this.fps = 0;
    this.on = false; this.ready = false;
    this.facing = localStorage.getItem('ppippo.facing') || 'user';
    this.fake = new URLSearchParams(location.search).has('fake');
  }

  get mirror() { return this.facing === 'user'; }
  get aspect() { return this.fake ? 16 / 9 : (this.video.videoWidth / this.video.videoHeight) || 16 / 9; }

  async start() {
    if (this.on) return;
    this.on = true;
    if (this.fake) { this.ready = true; this._fakeLoop(); return; }
    this.onStatus('카메라 켜는 중…');
    if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error('no camera'), { name: 'NotFoundError' });
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: this.facing, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } },
    });
    this.video.srcObject = this.stream;
    await this.video.play().catch(() => {});
    if (!this.worker) await this._initWorker();
    this.ready = true;
    this.onStatus('');
    this._loop();
  }

  _initWorker() {
    return new Promise((resolve, reject) => {
      // 보통(classic) 워커: MediaPipe 가 안에서 importScripts 를 써서 module 워커에서는 안 돌아요
      this.worker = new Worker(new URL('./pose-worker.js', import.meta.url));
      this.busy = false;
      this.worker.onmessage = (e) => {
        const m = e.data;
        if (m.type === 'progress') this.onStatus(m.msg);
        else if (m.type === 'ready') resolve();
        else if (m.type === 'error') { this.worker.terminate(); this.worker = null; reject(new Error(m.message)); }
        else if (m.type === 'result') {
          this.busy = false;
          const now = performance.now();
          if (this.peopleAt) this.fps = this.fps * 0.85 + (1000 / Math.max(1, now - this.peopleAt)) * 0.15;
          if (!this.on) { m.mask?.close(); return; } // 끈 뒤에 늦게 온 결과
          this.people = m.people; this.peopleAt = now;
          this.cutout.apply(m.mask);
        }
      };
      this.worker.onerror = (e) => reject(e);
      this.worker.postMessage({ type: 'init', cfg: CFG });
    });
  }

  async _loop() {
    if (!this.on) return;
    const v = this.video;
    if (!this.busy && this.worker && v.readyState >= 2 && v.videoWidth) {
      this.busy = true;
      try {
        const vw = v.videoWidth, vh = v.videoHeight, long = Math.max(vw, vh), k = Math.min(1, SHOW / long), q = Math.min(1, FW / long);
        const frame = this.cutout.hold(Math.round(vw * k), Math.round(vh * k), (c, w, h) => c.drawImage(v, 0, 0, w, h));
        const bitmap = await createImageBitmap(frame, { resizeWidth: Math.round(vw * q), resizeHeight: Math.round(vh * q), resizeQuality: 'low' });
        this.worker.postMessage({ type: 'frame', bitmap, t: performance.now() }, [bitmap]);
      } catch { this.busy = false; }
    }
    if (this.on) (v.requestVideoFrameCallback ? v.requestVideoFrameCallback(() => this._loop()) : setTimeout(() => this._loop(), 30));
  }

  stop() {
    this.on = false; this.ready = false;
    clearInterval(this._fakeTimer);
    if (this.stream) { this.stream.getTracks().forEach((t) => t.stop()); this.stream = null; }
    this.video.srcObject = null;
    this.people = []; this.cutout.clear();
  }

  async flip() {
    this.facing = this.facing === 'user' ? 'environment' : 'user';
    localStorage.setItem('ppippo.facing', this.facing);
    if (this.on && !this.fake) { this.stop(); await this.start(); }
  }

  // 시험용(?fake=사람 수): 카메라 없이 게임이 시키는 대로(hint) 움직이는 가짜 사람. ?fake=2&bad 는 빨간불에도 팔을 흔듦
  _fakeLoop() {
    const q = new URLSearchParams(location.search), n = Math.min(4, Math.max(1, +q.get('fake') || 1)), bad = q.has('bad');
    const state = Array.from({ length: n }, () => ({ k: 'still', at: 0, next: 'still' }));
    this._fakeTimer = setInterval(() => {
      const now = performance.now(), t = now / 1000;
      this.people = state.map((s, i) => {
        const want = bad && this.hint === 'still' ? 'walk' : this.hint || 'still';
        if (want !== s.next) { s.next = want; s.at = now + 500 + i * 250; }
        if (now > s.at) s.k = s.next;
        const cx = (i + 1) / (n + 1), a = new Float32Array(99);
        const set = (j, x, y) => { a[j * 3] = x + Math.sin(t * 9 + j) * 0.0008; a[j * 3 + 1] = y; a[j * 3 + 2] = 0.99; };
        // 앞을 보는 카메라: 사람의 왼쪽 = 원본 화면 오른쪽 (거울로 뒤집으면 왼쪽)
        const look = s.k === 'left' ? 0.02 : s.k === 'right' ? -0.02 : 0;
        set(0, cx + look, 0.3); set(7, cx + 0.02, 0.3); set(8, cx - 0.02, 0.3);
        set(11, cx + 0.05, 0.42); set(12, cx - 0.05, 0.42); set(23, cx + 0.035, 0.72); set(24, cx - 0.035, 0.72);
        const sw = s.k === 'walk' ? Math.sin(t * 7 + i) * 0.09 : 0;
        const up = s.k === 'raise' || s.k === 'left' || s.k === 'right';
        set(13, cx + 0.065, 0.54); set(15, cx + 0.07, 0.62 + sw);
        set(14, cx - 0.065, up ? 0.3 : 0.54); set(16, cx - 0.07, up ? 0.16 : 0.62 - sw);
        return a;
      });
      this.peopleAt = now; this.fps = 30;
    }, 33);
  }
}
