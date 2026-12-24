// 목소리: assets/voice/<id>.mp3 가 있으면 그 녹음을, 없으면 기기 음성(Web Speech)으로 읽어요.
// 새 말이 나오면 앞말은 바로 끊어요 (신호가 바뀌었는데 옛날 말이 남으면 헷갈려서)
import { LINES } from './lines.js';
import { playFile } from './audio.js';

const synth = 'speechSynthesis' in window ? window.speechSynthesis : null;
let have = new Set(), koVoice = null, current = null;
fetch('assets/voice/index.json').then((r) => (r.ok ? r.json() : {})).then((j) => { have = new Set(j.files || []); }).catch(() => {});
function pick() {
  const ko = (synth?.getVoices() || []).filter((v) => /^ko/i.test(v.lang)).sort((a, b) => b.localService - a.localService);
  koVoice = ko[0] || null;
}
if (synth) { pick(); synth.addEventListener?.('voiceschanged', pick); }

export const voice = {
  on: localStorage.getItem('ppippo.voice') !== '0',
  async say(id) {
    const text = LINES[id];
    if (!this.on || !text) return;
    this.stop();
    const token = current = {};
    if (have.has(id)) {
      const h = await playFile(`assets/voice/${id}.mp3?v=2`, 1); // v: 녹음을 새로 바꾸면 숫자를 올리기 (브라우저가 옛 소리를 최대 일주일 기억하므로)
      if (current !== token) { h?.stop(); return; }
      if (h) { token.h = h; return; }
    }
    if (!synth) return;
    try {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'ko-KR'; if (koVoice) u.voice = koVoice;
      u.rate = 1; u.pitch = 1.15;
      synth.speak(u); synth.resume?.();
    } catch { /* 음성이 없으면 화면 글자로 진행 */ }
  },
  stop() { current?.h?.stop(); current = null; try { synth?.cancel(); } catch { /* noop */ } },
  unlock() {
    if (!synth || this._un) return;
    this._un = true;
    try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; synth.speak(u); } catch { /* noop */ }
  },
};
