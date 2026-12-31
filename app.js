import { writeLetter } from './pen.js';
import { gold, food, emblem, duel, tilt } from './cards.js';

const $ = s => document.querySelector(s);
const h = (t, c, html) => { const e = document.createElement(t); if (c) e.className = c; if (html != null) e.innerHTML = html; return e; };
const card = $('#card'), face = $('#face'), over = $('#over'), full = $('#full'), hint = $('#hint'), nav = $('#nav'), next = $('#next'), prev = $('#prev'), bk = $('#bk'), pop = $('#pop'), live = $('#live');
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const anim = (el, kf, o) => { const a = el.animate(kf, { fill: 'both', ...o }); return Promise.race([a.finished.catch(() => {}), sleep((o.duration || 0) + (o.delay || 0) + 120)]).then(() => a); };

/* ---------- the private vault: everything is decrypted here, in her browser ---------- */
let KEY, F, C; const cache = new Map(), U = {};
const b64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
async function bin(id) {
  const r = await fetch('d/' + id, id === 'index.bin' ? { cache: 'no-cache' } : {}); if (!r.ok) throw Error('HTTP ' + r.status);
  const b = await r.arrayBuffer(); return crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, KEY, b.slice(12));
}
function load(n) {
  if (!cache.has(n)) {
    const p = (async () => {
      const [id, type] = F[n], still = F[n + '_p'] && load(n + '_p').catch(() => {}), u = URL.createObjectURL(new Blob([await bin(id)], { type })); await still;
      if (type.startsWith('image')) { const i = new Image(); i.src = u; await i.decode().catch(() => {}); }
      return U[n] = u;
    })();
    cache.set(n, p); p.catch(() => cache.delete(n));
  }
  return cache.get(n);
}
const loadAll = l => Promise.all(l.map(load));
const preload = () => { const q = [...new Set(S.flatMap(s => s.need))]; for (let i = 0; i < 3; i++) (async () => { while (q.length) await load(q.shift()).catch(() => {}); })(); };   // the rest of the film, in order, while she watches

/* ---------- sound ---------- */
let AC, noise, soundOn = true, want = null; const tune = {};
function unlock() {
  if (AC) return;
  AC = new (window.AudioContext || window.webkitAudioContext)();
  noise = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  for (const n of ['groove', 'letter']) { const a = tune[n] = new Audio(U[n]); a.loop = true; a.volume = a.v = 0; a.muted = true; a.play().then(() => { if (want !== n) a.pause(); }).catch(() => {}); }
}
function music(n) {
  want = n;
  for (const k in tune) {
    const a = tune[k], to = k === n && soundOn ? .62 : 0; clearInterval(a.f);
    if (to) { a.muted = false; a.play().catch(() => {}); }                 // iPhones ignore .volume, so the level is tracked in a.v
    a.f = setInterval(() => { a.volume = a.v = Math.abs(to - a.v) < .05 ? to : a.v + Math.sign(to - a.v) * .04; if (a.v === to) { clearInterval(a.f); if (!to) a.pause(); } }, 40);
  }
}
function hiss(dur, f0, f1, g, q = 1, type = 'bandpass') {
  if (!AC || !soundOn) return; const t = AC.currentTime, s = AC.createBufferSource(), b = AC.createBiquadFilter(), v = AC.createGain();
  s.buffer = noise; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + dur);
  v.gain.setValueAtTime(.0001, t); v.gain.exponentialRampToValueAtTime(g, t + dur * .25); v.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(b).connect(v).connect(AC.destination); s.start(t, Math.random()); s.stop(t + dur);
}
function tone(f0, f1, dur, g, type = 'sine', wait = 0) {
  if (!AC || !soundOn) return; const t = AC.currentTime + wait, o = AC.createOscillator(), v = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(v).connect(AC.destination); o.start(t); o.stop(t + dur);
}
const sfx = {
  whoosh: () => hiss(.42, 300, 2600, .16), tick: () => tone(900, 600, .06, .06, 'triangle'), snap: () => { hiss(.09, 2600, 900, .5); tone(260, 90, .1, .3, 'square'); }, shutter: () => { hiss(.05, 4200, 3000, .35); setTimeout(() => hiss(.06, 3000, 2000, .3), 70); },
  crack: () => { hiss(.12, 1800, 500, .6, .7); tone(150, 50, .16, .35); }, rise: () => { hiss(1.9, 180, 5200, .3, .8); tone(70, 420, 1.9, .16, 'sawtooth'); }, chime: () => [659, 784, 988, 1319].forEach((f, i) => tone(f, f, .9, .09, 'sine', i * .09)), boom: () => { hiss(.9, 900, 90, .22, .5, 'lowpass'); tone(90, 38, .5, .22); },
  pen: v => { if (Math.random() < .5) hiss(.05 + Math.random() * .05, 3200 + Math.random() * 1500, 2600, .012 + v * .02, 2); }
};
const ICON = { on: '<svg viewBox="0 0 24 24"><path d="M9 18V6l11-2v12"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>', off: '<svg viewBox="0 0 24 24"><path d="M9 18V6l11-2v12M3 3l18 18"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>', play: '<svg viewBox="0 0 10 12"><path d="M0 0l10 6-10 6z"/></svg>', phone: '<svg viewBox="0 0 24 24"><path d="M6.6 10.8a15 15 0 006.6 6.6l2.2-2.2a1 1 0 011-.25 11.4 11.4 0 003.6.6 1 1 0 011 1V20a1 1 0 01-1 1A17 17 0 013 4a1 1 0 011-1h3.500a1 1 0 011 1 11.400 11.400 0 00.6 3.600 1 1 0 01-.25 1z"/></svg>' };
const snd = $('#snd'); snd.innerHTML = ICON.on;
snd.onclick = () => { soundOn = !soundOn; snd.innerHTML = soundOn ? ICON.on : ICON.off; snd.setAttribute('aria-label', soundOn ? 'Turn sound off' : 'Turn sound on'); snd.setAttribute('aria-pressed', soundOn); document.querySelectorAll('video.loud').forEach(v => v.muted = !soundOn); if (!ducked) music(want); };
let ducked = false; const duck = b => { ducked = b; for (const k in tune) if (k === want) { clearInterval(tune[k].f); if (b) tune[k].pause(); else music(want); } };

