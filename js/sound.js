// 발음(기기 음성), 효과음, 직접 만든 댄스곡
let voice = null, AC = null; const has = 'speechSynthesis' in window;
function pick() { const v = speechSynthesis.getVoices().filter(x => /^en[-_]/i.test(x.lang)), us = v.filter(x => /en[-_]US/i.test(x.lang)); voice = [/natural|premium|enhanced/i, /samantha|ava|allison|google us|aria|jenny/i].map(r => us.find(x => r.test(x.name))).find(Boolean) || us[0] || v[0] || null; }
if (has) { pick(); speechSynthesis.addEventListener && speechSynthesis.addEventListener('voiceschanged', pick); }
export function speak(text, rate = .9) { if (!has) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = 'en-US'; u.rate = rate; if (voice) u.voice = voice; speechSynthesis.speak(u); }
export const hush = () => { if (has) speechSynthesis.cancel(); };
function audio() { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; if (!AC) AC = new C(); if (AC.state === 'suspended') AC.resume(); return AC; }
function tone(f, at, len, vol, type, out) { const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + .012); g.gain.exponentialRampToValueAtTime(.001, at + len); o.connect(g).connect(out); o.start(at); o.stop(at + len + .02); }
export function chime(notes, gap = .08) { const a = audio(); if (a) notes.forEach((f, i) => tone(f, a.currentTime + .02 + i * gap, .45, .08, 'triangle', a.destination)); }
// 112bpm, 4마디 진행을 되풀이한다. stop()으로 멈춘다
export function song() {
  const a = audio(); if (!a) return null; const bpm = 112, b = 60 / bpm, out = a.createGain(), f = n => 220 * Math.pow(2, n / 12); out.gain.value = .75; out.connect(a.destination);
  const noise = a.createBuffer(1, a.sampleRate * .2, a.sampleRate), d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const hit = (at, len, vol, hz) => { const s = a.createBufferSource(), h = a.createBiquadFilter(), g = a.createGain(); s.buffer = noise; h.type = 'highpass'; h.frequency.value = hz; g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.001, at + len); s.connect(h).connect(g).connect(out); s.start(at); s.stop(at + len); };
  const kick = at => { const o = a.createOscillator(), g = a.createGain(); o.frequency.setValueAtTime(140, at); o.frequency.exponentialRampToValueAtTime(42, at + .13); g.gain.setValueAtTime(.42, at); g.gain.exponentialRampToValueAtTime(.001, at + .2); o.connect(g).connect(out); o.start(at); o.stop(at + .22); };
  const CH = [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]], ME = [[12, 0, 15, 0, 14, 12, 0, 10], [12, 0, 8, 0, 10, 12, 0, 0], [15, 0, 15, 17, 0, 15, 14, 0], [14, 0, 12, 0, 10, 0, 14, 0]]; let k = 0, t = a.currentTime + .1;
  const fillIn = () => { while (t < a.currentTime + .5) { const bar = (k >> 3) % 4, s = k % 8; if (s % 2 === 0) kick(t); else hit(t, .05, .09, 8000); if (s === 2 || s === 6) hit(t, .14, .16, 1800); if (s % 2) CH[bar].forEach(n => tone(f(n), t, b * .4, .045, 'sawtooth', out)); if (s === 0 || s === 3 || s === 6) tone(f(CH[bar][0] - 24), t, b * .5, .17, 'triangle', out); if ((k >> 5) % 2 && ME[bar][s]) tone(f(ME[bar][s]), t, b * .5, .075, 'square', out); t += b / 2; k++; } }; fillIn(); const iv = setInterval(fillIn, 120);
  return { bps: bpm / 60, stop() { clearInterval(iv); out.gain.linearRampToValueAtTime(0, a.currentTime + .1); setTimeout(() => out.disconnect(), 300); } };
}
