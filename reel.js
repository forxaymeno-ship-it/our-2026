// Plays a clip without the phone's own video player: the frames are decoded here and painted on a canvas, the sound is a separate audio file.
// Every picture is a canvas, so a masked, tilted card can never turn it black. Older browsers without VideoDecoder paint from a hidden <video> instead.
const TICKET = new Path2D('M22 2H288A20 20 0 0 0 308 22V356A14 14 0 0 0 308 384V478A20 20 0 0 0 288 498H22A20 20 0 0 0 2 478V384A14 14 0 0 0 2 356V22A20 20 0 0 0 22 2Z');

export function parse(b) {
  const d = new DataView(b), n4 = o => d.getUint32(o), name = o => String.fromCharCode(d.getUint8(o), d.getUint8(o + 1), d.getUint8(o + 2), d.getUint8(o + 3));
  const kids = ([o, e]) => { const r = {}; while (o + 8 <= e) { let n = n4(o), k = 8; if (n === 1) { n = Number(d.getBigUint64(o + 8)); k = 16; } if (!n) n = e - o; (r[name(o + 4)] ||= []).push([o + k, o + n]); o += n; } return r; };
  for (const tr of kids(kids([0, b.byteLength]).moov[0]).trak) {
    const t = kids(tr), m = kids(t.mdia[0]); if (name(m.hdlr[0][0] + 8) !== 'vide') continue;
    const mh = m.mdhd[0][0], scale = n4(mh + (d.getUint8(mh) ? 20 : 12)), st = kids(kids(m.minf[0]).stbl[0]), sd = st.stsd[0][0] + 8, [a, z] = kids([sd + 86, sd + n4(sd)]).avcC[0];
    const el = t.edts && kids(t.edts[0]).elst?.[0][0], skip = el && !d.getUint8(el) ? Math.max(0, d.getInt32(el + 12)) : 0, table = (k, w) => { const o = st[k][0][0]; return Array.from({ length: n4(o + 4) }, (_, i) => Array.from({ length: w }, (_, j) => n4(o + 8 + (i * w + j) * 4))); };
    const zo = st.stsz[0][0], one = n4(zo + 4), n = n4(zo + 8), size = i => one || n4(zo + 12 + i * 4), dts = [], cts = []; let c = 0;
    for (const [k, x] of table('stts', 2)) for (let i = 0; i < k; i++) { dts.push(c); c += x; } if (st.ctts) for (const [k, x] of table('ctts', 2)) for (let i = 0; i < k; i++) cts.push(x | 0);
    const key = st.stss && new Set(table('stss', 1).map(x => x[0] - 1)), off = st.co64 ? Array.from({ length: n4(st.co64[0][0] + 4) }, (_, i) => Number(d.getBigUint64(st.co64[0][0] + 8 + i * 8))) : table('stco', 1).map(x => x[0]), sc = table('stsc', 3), s = [];
    for (let i = 0, ch = 0, r = 0; ch < off.length && i < n; ch++) { while (r + 1 < sc.length && sc[r + 1][0] <= ch + 1) r++; let p = off[ch]; for (let j = 0; j < sc[r][1] && i < n; j++, i++) { s.push({ o: p, n: size(i), ts: Math.round((dts[i] + (cts[i] || 0) - skip) / scale * 1e6), key: !key || key.has(i) }); p += size(i); } }
    const hex = i => d.getUint8(a + i).toString(16).padStart(2, '0');
    return { s, dur: c / scale, cfg: { codec: 'avc1.' + hex(1) + hex(2) + hex(3), codedWidth: d.getUint16(sd + 32), codedHeight: d.getUint16(sd + 34), description: new Uint8Array(b, a, z - a) } };
  }
}