/* ---------- light rays ---------- */
const rays = (() => {
  const cv = $('#rays'), gl = cv.getContext('webgl', { antialias: false, alpha: false }); const hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16) / 255);
  let cur = [hex('#c2264b'), hex('#5b0f26'), hex('#1a0510')], to = cur, burst = 0, T = 0, last = 0;
  if (!gl) return { set: c => { cv.style.background = `radial-gradient(${c.join(',')})`; }, burst() {} };
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
  const P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, 'attribute vec2 v;void main(){gl_Position=vec4(v,0.,1.);}'));
  gl.attachShader(P, sh(gl.FRAGMENT_SHADER, `precision highp float;uniform vec2 R;uniform float T,B;uniform vec3 a,b,c;
float H(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float N(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(H(i),H(i+vec2(1,0)),f.x),mix(H(i+vec2(0,1)),H(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 p=(gl_FragCoord.xy-.5*R)/min(R.x,R.y);p.y-=.02;float r=length(p);vec2 d=p/max(r,1e-4);float an=atan(p.y,p.x);
float n=N(d*4.+T*.12)*.6+N(d*12.-T*.1)*.4;float ray=smoothstep(.4,.85,n);float s=0.;
for(int i=0;i<3;i++){float fi=float(i),cnt=64.+fi*46.,k=an/6.28318*cnt,q=H(vec2(floor(k)+.5,fi*7.+3.)),w=abs(fract(k)-.5),z=fract(q*9.+T*(.1+.22*q)),pos=z*1.9,len=.12+.3*q;
s+=step(.5,q)*smoothstep(pos-len,pos,r)*step(r,pos)*smoothstep(.34,0.,w*(1.+r))*.7;}
float core=exp(-r*r*(4.6-2.4*B));vec3 col=mix(c,b,smoothstep(1.2,.12,r-ray*.26));col=mix(col,a,clamp(core*.92+ray*.2*smoothstep(1.,.2,r),0.,1.));
col+=mix(a,vec3(1.),.4)*s*(.5+B*.5)*smoothstep(.1,.35,r);col*=1.-.4*smoothstep(.7,1.5,r);col+=(H(gl_FragCoord.xy+fract(T))-.5)*.035;gl_FragColor=vec4(col,1.);}`));
  gl.linkProgram(P); gl.useProgram(P); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(P, 0, 'v'); gl.vertexAttribPointer(gl.getAttribLocation(P, 'v'), 2, gl.FLOAT, false, 0, 0);
  const u = n => gl.getUniformLocation(P, n), L = { R: u('R'), T: u('T'), B: u('B'), a: u('a'), b: u('b'), c: u('c') };
  const size = () => { const k = Math.min(devicePixelRatio, 1.5) * .8; cv.width = innerWidth * k; cv.height = innerHeight * k; gl.viewport(0, 0, cv.width, cv.height); }; addEventListener('resize', size); size();
  const draw = t => {
    requestAnimationFrame(draw); const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; if (full.classList.contains('solid')) return;
    burst *= Math.exp(-dt * 2.6); T += dt * (RM ? .15 : 1 + burst * 5); const k = 1 - Math.exp(-dt * 4.5); cur = cur.map((c, i) => c.map((x, j) => x + (to[i][j] - x) * k));
    gl.uniform2f(L.R, cv.width, cv.height); gl.uniform1f(L.T, T); gl.uniform1f(L.B, burst); ['a', 'b', 'c'].forEach((n, i) => gl.uniform3fv(L[n], cur[i])); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }; requestAnimationFrame(draw);
  return { set: c => to = c.map(hex), burst: () => burst = 1 };
})();

