// Handwriting, stroke by stroke. Each word is drawn small, thinned to its centre line, traced into pen strokes,
// and those strokes uncover the real letterforms while the hand follows the nib. Works for any words in any script.
const INK = '#43101f', NIB = [.0809, .2209];

function thin(b, w, h) {                                             // Zhang-Suen thinning
  const at = (x, y) => b[y * w + x]; let changed = true; const kill = [];
  while (changed) {
    changed = false;
    for (let step = 0; step < 2; step++) {
      kill.length = 0;
      for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
        if (!at(x, y)) continue; const p = [at(x, y - 1), at(x + 1, y - 1), at(x + 1, y), at(x + 1, y + 1), at(x, y + 1), at(x - 1, y + 1), at(x - 1, y), at(x - 1, y - 1)];
        let n = 0, t = 0; for (let i = 0; i < 8; i++) { n += p[i]; if (!p[i] && p[(i + 1) % 8]) t++; } if (n < 2 || n > 6 || t !== 1) continue;
        if (step ? !(p[0] * p[2] * p[6]) && !(p[0] * p[4] * p[6]) : !(p[0] * p[2] * p[4]) && !(p[2] * p[4] * p[6])) kill.push(y * w + x);
      }
      if (kill.length) { changed = true; for (const i of kill) b[i] = 0; }
    }
  }
}
function trace(b, w, h, rtl) {                                       // centre line -> ordered pen strokes
  const D = [-w - 1, -w, -w + 1, -1, 1, w - 1, w, w + 1], near = i => D.map(d => i + d).filter(j => b[j]), seen = new Uint8Array(w * h), groups = [], sx = i => rtl ? w - i % w : i % w;
  for (let i = 0; i < b.length; i++) if (b[i] && !seen[i]) { const g = [i]; seen[i] = 1; for (let k = 0; k < g.length; k++) for (const j of near(g[k])) if (!seen[j]) { seen[j] = 1; g.push(j); } groups.push(g); }
  groups.sort((p, q) => Math.min(...p.map(sx)) - Math.min(...q.map(sx))); const used = new Uint8Array(w * h), out = [];
  for (const g of groups) {
    const free = i => near(i).filter(j => !used[j]), ends = g.filter(i => near(i).length === 1), start = (ends.length ? ends : g).reduce((p, q) => sx(q) + .35 * (q / w | 0) < sx(p) + .35 * (p / w | 0) ? q : p); const forks = []; let i = start, path = [i]; used[i] = 1;
    for (;;) {
      let c = free(i); const old = forks.find(f => free(f).length);
      if (!c.length || old !== undefined && old !== i && sx(i) - sx(old) > 26) { if (path.length > 1 || !out.length || g.length === 1) out.push(path); let f; while (forks.length && !free(f = forks[forks.length - 1]).length) forks.pop(); if (old !== undefined && c.length) { forks.push(i); f = old; } else if (!forks.length) break; i = f; path = [i]; c = free(i); if (!c.length) break; }
      const q = path[Math.max(0, path.length - 5)], dx = i % w - q % w, dy = (i / w | 0) - (q / w | 0); let best = c[0], s = -1e9; for (const j of c) { const v = (j % w - i % w) * dx + ((j / w | 0) - (i / w | 0)) * dy - (Math.abs(j % w - i % w) + Math.abs((j / w | 0) - (i / w | 0)) - 1) * .3; if (v > s) { s = v; best = j; } }
      if (c.length > 1) forks.push(i); used[best] = 1; path.push(best); i = best;
    }
  }
  return out.map(p => p.map((_, k) => { let x = 0, y = 0, n = 0; for (let j = Math.max(0, k - 2); j <= Math.min(p.length - 1, k + 2); j++) { x += p[j] % w; y += p[j] / w | 0; n++; } return [x / n + .5, y / n + .5]; }));
}
function ink(text, font, px, R, rtl, plain) {
  const cv = () => document.createElement('canvas'), m = cv().getContext('2d'); m.font = font; const pad = px * .4, w = m.measureText(text).width + pad * 2, hh = px * 1.9, base = px * 1.25, s = 44 / px;
  const put = (k, W, H) => { const c = cv(); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: k === s }); x.scale(k, k); x.font = font; x.direction = rtl ? 'rtl' : 'ltr'; x.textAlign = 'left'; x.fillStyle = INK; x.fillText(text, pad, base); return c; };
  if (plain) return { w, h: hh, base, pad, st: [], len: 0, glyph: put(R, Math.ceil(w * R), Math.ceil(hh * R)) };
  const gw = Math.ceil(w * s) + 2, gh = Math.ceil(hh * s) + 2, sm = put(s, gw, gh), d = sm.getContext('2d').getImageData(0, 0, gw, gh).data, b = new Uint8Array(gw * gh); for (let i = 0; i < b.length; i++) b[i] = d[i * 4 + 3] > 100 ? 1 : 0;
  for (let x = 0; x < gw; x++) b[x] = b[(gh - 1) * gw + x] = 0; for (let y = 0; y < gh; y++) b[y * gw] = b[y * gw + gw - 1] = 0;
  thin(b, gw, gh); const st = trace(b, gw, gh, rtl).map(p => p.map(([x, y]) => [x / s, y / s])); let len = 0; for (const p of st) { len += 2; for (let i = 1; i < p.length; i++) len += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); }
  return { w, h: hh, base, pad, st, len, glyph: put(R, Math.ceil(w * R), Math.ceil(hh * R)) };
}