export function reel(bytes, { audio, still, loop = true, loud = false, muted = true, pos = [.5, .5], ticket = false, shade = 0 } = {}) {
  const c = document.createElement('canvas'), x = c.getContext('2d'), img = new Image(), say = t => { c.dispatchEvent(new Event(t)); c['on' + t + 'ed']?.(); };
  let film = null, dec = null, el = null, au = null, q = [], i = 0, base = 0, T = 0, last = 0, raf = 0, paused = true, ended = false, rate = 1, cur = null, fresh = false, dog = 0, gone = false, back = false, flushed = false;
  c.className = 'reel' + (loud ? ' loud' : ''); c.how = 'still'; c.why = ''; c.painted = 0;
  let solo = false; try { film = parse(bytes); solo = film.s.every(f => f.key); } catch (e) { c.why = 'parse: ' + e.message; }
  if (audio) { au = new Audio(audio); au.preload = 'auto'; au.muted = muted; }

  const paint = s => {
    const w = c.clientWidth, h = c.clientHeight; if (!w || !h) return; const k = Math.min(devicePixelRatio || 1, 2.25), W = Math.round(w * k), H = Math.round(h * k); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    const sw = s && (s.displayWidth || s.videoWidth || s.naturalWidth), sh = s && (s.displayHeight || s.videoHeight || s.naturalHeight); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H); x.save();
    if (ticket) { x.scale(W / 310, H / 500); x.clip(TICKET); x.setTransform(1, 0, 0, 1, 0, 0); } x.fillStyle = '#1a0510'; x.fillRect(0, 0, W, H);
    if (sw) { const z = Math.max(W / sw, H / sh); x.drawImage(s, (W - sw * z) * pos[0], (H - sh * z) * pos[1], sw * z, sh * z); }
    if (shade) { const g = x.createLinearGradient(0, 0, 0, H); for (const [o, a] of [[0, .6], [.26, 0], [.52, 0], [1, .73]]) g.addColorStop(o, `rgba(0,0,0,${a * shade})`); x.fillStyle = g; x.fillRect(0, 0, W, H); } x.restore();
  };
  const again = () => { try { paint(cur || (el && el.readyState > 1 ? el : img)); } catch (e) { c.why = 'paint: ' + e.message; } };
  img.onload = () => { if (!cur) again(); }; if (still) img.src = still; new ResizeObserver(again).observe(c);

  const drop = () => { q.forEach(f => f.close()); q = []; }, shut = () => { drop(); if (dec && dec.state !== 'closed') dec.close(); dec = null; };
  const spare = why => { if (el || gone) return; c.why ||= why; c.how = 'element'; shut(); el = document.createElement('video'); el.muted = true; el.defaultMuted = true; el.playsInline = true; el.setAttribute('playsinline', ''); el.setAttribute('muted', ''); el.loop = loop; el.preload = 'auto'; el.src = URL.createObjectURL(new Blob([bytes], { type: 'video/mp4' })); if (!paused) go(); };
  const go = () => el.play().then(() => { if (paused) el.pause(); }, e => { if (e.name !== 'AbortError' && !paused) { c.why += ' play: ' + e.name; c.pause(); } });
  const open = () => {   // starts decoding at the last complete picture before T
    shut(); c.how = 'codec'; flushed = false; const at = film.s, l = loop ? T % film.dur : T; base = Math.round((T - l) * 1e6); i = 0; for (let k = 0; k < at.length; k++) if (at[k].key && at[k].ts <= l * 1e6 + 1) i = k;
    const me = dec = new VideoDecoder({ output: f => { if (me !== dec) return f.close(); let k = q.length; while (k && q[k - 1].timestamp > f.timestamp) k--; q.splice(k, 0, f); }, error: e => { if (me === dec) { dec = null; drop(); spare('codec: ' + e.message); } } }); dec.configure(film.cfg);
  };
  const feed = () => { const s = film.s; while (dec && dec.state === 'configured' && dec.decodeQueueSize + q.length < 7 && i < s.length && s[i].ts + base < T * 1e6 + 4e5) { const f = s[i++], late = solo && i < s.length && f.ts + base < T * 1e6 - 6e4; if (!late) dec.decode(new EncodedVideoChunk({ type: f.key ? 'key' : 'delta', timestamp: f.ts + base, data: new Uint8Array(bytes, f.o, f.n) }));   // a slow phone skips pictures instead of falling behind the sound
    if (i === s.length) { if (loop) { i = 0; base += Math.round(film.dur * 1e6); } else if (!flushed) { flushed = true; dec.flush().catch(() => {}); } } } };
  const end = () => { paused = true; ended = true; cancelAnimationFrame(raf); au?.pause(); say('pause'); say('end'); };
  const tick = now => {
    raf = requestAnimationFrame(tick); const dt = Math.min(.1, (now - last) / 1000); last = now;
    if (el) { el.playbackRate = rate; if (el.readyState > 1) { again(); if (el.currentTime !== T) c.painted++; T = el.currentTime; if (au && !au.seeking && (au.ended ? loop : Math.abs(au.currentTime - T) > .3)) { au.currentTime = T; if (au.paused) au.play().catch(() => {}); } } if (el.ended && !loop) end(); return; }
    if (!dec) return; try { feed(); } catch (e) { return spare('feed: ' + e.message); } if (fresh && !q.length) return;   // wait for the first picture
    const was = T; if (fresh) { fresh = false; if (au) au.currentTime = loop ? T % film.dur : T; } else T += dt * rate; let f = null; while (q.length && q[0].timestamp <= T * 1e6 + 2000) { f?.close(); f = q.shift(); } if (f) { cur?.close?.(); cur = f; again(); c.painted++; } else if (!q.length && !flushed) T = was;
    if (au && !au.paused && !au.seeking && au.currentTime > .05) { const l = loop ? T % film.dur : T; if (Math.abs(au.currentTime - l) > .18 && au.currentTime < film.dur - .2 && l < film.dur - .2) { if (au.currentTime > l) T += au.currentTime - l; else au.currentTime = l; } }
    if (loop) { if (au && Math.floor(T / film.dur) > Math.floor(was / film.dur)) { au.currentTime = 0; au.play().catch(() => {}); } } else if (T >= film.dur) end();
  };
  c.play = () => {
    if (gone) return Promise.resolve(); if (ended) { T = 0; if (el) el.currentTime = 0; shut(); if (au) au.currentTime = 0; } ended = false; const first = paused; paused = false; back = false;
    if (!el && (!film || !('VideoDecoder' in window))) spare(film ? 'no VideoDecoder' : ''); else if (el) go(); else if (!dec || dec.state === 'closed') { try { open(); fresh = true; } catch (e) { spare('open: ' + e.message); } }
    if (au) { au.muted = muted; au.play().catch(e => { c.why += ' sound: ' + e.name; }); } last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(tick);
    clearTimeout(dog); const n = c.painted, watch = () => { if (paused || document.hidden || c.painted > n) return; if (!el) { spare('no picture'); dog = setTimeout(watch, 3000); } else c.pause(); }; dog = setTimeout(watch, 2500); if (first) say('play'); return Promise.resolve();
  };
  c.pause = () => { if (paused) return; paused = true; cancelAnimationFrame(raf); clearTimeout(dog); el?.pause(); au?.pause(); say('pause'); };
  c.free = () => { gone = true; paused = true; cancelAnimationFrame(raf); clearTimeout(dog); document.removeEventListener('visibilitychange', eye); shut(); cur?.close?.(); cur = null; if (au) { au.pause(); au.removeAttribute('src'); } if (el) { el.pause(); URL.revokeObjectURL(el.src); el.removeAttribute('src'); } };
  const eye = () => { if (document.hidden) { if (!paused) { c.pause(); back = !loud; } } else if (back) c.play(); }; document.addEventListener('visibilitychange', eye);   // she answered a message and came back
  const P = (k, get, set) => Object.defineProperty(c, k, { get, set }); P('paused', () => paused); P('ended', () => ended); P('loop', () => loop); P('playbackRate', () => rate, v => { rate = v; });
  P('muted', () => muted, v => { muted = v; if (au) au.muted = v; }); P('shade', () => shade, v => { shade = v; again(); });
  P('currentTime', () => film && loop && !el ? T % film.dur : T, v => { T = v; ended = false; shut(); if (el) el.currentTime = v; if (au) au.currentTime = v; if (!paused && !el) { open(); fresh = true; } });
  return c;
}