/* ---------- scene helpers ---------- */
let life = { off: [] };
const every = (ms, f) => { const i = setInterval(f, ms); life.off.push(() => clearInterval(i)); return i; };
const after = (ms, f) => { const i = setTimeout(f, ms); life.off.push(() => clearTimeout(i)); };
const loop = f => { let id; const t = n => { id = requestAnimationFrame(t); f(n); }; id = requestAnimationFrame(t); life.off.push(() => cancelAnimationFrame(id)); };
const ribbon = (t, y = 71, d = .9, c) => { const r = h('div', 'ribbon', `<span>${t}</span>`); r.style.setProperty('--y', y + '%'); r.style.setProperty('--d', d + 's'); if (c) r.style.setProperty('--rc', c); return r; };
const F_ = (bg, fg, html, cls = '') => { const e = h('div', 'f ' + cls, html); e.style.setProperty('--bg', bg); e.style.setProperty('--fg', fg); return e; };
const ph = (n, pos) => { const d = h('div', 'ph', `<img src="${U[n]}" alt="">`); if (pos) d.firstChild.style.objectPosition = pos; return d; };
// a phone may refuse to start a video (Low Power Mode, in-app browsers, some iOS versions): every video has a still picture, a second way to load, and a play button that shows whenever it is not moving
const still = v => v.paused || !!v.error || v.networkState === 3, pre = {};
const tape = n => { const v = h('video'), s = h('source'); s.src = U[n]; s.type = 'video/mp4'; v.n = n; if (U[n + '_p']) v.poster = U[n + '_p']; v.muted = true; v.setAttribute('muted', ''); v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto'; for (const t of ['play', 'playing', 'pause', 'ended', 'error']) v.addEventListener(t, () => v.sync?.()); s.onerror = () => v.sync?.(); v.append(s); return v; };
const vid = (n, o = {}) => { const v = (!o.loud && pre[n]) || tape(n); delete pre[n]; v.loop = o.loop ?? true; if (o.loud) { v.removeAttribute('muted'); v.muted = !soundOn; v.className = 'loud'; } life.off.push(() => { clearTimeout(v.w); v.sync = null; }); return v; };
const bless = s => s?.auto?.forEach(n => { if (!U[n] || pre[n]) return; const v = pre[n] = tape(n); v.play().catch(() => {}); v.pause(); });   // called inside her tap, so the phone lets it start by itself later
const mend = v => { const m = v.muted; v.replaceChildren(); v.src = U[v.n]; v.load(); v.muted = m; };
function run(v, again) {
  if (v.error || v.networkState === 3) mend(v); const t = v.currentTime; v.play().catch(() => {}).then(() => v.sync?.()); clearTimeout(v.w);
  v.w = setTimeout(() => { if (document.hidden || v.paused || v.ended || v.currentTime !== t) return; if (again) { v.pause(); return; } mend(v); run(v, 1); }, 2500); v.sync?.();
}
const pb = (v, box, tap) => { const b = h('button', 'playbig', ICON.play); b.setAttribute('aria-label', 'Play'); b.hidden = true; b.onclick = e => { e.stopPropagation(); tap ? tap() : run(v()); }; box.append(b); return b; };
const sprite = i => `background-image:url(${U.wall});background-position:${i % 9 / 8 * 100}% ${Math.floor(i / 9) / 8 * 100}%`;
function count(el, n, ms = 1500) { const t0 = performance.now(); if (RM) { el.textContent = n; return; } el.textContent = 0; let l = 0; loop(t => { const k = Math.min(1, (t - t0) / ms), v = Math.round(n * (1 - Math.pow(1 - k, 4))); if (v !== l) { el.textContent = v; l = v; if (k < .8) sfx.tick(); } }); after(ms + 80, () => el.textContent = n); }
async function popPhoto(n) { await load(n); pop.innerHTML = `<figure><img src="${U[n]}" alt=""></figure>`; pop.hidden = false; sfx.shutter(); }
pop.onclick = () => pop.hidden = true;
function dragger(el, { move, up }) {
  let s = null; el.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; s = { x: e.clientX, y: e.clientY, px: e.clientX, py: e.clientY, t: e.timeStamp, vx: 0, vy: 0, id: e.pointerId }; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', e => { if (!s || e.pointerId !== s.id) return; const dt = Math.max(1, e.timeStamp - s.t); s.vx = .6 * s.vx + .4 * (e.clientX - s.px) / dt; s.vy = .6 * s.vy + .4 * (e.clientY - s.py) / dt; s.px = e.clientX; s.py = e.clientY; s.t = e.timeStamp; move(s.px - s.x, s.py - s.y, s); });
  const end = e => { if (!s || e.pointerId !== s.id) return; const q = s; s = null; up(q.px - q.x, q.py - q.y, q, e.type === 'pointercancel'); }; el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
}
function stack(items, make, tap) {
  const el = h('div', 'stack'), els = items.map((it, i) => { const p = h('div', 'pc'); p.append(make(it, i)); el.append(p); return p; }); let order = els.map((_, i) => i);
  const lay = () => order.forEach((id, k) => { const p = els[id], d = Math.min(k, 3); p.style.zIndex = 50 - k; p.style.transform = `translateY(${d * .55}em) rotate(${k ? (id * 37 % 7 - 3) * 1.2 : 0}deg) scale(${1 - d * .03})`; p.style.visibility = k > 3 ? 'hidden' : ''; p.tabIndex = k ? -1 : 0; if (k) p.classList.remove('turn'); });
  const fling = async (p, dir) => { sfx.whoosh(); p.classList.remove('drag'); const a = await anim(p, [{ transform: p.style.transform }, { transform: `translate(${dir * 130}%,-4%) rotate(${dir * 24}deg)` }], { duration: 280, easing: 'cubic-bezier(.3,.6,.6,1)' }); order.push(order.shift()); lay(); a.cancel(); };
  els.forEach(p => { dragger(p, { move: (x, y) => { p.classList.add('drag'); p.style.transform = `translate(${x}px,${y * .25}px) rotate(${x * .06}deg)`; }, up: (x, y, s, cancel) => { p.classList.remove('drag'); if (!cancel && Math.hypot(x, y) < 8) { lay(); tap ? tap(p) : fling(p, 1); } else if (!cancel && (Math.abs(x) > 70 || Math.abs(s.vx) > .5)) fling(p, Math.sign(x) || 1); else lay(); } }); p.onkeydown = e => { if (e.key === 'Enter') tap ? tap(p) : fling(p, 1); if (e.key === ' ') { e.preventDefault(); fling(p, 1); } }; });
  lay(); return el;
}
const poly = (n, cap, note) => `<div class="side"><img src="${U[n]}" alt=""><div class="cap"><b>${cap}</b><span>${note}</span></div></div>`;

/* ---------- the film ---------- */
let S, opened = false;                                                 // opened: she has read the letter, so going back shows it finished
const kit = () => ({ h, RM, sfx, sleep, anim, after, loop, life, live, rays });
const script = () => [
  { id: 'gate', full: 1, need: [], say: `For ${C.her}. ${C.gate.line}`, make() {
    const e = h('div', 'velvet gate', `<svg class="cord" preserveAspectRatio="none" viewBox="0 0 100 100"><path vector-effect="non-scaling-stroke" pathLength="1" d="M50 -2V102"/><path vector-effect="non-scaling-stroke" pathLength="1" d="M-2 36H102"/></svg><div class="tagwrap"><div class="tag"><p>${C.gate.small}</p><h1>${C.her}</h1><p>${C.gate.line}</p></div></div>
<svg class="bow" viewBox="0 0 300 200"><path pathLength="1" d="M150 100C118 60 62 34 46 62S96 116 150 100"/><path pathLength="1" d="M150 100C182 60 238 34 254 62S204 116 150 100"/><path pathLength="1" d="M150 100C132 128 122 152 92 176"/><path pathLength="1" d="M150 100C166 130 182 150 206 184"/><circle cx="150" cy="100" r="9" fill="#f3e3c1"/></svg><button class="cta">${C.gate.button}</button>`);
    const b = e.querySelector('button'), ready = () => { b.disabled = true; b.textContent = 'One second…'; loadAll(['groove', 'letter', 'wall', 'p5004']).then(() => { b.disabled = false; b.textContent = C.gate.button; b.onclick = open; preload(); }, () => { b.disabled = false; b.textContent = 'Try again'; b.onclick = ready; }); }; if (!RM) e.querySelector('.tag').animate([{ transform: 'rotate(-1.6deg)' }, { transform: 'rotate(1.6deg)' }], { duration: 2600, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' });
    const open = async () => {
      if (b.disabled) return; b.disabled = true; unlock(); music('groove'); sfx.whoosh(); b.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'both' });
      e.querySelectorAll('.bow path').forEach((p, i) => { p.style.strokeDasharray = '1 1.1'; p.animate([{ strokeDashoffset: 0 }, { strokeDashoffset: i < 2 ? -1 : 1 }], { duration: 520, delay: i * 50, easing: 'ease-in', fill: 'both' }); }); e.querySelector('.bow circle').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, delay: 450, fill: 'both' });
      e.querySelectorAll('.cord path').forEach((p, i) => { p.animate([{ transform: 'none' }, { transform: i ? 'translateX(106%)' : 'translateY(-106%)' }], { duration: 620, delay: 380, easing: 'cubic-bezier(.6,0,1,.6)', fill: 'both' }); });
      await anim(e.querySelector('.tagwrap'), [{ transform: 'none' }, { transform: 'translateY(-14px) rotate(3deg)', offset: .3 }, { transform: 'translateY(90svh) rotate(-22deg)' }], { duration: 900, delay: 480, easing: 'cubic-bezier(.5,0,.9,.6)' }); go(1);
    }; ready(); e.querySelector('.tag').onclick = () => b.click(); return e;
  } },
  { id: 'title', col: ['#ffd79a', '#e0364f', '#3a0820'], need: ['p5004'], nextLabel: C.title.button, say: `${C.her} and ${C.him} in 2026, the director’s cut`, drop: 1, make() {
    const e = h('div'); e.append(ph('p5004', '50% 42%'), h('div', 'shade'), h('div', 'slate', C.title.top), h('div', 'name', `<b class="big" style="font-size:6.1em;color:#ffe2a6;margin-bottom:.02em">${C.title.year}</b>`)); over.append(ribbon(C.title.ribbon, 61, 1.1)); return e;
  } },
  { id: 'days', free: 1, col: ['#bfe3ff', '#2a62e0', '#0b1440'], need: ['wall'], hint: C.days.hint, say: `${C.days.top}. ${C.days.n} ${C.days.label}`, make() {
    const g = gold(C, kit()), n = Object.keys(C.sizes).length; g.card.append(h('div', 'gfilm', `<div class="strip">${[...Array(28)].map((_, i) => `<i style="${sprite((i % 14) * 5 % n)}"></i>`).join('')}</div>`), ribbon(C.days.ribbon, 63, 1.5)); this.go = () => count(g.num, C.days.n); return g.e;
  } },
  { id: 'opening', col: ['#fff1cf', '#d98b3a', '#2b1420'], need: C.opening.takes.map(t => t.img), hint: C.opening.hint, say: C.opening.title, make() {
    const e = h('div'); let i = 0; const o = C.opening;
    const show = () => { const t = o.takes[i]; e.innerHTML = ''; const p = ph(t.img, '50% 40%'); if (t.flip) p.firstChild.animate([{ transform: 'none' }, { transform: 'rotate(180deg)' }], { duration: RM ? 1 : 700, fill: 'both', easing: 'cubic-bezier(.3,1.3,.4,1)' }); e.append(p, h('div', 'shade'), h('div', 'slate', t.slate), h('div', 'scrawl' + (t.note ? '' : ' solo'), (i ? '' : `<b>${o.title}</b>`) + t.note), h('div', 'flash')); if (i) e.lastChild.animate([{ opacity: .9 }, { opacity: 0 }], 350); };
    show(); e.style.cursor = 'pointer'; e.onclick = () => { i = (i + 1) % o.takes.length; sfx.shutter(); show(); live.textContent = o.takes[i].note || o.title; }; return e;
  } },
  { id: 'wall', col: ['#ffc6d6', '#c2264b', '#22051a'], need: ['wall'], hint: C.wall.hint, say: C.wall.label, make() {
    const w = C.wall, names = Object.keys(C.sizes), e = h('div', '', `<div class="wall">${names.map((n, i) => `<button aria-label="Open photo ${i + 1}" data-n="${n}" style="${sprite(i)}"></button>`).join('')}</div><div class="shade"></div><div class="slate" style="pointer-events:none">${w.top}</div><div class="panel"><div class="big">0</div><p class="lab" style="margin:auto">${w.label}</p></div>`);
    e.style.background = '#2a0616'; e.onclick = v => { const b = v.target.closest('[data-n]'); if (b) popPhoto(b.dataset.n); }; over.append(ribbon(w.ribbon, 58, 1.6)); this.go = () => count(e.querySelector('.big'), w.n); return e;
  } },
  { id: 'food', free: 1, col: ['#ffd3df', '#ee4b83', '#3d0a2c'], need: C.food.plates, hint: C.food.hint, say: `${C.food.big}, in ${C.food.n} photos`, make() {
    const g = food(C, U, kit()); this.go = () => count(g.num, C.food.n, 1100); return g.e;
  } },
  { id: 'plates', col: ['#fff0c2', '#f09a2c', '#4a1206'], need: C.plates.items.map(i => i.img), hint: C.plates.hint, say: C.plates.top, make() {
    const e = F_('#d4442b', '#fff3dc', `<p class="kick" style="margin-top:-.6em">${C.plates.top}</p>`, 'plain'); e.append(stack(C.plates.items, i => h('div', 'in', poly(i.img, i.name, i.note)))); return e;
  } },
  { id: 'tongue', col: ['#c9fff2', '#12a594', '#052b33'], need: ['t1', 't2', 't3', 't4', 't5', 't6', 't7'], hint: C.tongue.hint, say: `${C.tongue.top}: ${C.tongue.award}, 7 times`, make() {
    const d = C.tongue, e = F_('#f7ecd6', '#3a0d1c', `<p class="kick">${d.top}</p><p style="font:400 2.2em/1 var(--disp);color:#c2264b;margin-top:.15em">${d.award}</p><div class="booth"><img src="${U.t1}" alt="${C.her} with her tongue out"></div><div class="low" style="height:6.4em;gap:1.5em"><span class="big" style="font-size:4.6em;margin:0">1</span><span class="lab" style="max-width:9.5em;text-align:left">${d.one}</span></div><div class="flash"></div>`, 'plain');
    let i = 1; const img = e.querySelector('img'), num = e.querySelector('.big'), fl = e.querySelector('.flash'); e.style.cursor = 'pointer';
    e.onclick = () => { i = i % 7 + 1; img.src = U['t' + i]; num.textContent = i; e.querySelector('.lab').textContent = i > 1 ? d.label : d.one; sfx.shutter(); fl.animate([{ opacity: 1 }, { opacity: 0 }], 300); img.parentNode.animate([{ transform: `rotate(${i % 2 ? -4 : 4}deg) scale(1.06)` }, { transform: `rotate(${i % 2 ? -1.5 : 1.5}deg)` }], { duration: 300, fill: 'both', easing: 'ease-out' }); if (i === 7 && !over.childElementCount) { over.append(ribbon(d.ribbon, 70, .1)); sfx.chime(); } }; return e;
  } },
  { id: 'call', auto: ['call'], col: ['#cfd6e6', '#4a5168', '#0b0c12'], need: ['call', 'p2807'], say: `${C.him}, incoming call`, make() {
    const c = C.call, e = h('div'), f = h('div', 'f call plain', `<h2>${C.him}</h2><p class="st">${c.status}</p><div class="avatar"><img src="${U.p2807}" alt="" style="object-position:62% 40%;transform:scale(1.7);transform-origin:64% 36%"></div><div class="slide"><span class="tx">${c.slide}</span><div class="kn" tabindex="0" role="button" aria-label="Answer the call">${ICON.phone}</div></div>`); f.style.setProperty('--fg', '#fff'); f.style.setProperty('--bg', 'linear-gradient(#3b3b40,#17171a)');
    const v = vid('call', { loop: false }), kn = f.querySelector('.kn'), sl = f.querySelector('.slide'); const p = h('div', 'ph'); p.append(v); e.append(p, f); const b = pb(() => v, e); v.sync = () => b.hidden = !f.done || !still(v) || v.ended;
    const ring = () => { if (f.isConnected && !f.done) { tone(660, 660, .16, .07); tone(880, 880, .16, .07, 'sine', .2); navigator.vibrate?.(160); } }; this.go = () => { ring(); every(1900, ring); };
    const answer = async () => { if (f.done) return; f.done = 1; sfx.chime(); run(v); await anim(f, [{ transform: 'none' }, { transform: 'translateY(-102%)' }], { duration: 480, easing: 'cubic-bezier(.6,0,.3,1)' }); e.append(h('div', 'shade')); after(2300, () => { e.append(h('div', 'scrawl', `<b>${c.after}</b>${c.after2}`)); e.lastChild.animate([{ opacity: 0 }, { opacity: 1 }], 700); live.textContent = c.after + ' ' + c.after2; }); };
    dragger(sl, { move: x => { const m = sl.clientWidth - kn.offsetWidth - 10; x = Math.max(0, Math.min(m, x)); kn.style.transform = `translateX(${x}px)`; sl.firstChild.style.opacity = 1 - x / m * 1.6; if (x > m * .88) answer(); }, up: () => { if (!f.done) { kn.style.transition = 'transform .3s'; kn.style.transform = ''; sl.firstChild.style.opacity = 1; setTimeout(() => kn.style.transition = '', 300); } } }); sl.addEventListener('touchend', () => { if (f.done && still(v) && !v.ended) run(v); });
    kn.onkeydown = v => { if (v.key === 'Enter' || v.key === ' ') answer(); }; return e;
  } },
  { id: 'action', auto: C.action.clips.map(c => c.vid), col: ['#ffe9a8', '#7a3df0', '#12062e'], need: C.action.clips.map(c => c.vid), hint: C.action.hint, say: C.action.top, make() {
    const a = C.action, e = h('div'), vs = a.clips.map((c, k) => { const v = vid(c.vid); v.style.cssText = 'position:absolute;inset:0;' + (k ? 'visibility:hidden' : ''); return v; }), p = h('div', 'ph'); p.append(...vs); const slow = h('div', 'slow', 'SLOW MOTION'), tabs = h('div', 'tabs', a.clips.map((c, i) => `<button aria-pressed="${!i}">${c.name}</button>`).join(''));
    let on = 0; const sync = () => b.hidden = !still(vs[on]), pick = i => { on = i; vs.forEach((v, j) => { v.style.visibility = i === j ? '' : 'hidden'; if (i === j) run(v); else { v.pause(); v.currentTime = 0; } tabs.children[j].setAttribute('aria-pressed', i === j); }); }; [...tabs.children].forEach((b, i) => b.onclick = () => { sfx.snap(); pick(i); });
    const rate = r => { vs.forEach(v => v.playbackRate = r); slow.classList.toggle('on', r < 1); }; p.style.touchAction = 'none'; p.onpointerdown = () => rate(.25); p.onpointerup = p.onpointerleave = p.onpointercancel = () => rate(1); p.oncontextmenu = x => x.preventDefault();
    e.append(p, h('div', 'shade'), h('div', 'slate', a.top), slow, tabs); over.append(ribbon(a.ribbon, 74, 1.1, '#7a3df0')); const b = pb(() => vs[on], e); this.go = () => { vs.forEach(v => v.sync = sync); pick(0); }; return e;
  } },
  { id: 'sound', col: ['#ffb3a0', '#d3122f', '#240309'], need: C.sound.tracks.map(t => t.vid || t.img), hint: C.sound.hint, say: `${C.sound.top}: ${C.her}`, make() {
    const s = C.sound, e = F_('#17070d', '#f7ecd6', `<p class="kick" style="margin-top:-.4em">${s.top}</p><div class="screen"></div><div class="tracks">${s.tracks.map((t, i) => `<button aria-pressed="${!i}"><span class="eq"><i></i><i></i><i></i></span><span><b>${t.name}</b><small>${t.by}</small></span></button>`).join('')}</div>`, 'plain'), scr = e.querySelector('.screen'), bt = [...e.querySelectorAll('.tracks button')]; let v = null;
    const pick = (i, play) => { const t = s.tracks[i]; if (v) { v.sync = null; v.pause(); } scr.innerHTML = ''; bt.forEach((b, j) => { b.setAttribute('aria-pressed', i === j); b.classList.remove('play'); }); if (!t.vid) { v = null; duck(false); scr.append(h('img')); scr.firstChild.src = U[t.img]; scr.firstChild.alt = ''; scr.firstChild.style.objectPosition = '50% 32%'; bt[i].classList.add('play'); return; }
      const w = v = vid(t.vid, { loud: 1 }), tog = () => { if (still(w)) { duck(true); run(w); } else { w.pause(); duck(false); } }; scr.append(w); w.style.objectPosition = '50% 30%'; const b = pb(() => w, scr, tog); b.hidden = false; w.sync = () => { b.hidden = !still(w); bt[i].classList.toggle('play', !still(w)); }; w.onclick = tog; if (play) tog(); };
    bt.forEach((b, i) => b.onclick = () => pick(i, true)); pick(0, false); life.off.push(() => { v?.pause(); duck(false); }); return e;
  } },
  { id: 'stage', col: ['#ffd9a8', '#e0562a', '#1c0a10'], need: ['stage'], hint: C.stage.hint, say: `${C.stage.top}: ${C.stage.name}`, make() {
    const d = C.stage, e = h('div'), p = h('div', 'ph'), v = vid('stage', { loop: false, loud: 1 }), n = h('div', 'scrawl', `<b>${d.name}</b>${d.note}`); p.append(v); e.append(p, h('div', 'shade'), h('div', 'slate', d.top), n); const b = pb(() => v, e, () => tog()); b.hidden = false; v.sync = () => b.hidden = !still(v);
    const tog = () => { if (still(v)) { duck(true); run(v); hint.textContent = ''; n.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, fill: 'both' }); } else { v.pause(); duck(false); } }; v.onclick = tog;
    v.onended = () => { duck(false); b.hidden = false; n.getAnimations().forEach(a => a.cancel()); if (!over.childElementCount) over.append(ribbon(d.ribbon, 66, .1)); sfx.chime(); }; life.off.push(() => { v.onended = null; v.pause(); duck(false); }); return e;
  } },
  { id: 'guitar', free: 1, col: ['#ff8a7a', '#a30d22', '#08060a'], need: ['solo'], hint: C.guitar.hint, say: `${C.guitar.top}: ${C.guitar.mark}, ${C.guitar.sub}`, make() {
    const d = C.guitar, e = h('div', 'k3', `<div class="tl"><b class="drop"></b><div class="fl3"><div class="ffr">${emblem(C)}</div><div class="fbk"><div class="fv"></div><div class="scrawl">${d.note}</div><svg class="fe" viewBox="0 0 310 500" aria-hidden="true" style="position:absolute"><path style="stroke:#c9ccd4;stroke-width:6" d="M22 2H288A20 20 0 0 0 308 22V356A14 14 0 0 0 308 384V478A20 20 0 0 0 288 498H22A20 20 0 0 0 2 478V384A14 14 0 0 0 2 356V22A20 20 0 0 0 22 2Z"/></svg></div></div></div>`), fl = e.querySelector('.fl3'), v = vid('solo', { loud: 1 }); e.querySelector('.fv').append(v, h('div', 'shade')); const b = pb(() => v, e.querySelector('.fv')); v.sync = () => b.hidden = !fl.classList.contains('turn') || !still(v); e.style.cursor = 'pointer'; let px, py;
    e.onpointerdown = x => { px = x.clientX; py = x.clientY; }; e.onclick = x => { if (Math.hypot(x.clientX - px, x.clientY - py) > 12) return; if (!b.hidden) { duck(true); run(v); return; } const on = fl.classList.toggle('turn'); sfx.whoosh(); if (on) { duck(true); v.currentTime = 0; run(v); rays.burst(); live.textContent = d.note; } else { v.pause(); duck(false); } hint.textContent = on ? d.back : d.hint; };
    tilt(e, e.firstChild, { ...kit(), max: 15 }); life.off.push(() => { v.pause(); duck(false); }); return e;
  } },
  { id: 'places', col: ['#fff6d6', '#2aa5d8', '#062a4a'], need: C.places.items.map(i => i.img), hint: C.places.hint, say: C.places.top, make() {
    const e = F_('#1f6fb2', '#fff', `<p class="kick" style="margin-top:-.6em">${C.places.top}</p>`, 'plain'); e.append(stack(C.places.items, i => h('div', 'in', `<div class="side"><img src="${U[i.img]}" alt="${i.name}"><div class="cap"><b>${i.name}</b></div></div><div class="side back"><div class="stamp">2026</div><div class="pm">WITH<br>LOVE</div><p>${i.note}</p></div>`), p => { sfx.whoosh(); p.classList.toggle('turn'); })); return e;
  } },
  { id: 'montage', col: ['#ffe2a6', '#e2602a', '#2a0616'], need: C.montage.imgs, hint: C.montage.hint, say: C.montage.top, make() {
    const m = C.montage, e = h('div'), ims = m.imgs.map(n => { const p = ph(n, n === 'p0781' ? '60% 50%' : '50% 35%'); p.style.visibility = 'hidden'; return p; }); let i = 0, frozen = false; ims[0].style.visibility = ''; e.append(...ims, h('div', 'shade'), h('div', 'slate', m.top), h('div', 'flash')); e.style.cursor = 'pointer';
    every(RM ? 1600 : 60000 / 104, () => { if (frozen) return; ims[i].style.visibility = 'hidden'; i = (i + 1) % ims.length; ims[i].style.visibility = ''; if (!RM) ims[i].firstChild.animate([{ transform: 'scale(1.09)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'cubic-bezier(.1,.8,.3,1)' }); });
    e.onclick = () => { frozen = !frozen; over.innerHTML = ''; if (frozen) { sfx.shutter(); e.lastChild.animate([{ opacity: 1 }, { opacity: 0 }], 400); over.append(ribbon(m.ribbon, 76, .05)); } hint.textContent = frozen ? 'Tap to keep going' : m.hint; }; return e;
  } },
  { id: 'deleted', full: 1, need: C.deleted.imgs, music: 'groove', nav: 1, clear: 1, col: ['#f7ecd6', '#a3563f', '#1d0a12'], say: C.deleted.top, make() {
    const d = C.deleted, e = h('div', 'pile'); e.append(h('div', 'under', `${d.under}<small>${d.under2}</small>`)); const t = h('p', 'kick', `<span style="font:400 30px/1 var(--disp)">${d.top}</span><br>${d.hint}`); t.style.cssText = 'top:calc(70px + env(safe-area-inset-top));z-index:9999;pointer-events:none;text-shadow:0 2px 14px #1d0a12,0 0 4px #1d0a12'; let z = 10; const W = innerWidth, H = innerHeight;
    const P = d.imgs.map((n, i) => { const p = h('div', 'pola', `<img src="${U[n]}" alt="">`), a = i * 2.4, r = Math.sqrt(i / d.imgs.length); const o = { p, x: Math.cos(a) * r * Math.min(W * .3, 330), y: Math.sin(a) * r * H * .2 + 38, r: (i * 53 % 34) - 17, vx: 0, vy: 0, vr: 0, held: 0 }; e.append(p);
      p.animate([{ opacity: 0, scale: 1.6 }, { opacity: 1, scale: 1 }], { duration: 320, delay: i * 70, fill: 'backwards', easing: 'cubic-bezier(.3,.8,.4,1)' }); let bx, by; dragger(p, { move: (x, y) => { if (!o.held) { o.held = 1; bx = o.x; by = o.y; p.style.zIndex = ++z; } o.x = bx + x; o.y = by + y; o.r += (x * .02 - o.r) * .06; }, up: (x, y, s) => { if (Math.hypot(x, y) < 6) popPhoto(n); o.held = 0; o.vx = s.vx * 16; o.vy = s.vy * 16; o.vr = s.vx * 3; if (Math.hypot(s.vx, s.vy) > .4) sfx.whoosh(); } }); return o; });
    const lim = () => [W / 2 + 180, H / 2 + 220]; loop(() => { const [lx, ly] = lim(); for (const o of P) { if (!o.held) { o.x += o.vx; o.y += o.vy; o.r += o.vr; o.vx *= .955; o.vy *= .955; o.vr *= .94; o.x = Math.max(-lx, Math.min(lx, o.x)); o.y = Math.max(-ly, Math.min(ly, o.y)); } o.p.style.transform = `translate(-50%,-50%) translate(${o.x}px,${o.y}px) rotate(${o.r}deg)`; } }); e.append(t); return e;
  } },
  { id: 'final', col: ['#e4f4ff', '#2f7fe8', '#07204d'], need: ['take1', 'take2'], hint: C.final.hint, say: C.final.top, make() {
    const d = C.final, e = h('div'), vs = d.takes.map(t => { const v = vid(t.vid, { loop: false, loud: 1 }); v.style.cssText = 'position:absolute;inset:0;object-position:50% 70%;visibility:hidden'; return v; }), p = h('div', 'ph'); vs[0].style.visibility = ''; p.append(...vs); let t = -1, busy = 0;
    const c = h('button', 'clap', `<span class="arm"></span><span class="bar"></span><dl><dt>Scene</dt><dd>Last</dd><dt>Take</dt><dd class="tk">1</dd></dl><div>${d.place} · ${d.date}</div><div class="n">${d.top}</div>`); e.append(p, h('div', 'shade'), c); const b = pb(() => vs[t], e);
    const roll = async () => { if (busy) return; busy = 1; t = (t + 1) % 2; c.querySelector('.tk').textContent = t + 1; c.querySelector('.n').textContent = d.takes[t].note; live.textContent = d.takes[t].note; e.querySelector('.scrawl')?.remove(); c.classList.add('hit'); setTimeout(sfx.snap, 130); const v = vs[t]; v.muted = !soundOn; v.currentTime = 0; duck(true); vs.forEach(x => x.sync = null); v.sync = () => b.hidden = !still(v) || v.ended; run(v); vs.forEach(x => { if (x !== v) x.pause(); x.style.visibility = x === v ? '' : 'hidden'; });
      await sleep(420); await anim(c, [{ transform: 'none' }, { transform: 'translateY(130%)' }], { duration: 420, easing: 'cubic-bezier(.6,0,.8,.4)' }); hint.textContent = ''; const n = h('div', 'scrawl', d.takes[t].note); n.style.bottom = '1.3em'; e.append(n);
      v.onended = async () => { n.remove(); c.classList.remove('hit'); c.querySelector('.tk').textContent = (t + 1) % 2 + 1; hint.textContent = t ? '' : 'Tap for take two'; if (t) duck(false); await anim(c, [{ transform: 'translateY(130%)' }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.9,.3,1)' }); busy = 0; }; }; c.onclick = roll; life.off.push(() => { vs.forEach(v => { v.onended = null; v.pause(); }); duck(false); }); return e;
  } },
  { id: 'role', col: ['#fff0bd', '#e2a02c', '#4a0d1f'], need: [C.role.img], hint: C.role.hint, say: `${C.role.top}: ${C.role.name}`, make() {
    const r = C.role, e = h('div', 'tarot'), inn = h('div', 'in'), bk = h('div', 'bk'), fr = h('div', 'fr'); e.style.cursor = 'pointer';
    bk.innerHTML = `<svg viewBox="0 0 310 500" style="position:absolute;inset:0;width:100%;height:100%"><rect width="310" height="500" fill="#5b0f26"/>${[...Array(24)].map((_, i) => `<path d="M155 230L${155 + 400 * Math.cos(i * Math.PI / 12 - .05)} ${230 + 400 * Math.sin(i * Math.PI / 12 - .05)}L${155 + 400 * Math.cos(i * Math.PI / 12 + .05)} ${230 + 400 * Math.sin(i * Math.PI / 12 + .05)}Z" fill="#e2b566" opacity=".34"/>`).join('')}<circle cx="155" cy="230" r="86" fill="#5b0f26" stroke="#e2b566" stroke-width="3"/><path d="M155 285C98 246 88 212 104 191c13-17 39-14 51 8 12-22 38-25 51-8 16 21 6 55-51 94z" fill="#c2264b" stroke="#e2b566" stroke-width="3"/><path d="M133 205c-8 2-13 9-12 19" stroke="#ffd9e2" stroke-width="5" fill="none" stroke-linecap="round"/><rect x="16" y="16" width="278" height="468" rx="14" fill="none" stroke="#e2b566" stroke-width="2"/></svg><div class="slate" style="top:2.6em;font-size:1.15em">${r.top}</div>`;
    fr.append(ph(r.img, '50% 30%'), h('div', 'shade'), h('div', 'name', `<b>${r.name}</b><span>${r.label}</span>`)); inn.append(bk, fr); e.append(inn);
    e.onclick = () => { if (e.classList.contains('turn')) return; e.classList.add('turn'); sfx.whoosh(); setTimeout(() => { sfx.chime(); rays.burst(); }, 420); hint.innerHTML = ''; const b = h('button', '', r.save); b.style.cssText = 'text-decoration:underline;text-underline-offset:4px;font-weight:700;min-height:24px'; b.onclick = savePoster; hint.append(b); live.textContent = `${r.name}. ${r.label}`; }; return e;
  } },
  ...(C.duel && F.yfuse ? [{ id: 'duel', full: 1, clear: 1, music: 'groove', col: ['#c9a6ff', '#5a2bb8', '#0c0620'], need: ['yher', 'yhim', 'ypoly', 'yfuse', C.duel.photo], say: C.duel.open, make: () => duel(C, U, { ...kit(), rise: sfx.rise, next: () => go(cur + 1) }) }] : []),
  { id: 'letter', full: 1, solid: 1, need: ['envelope', 'seal', 'paper', 'hand', 'letter'], music: 'letter', say: 'A letter for you', make() {
    const e = h('div', 'velvet desk'), L = C.letter, write = (bar, read) => writeLetter({ root: e, bar, text: C.text, L, U, h, anim, sleep, sfx, live, RM, life, read, finished: () => { opened = true; }, done: () => go(cur + 1) });
    if (opened) { const bar = h('div', 'lbar'); e.append(bar); this.go = () => write(bar, true); return e; }
    const env = h('div', 'env', `<div class="inside"></div><div class="note"></div><div class="front"><img src="${U.envelope}" alt=""></div><div class="flap"><img src="${U.envelope}" alt=""><i></i></div><button class="seal" aria-label="${L.seal}"><img class="l" src="${U.seal}" alt=""><img class="r" src="${U.seal}" alt=""></button>`), bar = h('div', 'lbar', `<p style="font-weight:700">${L.seal}</p>`); e.append(env, bar);
    this.go = () => anim(env, [{ transform: 'translateY(-110svh) rotate(-14deg)' }, { transform: 'translateY(0) rotate(-2deg)' }], { duration: 1100, easing: 'cubic-bezier(.2,1.1,.4,1)' });
    const seal = env.querySelector('.seal'), flap = env.querySelector('.flap'), note = env.querySelector('.note');
    seal.onclick = async () => {
      if (seal.disabled) return; seal.disabled = true; seal.classList.add('cr'); sfx.crack(); navigator.vibrate?.([30, 40, 60]); bar.innerHTML = '';
      seal.querySelector('.l').animate([{ transform: 'none' }, { transform: 'translate(-6%,2%) rotate(-7deg)', offset: .25 }, { transform: 'translate(-90%,420%) rotate(-80deg)', opacity: 1 }], { duration: 1000, easing: 'ease-in', fill: 'both' }); await anim(seal.querySelector('.r'), [{ transform: 'none' }, { transform: 'translate(6%,-2%) rotate(6deg)', offset: .25 }, { transform: 'translate(90%,430%) rotate(95deg)' }], { duration: 1000, easing: 'ease-in' });
      sfx.whoosh(); setTimeout(() => flap.classList.add('open'), 330); await anim(flap, [{ transform: 'perspective(1200px) rotateX(0)' }, { transform: 'perspective(1200px) rotateX(180deg)' }], { duration: 750, easing: 'cubic-bezier(.4,0,.3,1)' });
      await anim(note, [{ transform: 'none' }, { transform: 'translateY(-72%)' }], { duration: 800, easing: 'cubic-bezier(.3,.8,.4,1)' }); anim(env, [{ transform: 'rotate(-2deg)' }, { transform: 'translateY(110svh) rotate(5deg)' }], { duration: 800, easing: 'cubic-bezier(.6,0,.9,.5)' }).then(() => env.remove());
      write(bar);
    }; return e;
  } },
  { id: 'end', full: 1, solid: 1, need: ['night'], music: 'letter', say: `Happy New Year, ${C.her}. 2027`, make() {
    const d = C.end, e = h('div', 'end', `<div class="bgd" style="background-image:url(${U.night})"></div><div class="art" style="background-image:url(${U.night})"></div><canvas></canvas><div class="msg"><p>${d.small} ${C.her}</p><h2>${d.year}</h2></div><div class="cred">${d.credits.map((c, i) => `<span style="animation-delay:${3 + i * 3.5}s">${c}</span>`).join('')}</div><div class="lbar"><p>${d.hint}</p><button>${d.letter}</button><button>${d.again}</button></div>`), cv = e.querySelector('canvas'), x = cv.getContext('2d'); let W, H, P = []; const pal = ['#ffd27a', '#ff6f8f', '#fff3d6', '#8ec5ff', '#ff9d5c', '#e6a8ff'];
    const size = () => { const k = Math.min(2, devicePixelRatio); W = innerWidth; H = innerHeight; cv.width = W * k; cv.height = H * k; x.setTransform(k, 0, 0, k, 0, 0); }; size(); addEventListener('resize', size); life.off.push(() => removeEventListener('resize', size));
    const boom = (px, py, heart) => { sfx.boom(); const c = pal[Math.random() * pal.length | 0], n = heart ? 64 : 80, s = Math.min(W, H) / 400 + .6; for (let i = 0; i < n; i++) { let vx, vy; if (heart) { const t = i / n * 6.283; vx = 16 * Math.sin(t) ** 3 / 7 * s; vy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 7 * s; } else { const a = Math.random() * 6.283, v = (1.2 + Math.random() * 1.6) * s; vx = Math.cos(a) * v; vy = Math.sin(a) * v; } P.push({ x: px, y: py, vx, vy, l: 1, d: .008 + Math.random() * .006, c: heart ? '#ff6f8f' : Math.random() < .2 ? '#fff' : c }); } };
    const rocket = (tx, ty, heart) => P.push({ r: 1, x: tx + (Math.random() - .5) * 60, y: H * .68, tx, ty, heart, l: 1 }); let k = 0; const auto = () => rocket(W * (.18 + Math.random() * .64), H * (.12 + Math.random() * .34), ++k % 4 === 0);
    e.addEventListener('pointerdown', v => { if (!v.target.closest('button')) rocket(v.clientX, Math.min(v.clientY, H * .58), Math.random() < .35); }); const [again, over_] = e.querySelectorAll('button'); again.onclick = () => go(cur - 1); over_.onclick = () => { opened = false; go(1); };
    this.go = () => { auto(); after(500, auto); every(RM ? 4000 : 1500, auto); };
    let lt = 0; loop(t => { const f = Math.min(3, (t - lt) / 16.7 || 1); lt = t; x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, W, H); x.globalCompositeOperation = 'lighter'; const N = []; for (const p of P) { if (p.r) { const dx = p.tx - p.x, dy = p.ty - p.y; p.x += dx * .05 * f; p.y += dy * .05 * f; x.globalAlpha = .9; x.fillStyle = '#ffe2a6'; x.fillRect(p.x - 1, p.y, 2, 12); if (Math.abs(dy) < 14) boom(p.x, p.y, p.heart); else N.push(p); } else { const ox = p.x, oy = p.y; p.vx *= .984 ** f; p.vy = p.vy * .984 ** f + .017 * f; p.x += p.vx * f; p.y += p.vy * f; p.l -= p.d * f; if (p.l > 0) { x.globalAlpha = p.l; x.strokeStyle = p.c; x.lineWidth = 2.2; x.lineCap = 'round'; x.beginPath(); x.moveTo(ox - p.vx * 2.4, oy - p.vy * 2.4); x.lineTo(p.x, p.y); x.stroke(); N.push(p); } } } P = N; }); return e;
  } }
];

async function savePoster() {
  const r = C.role, c = h('canvas'), W = c.width = 1080, H = c.height = 1742, x = c.getContext('2d'), im = new Image(); im.src = U[r.img]; await im.decode(); const k = Math.max(W / im.width, H / im.height); x.drawImage(im, (W - im.width * k) / 2, (H - im.height * k) * .3, im.width * k, im.height * k);
  let g = x.createLinearGradient(0, H * .5, 0, H); g.addColorStop(0, '#2a061600'); g.addColorStop(1, '#2a0616f2'); x.fillStyle = g; x.fillRect(0, 0, W, H); g = x.createLinearGradient(0, 0, 0, H * .25); g.addColorStop(0, '#2a0616cc'); g.addColorStop(1, '#2a061600'); x.fillStyle = g; x.fillRect(0, 0, W, H); x.strokeStyle = '#e2b566'; x.lineWidth = 8; x.strokeRect(36, 36, W - 72, H - 72);
  x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = '600 46px "Bricolage Grotesque",sans-serif'; x.fillText(`${C.her} in 2026, the director’s cut`, W / 2, 130); x.font = '400 138px Shrikhand,serif'; const w = r.name.split(' '); x.fillText(w.slice(0, -1).join(' '), W / 2, H - 390); x.fillText(w.at(-1), W / 2, H - 240); x.font = '600 44px "Bricolage Grotesque",sans-serif'; x.fillText(r.label, W / 2, H - 130);
  const blob = await new Promise(z => c.toBlob(z, 'image/jpeg', .92)), f = new File([blob], 'the-leading-lady-2026.jpg', { type: 'image/jpeg' });
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [f] })) return navigator.share({ files: [f] }).catch(() => {}); const a = h('a'); a.href = URL.createObjectURL(blob); a.download = f.name; a.click();
}

/* ---------- moving between scenes ---------- */
let cur = -1, busy = false; const dots = $('#dots');
function mount(s) { life = { off: [] }; over.innerHTML = ''; hint.textContent = s.hint || ''; const e = s.make(); card.classList.toggle('free', !!s.free); if (s.free) { face.innerHTML = ''; over.append(e); } else if (s.full) { full.innerHTML = ''; full.append(e); } else { face.innerHTML = ''; face.append(e); } }
function chrome(i) { const s = S[i], n = !s.full || s.nav; nav.classList.toggle('off', !n); prev.hidden = i <= 1; bk.hidden = n || i <= 1; next.textContent = s.nextLabel || 'Next'; [...dots.children].forEach((d, k) => d.classList.toggle('on', k < i)); dots.style.visibility = i && i < S.length - 1 ? '' : 'hidden'; snd.style.visibility = i ? '' : 'hidden'; live.textContent = s.say; }
async function go(i) {
  if (busy || i < 0 || i >= S.length || i === cur) return; busy = true; const s = S[i], o = S[cur], dir = i > cur ? 1 : -1; pop.hidden = true;
  const slow = setTimeout(() => { next.classList.add('wait'); next.textContent = 'Loading…'; }, 250);
  try { await loadAll(s.need); } catch (e) { console.error(e); clearTimeout(slow); next.classList.remove('wait'); next.textContent = 'Try again'; busy = false; return; }
  clearTimeout(slow); next.classList.remove('wait'); const kill = () => { life.off.forEach(f => f()); }; if (s.music || !s.full) music(s.music || 'groove'); if (s.col) rays.set(s.col); rays.burst();
  if (s.full) {
    if (o && !o.full) { sfx.whoosh(); await anim(card, [{ transform: 'none', opacity: 1 }, { transform: 'scale(.6) rotateX(80deg)', opacity: 0 }], { duration: 380, easing: 'cubic-bezier(.6,0,.9,.6)' }); hint.textContent = ''; } else if (o) { full.classList.remove('on', 'solid'); await sleep(500); }
    kill(); cur = i; mount(s); chrome(i); full.classList.add('on'); full.style.background = s.clear ? 'none' : ''; if (s.solid) setTimeout(() => cur === i && full.classList.add('solid'), 750);
  } else {
    const from = o?.full; if (from) { full.classList.remove('on', 'solid'); $('#boot')?.remove(); card.style.opacity = 0; await sleep(s.drop ? 350 : 250); kill(); full.innerHTML = ''; card.getAnimations().forEach(a => a.cancel()); cur = i; mount(s); chrome(i); card.style.opacity = ''; sfx.whoosh(); rays.burst(); (await anim(card, RM ? [{ opacity: 0 }, { opacity: 1 }] : [{ transform: 'translateY(-120svh) rotateY(-540deg)' }, { transform: 'none' }], { duration: RM ? 200 : 1150, easing: 'cubic-bezier(.16,1,.3,1)' })).cancel(); }
    else { sfx.whoosh(); const a = await anim(card, RM ? [{ opacity: 1 }, { opacity: 0 }] : [{ transform: 'none' }, { transform: `translateZ(-140px) rotateY(${-dir * 90}deg)` }], { duration: RM ? 120 : 250, easing: 'cubic-bezier(.5,0,.9,.6)' }); kill(); cur = i; mount(s); chrome(i); const b = await anim(card, RM ? [{ opacity: 0 }, { opacity: 1 }] : [{ transform: `translateZ(-140px) rotateY(${dir * 90}deg)` }, { transform: `translateZ(20px) rotateY(${-dir * 7}deg)`, offset: .7 }, { transform: 'none' }], { duration: RM ? 200 : 560, easing: 'cubic-bezier(.2,.8,.3,1)' }); a.cancel(); b.cancel(); }
  }
  s.go?.(); busy = false; for (const n of [i + 1, i + 2]) if (S[n]) await loadAll(S[n].need).catch(() => {});
}
next.onclick = () => { bless(S[cur + 1]); go(cur + 1); }; prev.onclick = bk.onclick = () => { bless(S[cur - 1]); go(cur - 1); };
addEventListener('keydown', e => { if (!pop.hidden) { if (e.key === 'Escape') pop.hidden = true; return; } if (e.key === 'ArrowLeft' && !bk.hidden) return go(cur - 1); if (nav.classList.contains('off')) return; if (e.key === 'ArrowRight') go(cur + 1); if (e.key === 'ArrowLeft' && cur > 1) go(cur - 1); });
addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || RM || cur < 1 || S[cur].full || S[cur].free) return; card.style.transform = `rotateY(${(e.clientX / innerWidth - .5) * 16}deg) rotateX(${(.5 - e.clientY / innerHeight) * 12}deg)`; });
document.addEventListener('visibilitychange', () => { if (document.hidden) for (const k in tune) tune[k].pause(); else if (!ducked && want) music(want); });

(async () => {
  const k = new URLSearchParams(location.hash.slice(1)).get('k') || (() => { try { return localStorage.k27; } catch { } })();
  const lock = m => { const l = h('div', 'lock velvet', `<h1>This one’s private</h1><p>${m}</p>`); document.body.append(l); nav.classList.add('off'); };
  nav.classList.add('off'); if (!k) return lock('Open it with the full link you were sent.');
  try { KEY = await crypto.subtle.importKey('raw', b64(k), 'AES-GCM', false, ['decrypt']); const d = JSON.parse(new TextDecoder().decode(await bin('index.bin'))); F = d.files; C = d.content; } catch (e) { console.error(e); return lock(/HTTP|fetch|network/i.test(e.message) ? 'The connection dropped. Refresh to try again.' : 'That link looks incomplete. Copy the whole thing and try again.'); }
  try { localStorage.k27 = k; } catch { } document.title = 'For ' + C.her; S = script(); dots.innerHTML = S.slice(1).map(() => '<i></i>').join(''); for (const f of ['600 24px Caveat', '88px "New Rocker"']) document.fonts.load(f).catch(() => {}); go(0);
})();
if (location.hostname === 'localhost') window.__go = i => { unlock(); return go(i); };