export async function writeLetter({ root, bar, text, L, U, h, anim, sleep, sfx, live, RM, life, read, finished, done }) {
  let alive = true; life.off.push(() => alive = false);
  const R = Math.min(3, Math.max(2, devicePixelRatio)), sheet0 = h('div', 'sheet'); root.append(sheet0); const W = sheet0.clientWidth, H = sheet0.clientHeight; sheet0.remove();
  const ar = /[\u0590-\u08ff]/.test(text), px = Math.max(16, W * (ar ? .056 : .061)), font = ar ? `400 ${px}px "Aref Ruqaa"` : `600 ${px}px Caveat`, lh = px * (ar ? 1.6 : 1.2), X0 = W * .145, X1 = W * .85, Y0 = H * .18, Y1 = H * .8;
  await Promise.race([document.fonts.load(font, text), sleep(4000)]);
  const m = document.createElement('canvas').getContext('2d'); m.font = font; const sp = m.measureText(' ').width, lines = [];
  for (const para of text.split('\n')) { const rtl = /[\u0590-\u08ff]/.test(para); let line = [], x = 0; for (const t of para.split(/\s+/).filter(Boolean)) { const w = m.measureText(t).width; if (line.length && x + w > X1 - X0) { lines.push({ rtl, line }); line = []; x = 0; } line.push({ t, x, w }); x += w + sp; } lines.push({ rtl, line }); }
  const per = Math.floor((Y1 - Y0) / lh) + 1, pages = []; let pg = []; for (const l of lines) { if (!pg.length && !l.line.length) continue; if (pg.length === per) { pages.push(pg); pg = []; if (!l.line.length) continue; } pg.push(l); } if (pg.length) pages.push(pg);
  if (Y0 + (pages.at(-1).length - 1) * lh > H * .6) pages.push([]);                 // leave the heart its own space
  live.textContent = text;
  const hand = h('img', 'hand'); hand.src = U.hand; hand.alt = ''; root.append(hand); const S = hand.offsetWidth || W * 1.92; let hx = innerWidth * 1.1, hy = innerHeight * 1.1, sheet, ox, oy; const place = () => hand.style.transform = `translate(${hx - NIB[0] * S}px,${hy - NIB[1] * S}px)`; place();
  const skip_ = () => RM || read; let skip = skip_(); if (read) hand.hidden = true; const frame = () => new Promise(r => requestAnimationFrame(r)); const wait = async ms => { const e = performance.now() + ms; while (alive && !skip && performance.now() < e) await frame(); };
  const glide = async (x, y, ms) => { const ax = hx, ay = hy, t0 = performance.now(); if (skip) return; for (;;) { const k = Math.min(1, (performance.now() - t0) / ms), e = k * k * (3 - 2 * k); hx = ax + (x - ax) * e; hy = ay + (y - ay) * e - Math.sin(k * Math.PI) * Math.min(10, ms * .03); place(); if (k >= 1 || !alive) return; await frame(); } };
  const away = () => { if (read) return; const a = skip; skip = false; return glide(innerWidth * 1.15, innerHeight * 1.15, 600).then(() => skip = a); };
  /* finished pages stay on the desk, so she can always leaf back */
  const sheets = [], IN = [{ transform: 'translateY(105svh) rotate(5deg)' }, { transform: 'none' }], OUT = [{ transform: 'none' }, { transform: 'translate(-120vw,-6%) rotate(-12deg)' }]; let view = 0, main = null;
  const btn = (t, f, c) => { const b = h('button', c, t); b.onclick = f; bar.append(b); };
  const paint = () => { bar.innerHTML = ''; if (view) btn(L.back, () => leaf(view - 1), ''); if (view < sheets.length - 1) btn(L.fwd, () => leaf(view + 1), 'cta'); else if (main) btn(...main); bar.animate([{ opacity: 0 }, { opacity: 1 }], 300); };
  const leaf = async to => { bar.innerHTML = ''; const a = sheets[view], b = sheets[to], on = to > view, o = { duration: RM ? 1 : 620, easing: 'cubic-bezier(.3,.7,.3,1)' }; view = to; sfx.whoosh(); if (on) root.insertBefore(b, hand); else root.insertBefore(b, a.nextSibling); anim(a, on ? OUT : [...IN].reverse(), o).then(x => { a.remove(); x.cancel(); }); (await anim(b, on ? IN : [...OUT].reverse(), o)).cancel(); if (alive) paint(); };
  const tap = label => new Promise(res => { main = [label, () => { main = null; bar.innerHTML = ''; res(); }, 'cta']; paint(); });
  let speed = 0; const chars = text.replace(/\s/g, '').length, cps = chars > 700 ? 19 : chars > 350 ? 16 : 12;

  for (let n = 0; n < pages.length && alive; n++) {
    const page = pages[n], old = sheet; sheet = h('div', 'sheet'); sheet.style.backgroundImage = `url(${U.paper})`; const cv = h('canvas'), lc = h('canvas'); cv.width = W * R; cv.height = H * R; lc.style.cssText = 'inset:auto'; sheet.append(cv, lc); if (read) sheet.style.visibility = 'hidden'; sheets.push(sheet); view = n; root.insertBefore(sheet, hand); const x = cv.getContext('2d'), lx = lc.getContext('2d');
    if (read) old?.remove(); else { sfx.whoosh(); if (old) anim(old, OUT, { duration: 650, easing: 'cubic-bezier(.6,0,.8,.5)' }).then(x => { old.remove(); x.cancel(); }); }
    if (!read) await anim(sheet, IN, { duration: RM ? 1 : 950, easing: 'cubic-bezier(.2,.9,.3,1)' }).then(a => a.cancel()); const r = sheet.getBoundingClientRect(); ox = r.left; oy = r.top;
    if (page.length && !skip_()) { skip = false; bar.innerHTML = ''; const b = h('button', '', L.skip); b.onclick = () => { skip = true; }; bar.append(b); }
    for (let li = 0; li < page.length && alive; li++) {
      const { rtl, line } = page[li], y = Y0 + li * lh; if (!line.length) { await wait(260); continue; }
      for (const o of line) {
        if (!alive) return; const left = rtl ? X1 - o.x - o.w : X0 + o.x, g = ink(o.t, font, px, R, rtl, skip), by = y + Math.sin(left * 1.7 + li * 2.3) * px * .035, tx = left - g.pad, ty = by - g.base; if (!speed) speed = px * 2.05 * cps;
        if (!skip) {
          lc.width = g.glyph.width; lc.height = g.glyph.height; lc.style.left = tx + 'px'; lc.style.top = ty + 'px'; lc.style.width = g.w + 'px'; lc.style.height = g.h + 'px'; const mk = document.createElement('canvas'); mk.width = lc.width; mk.height = lc.height; const mx = mk.getContext('2d'); mx.scale(R, R); mx.lineWidth = px * .19; mx.lineCap = mx.lineJoin = 'round';
          for (const p of g.st) {
            if (skip || !alive) break; const d = Math.hypot(ox + tx + p[0][0] - hx, oy + ty + p[0][1] - hy); await glide(ox + tx + p[0][0], oy + ty + p[0][1], d > W * .4 ? 340 : 28 + d * .9); let i = 0, last = performance.now(), budget = 0, snd = 0;
            mx.beginPath(); mx.moveTo(p[0][0], p[0][1]); mx.lineTo(p[0][0] + .01, p[0][1]); mx.stroke();
            while (i < p.length - 1 && !skip && alive) { await frame(); const now = performance.now(), dt = Math.min(50, now - last); last = now; budget += speed * dt / 1000; mx.beginPath(); mx.moveTo(p[i][0], p[i][1]); while (i < p.length - 1 && budget > 0) { budget -= Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]); i++; mx.lineTo(p[i][0], p[i][1]); } mx.stroke();
              lx.globalCompositeOperation = 'source-over'; lx.clearRect(0, 0, lc.width, lc.height); lx.drawImage(mk, 0, 0); lx.globalCompositeOperation = 'source-in'; lx.drawImage(g.glyph, 0, 0); hx = ox + tx + p[i][0]; hy = oy + ty + p[i][1]; place(); snd += dt; if (snd > 55) { snd = 0; sfx.pen(1); } }
          }
        }
        x.drawImage(g.glyph, tx * R, ty * R); lc.width = 1; await wait(/[.!?…]$/.test(o.t) ? 340 : /[,;:]$/.test(o.t) ? 170 : 24);
      }
    }
    if (n < pages.length - 1 && !read) { await away(); await tap(L.turn); }
  }
  if (!alive) return; skip = skip_(); bar.innerHTML = '';

  /* he draws half the heart, she draws the rest */
  const last = pages.at(-1), cy = Math.min(612, Math.max(300, last.length ? (Y0 + (last.length - 1) * lh) / H * 812 + 122 : 380)), ns = 'http://www.w3.org/2000/svg', sv = document.createElementNS(ns, 'svg'); sv.setAttribute('viewBox', '0 0 608 812'); sv.setAttribute('class', 'ht'); sheet.append(sv);
  const mkp = (d, c, tr) => { const p = document.createElementNS(ns, 'path'); p.setAttribute('d', d); p.setAttribute('class', c); (tr || G).append(p); return p; }, G = document.createElementNS(ns, 'g'); G.setAttribute('transform', `translate(304 ${cy})`); sv.append(G);
  const LEFT = 'M0,-30C-16,-76 -84,-78 -86,-20C-87,24 -34,52 0,90', RIGHT = 'M0,-30C16,-76 84,-78 86,-20C87,24 34,52 0,90', a = mkp(LEFT, 'solid'), len = a.getTotalLength(), k = W / 608, at = p => [ox + (304 + p.x) * k, oy + (cy + p.y) * k]; a.style.strokeDasharray = len; a.style.strokeDashoffset = len;
  if (!read) {
  await glide(...at(a.getPointAtLength(0)), 420); const t0 = performance.now(); for (;;) { const q = skip ? 1 : Math.min(1, (performance.now() - t0) / 1500), e = q * q * (3 - 2 * q); a.style.strokeDashoffset = len * (1 - e); [hx, hy] = at(a.getPointAtLength(len * e)); place(); if (Math.random() < .3) sfx.pen(1); if (q >= 1 || !alive) break; await frame(); } await away(); if (!alive) return;
  const dash = mkp(RIGHT, 'dash'), N = 44, pts = [...Array(N)].map((_, i) => dash.getPointAtLength(dash.getTotalLength() * i / (N - 1))), hit = new Set(), tx = document.createElementNS(ns, 'text'); tx.setAttribute('y', 134); tx.textContent = L.heart; G.append(tx); dash.animate([{ strokeOpacity: .2 }, { strokeOpacity: 1 }], { duration: 900, iterations: Infinity, direction: 'alternate' }); live.textContent = L.heart;
  paint(); await new Promise(res => {
    const fin = () => { if (sv.done) return; sv.done = 1; main = null; bar.innerHTML = ''; res(); }; const touch = (px_, py_) => { const b = sv.getBoundingClientRect(), qx = (px_ - b.left) / b.width * 608 - 304, qy = (py_ - b.top) / b.height * 812 - cy; pts.forEach((p, i) => { if (!hit.has(i) && Math.hypot(p.x - qx, p.y - qy) < 30) { hit.add(i); const c = pts[Math.max(0, i - 1)], d = pts[Math.min(N - 1, i + 1)]; mkp(`M${c.x} ${c.y}L${p.x} ${p.y}L${d.x} ${d.y}`, 'solid'); sfx.pen(2); } }); if (hit.size > N * .86) fin(); };
    let on = false, lx, ly; sv.onpointerdown = e => { on = true; sv.setPointerCapture(e.pointerId); lx = e.clientX; ly = e.clientY; touch(lx, ly); }; sv.onpointermove = e => { if (!on) return; const s = Math.ceil(Math.hypot(e.clientX - lx, e.clientY - ly) / 6) || 1; for (let i = 1; i <= s; i++) touch(lx + (e.clientX - lx) * i / s, ly + (e.clientY - ly) * i / s); lx = e.clientX; ly = e.clientY; }; sv.onpointerup = sv.onpointercancel = () => on = false;
    const t = setTimeout(() => { if (alive && !sv.done) { main = ['Finish it for me', fin, '']; if (view === sheets.length - 1 && !bar.querySelector('.cta')) paint(); } }, 9000); life.off.push(() => clearTimeout(t));
  });
  }
  G.innerHTML = ''; const full = mkp(LEFT + 'M0,-30C16,-76 84,-78 86,-20C87,24 34,52 0,90', 'solid'); full.style.fill = '#c2264b'; full.style.fillOpacity = 0; const done_ = document.createElementNS(ns, 'text'); done_.setAttribute('y', 134); done_.textContent = L.done; G.append(done_); finished?.(); if (read) { full.style.fillOpacity = 1; sheet.style.visibility = ''; for (const q of sheets) q.style.visibility = ''; sfx.whoosh(); (await anim(sheet, IN, { duration: RM ? 1 : 950, easing: 'cubic-bezier(.2,.9,.3,1)' })).cancel(); if (!alive) return; await tap(L.next); return done(); }
  sfx.chime(); navigator.vibrate?.([20, 60, 20, 60, 80]);
  full.animate([{ fillOpacity: 0, transform: 'scale(1)' }, { fillOpacity: 1, transform: 'scale(1.16)', offset: .4 }, { fillOpacity: 1, transform: 'scale(1)' }], { duration: 900, fill: 'both', easing: 'ease-out' }); const o = sheet.getBoundingClientRect();
  if (!RM) for (let i = 0; i < 22; i++) { const s = h('div', '', '<svg viewBox="0 0 32 32" width="100%"><path fill="#c2264b" d="M16 28C5 20 2 14 4 9c2-5 9-5 12 0 3-5 10-5 12 0 2 5-1 11-12 19z"/></svg>'), z = 12 + Math.random() * 22, g = Math.random() * 6.28, v = 90 + Math.random() * 190; s.style.cssText = `position:absolute;pointer-events:none;width:${z}px;left:${o.left + o.width / 2 - z / 2}px;top:${o.top + cy * k}px`; root.append(s); anim(s, [{ transform: 'scale(.2)', opacity: 1 }, { transform: `translate(${Math.cos(g) * v}px,${Math.sin(g) * v - 90}px) rotate(${Math.random() * 90 - 45}deg)`, opacity: 1, offset: .6 }, { transform: `translate(${Math.cos(g) * v * 1.15}px,${Math.sin(g) * v + 20}px)`, opacity: 0 }], { duration: 1500 + Math.random() * 700, easing: 'cubic-bezier(.1,.7,.4,1)' }).then(() => s.remove()); }
  await sleep(1500); if (!alive) return; await tap(L.next); done();
}
