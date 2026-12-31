// The 3D cards: the gold one, the food one, the guitar emblem and the duel. Real layers in real space, tilted by her finger.
const clamp = v => Math.max(-1, Math.min(1, v)), range = n => [...Array(n).keys()];
const HEART = 'M16 28C5 20 2 14 4 9c2-5 9-5 12 0 3-5 10-5 12 0 2 5-1 11-12 19z';

export function tilt(box, el, { loop, RM, max = 17 }) {               // follows the finger, then drifts on its own
  let tx = 0, ty = 0, x = 0, y = 0, last = -1e9, lt = 0;
  const mv = e => { const b = box.getBoundingClientRect(); tx = clamp((e.clientX - b.left) / b.width * 2 - 1); ty = clamp((e.clientY - b.top) / b.height * 2 - 1); last = performance.now(); };
  box.addEventListener('pointermove', mv); box.addEventListener('pointerdown', mv);
  loop(t => {
    const k = 1 - Math.exp(-Math.min(50, t - lt) / 130); lt = t; if (t - last > 1200) { tx = RM ? 0 : Math.sin(t / 1300) * .62; ty = RM ? 0 : Math.cos(t / 1900) * .4; }
    x += (tx - x) * k; y += (ty - y) * k; el.style.transform = `rotateY(${x * max}deg) rotateX(${-y * max * .75}deg)`; el.style.setProperty('--mx', x.toFixed(3)); el.style.setProperty('--my', y.toFixed(3));
  });
}
const deep = (txt, cls, n = 8) => `<span class="deep ${cls}">${range(n).map(i => `<i ${i < n - 1 ? 'aria-hidden="true"' : 'class="top"'} style="transform:translateZ(${((i - n + 1) * .022).toFixed(3)}em)">${txt}</i>`).join('')}</span>`;
const slab = (cls, n, gap) => range(n).map(i => `<i class="${cls}" style="transform:translateZ(${-(i + 1) * gap}px)"></i>`).join('');
const layers = el => { const l = [...el.querySelectorAll('i')]; return { set textContent(v) { for (const i of l) i.textContent = v; } }; };

/* ---------- the gold card ---------- */
const TICKET = 'M22 2H288A20 20 0 0 0 308 22V356A14 14 0 0 0 308 384V478A20 20 0 0 0 288 498H22A20 20 0 0 0 2 478V384A14 14 0 0 0 2 356V22A20 20 0 0 0 22 2Z';
const FOIL = (() => {                                                  // cut-metal facets, always the same ones
  let r = 11; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647, W = 5, H = 8, P = range(H + 1).map(y => range(W + 1).map(x => [x * 62 + (x % W ? (rnd() - .5) * 46 : 0), y * 62.5 + (y % H ? (rnd() - .5) * 46 : 0)])), out = [];
  for (const y of range(H)) for (const x of range(W)) { const [a, b, c, d] = [P[y][x], P[y][x + 1], P[y + 1][x + 1], P[y + 1][x]]; for (const t of (x + y) % 2 ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]]) { const v = rnd(); out.push(`<path d="M${t.map(q => q.map(n => n.toFixed(1)).join(' ')).join('L')}Z" fill="${v > .5 ? '#fff3ae' : '#7a4a06'}" opacity="${(v > .5 ? (v - .5) * .84 : (.5 - v) * .56).toFixed(2)}"/>`); } }
  return out.join('');
})();
export function gold(C, X) {
  const d = C.days, e = X.h('div', 'k3');
  e.innerHTML = `<div class="tl goldk"><b class="drop"></b>${slab('gx', 9, 1.7)}<div class="gf"><svg viewBox="0 0 310 500" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="g1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd84f"/><stop offset=".2" stop-color="#e09c12"/><stop offset=".42" stop-color="#ffd447"/><stop offset=".62" stop-color="#cc8406"/><stop offset=".82" stop-color="#ffcf42"/><stop offset="1" stop-color="#b06c04"/></linearGradient></defs><rect width="310" height="500" fill="url(#g1)"/>${FOIL}<path d="${TICKET}" transform="translate(9.3 9) scale(.94 .964)" fill="none" stroke="#7a4a06" stroke-width="1.6" opacity=".55"/><path d="${TICKET}" transform="translate(10.4 10.4) scale(.94 .964)" fill="none" stroke="#fffbe0" stroke-width="1.2" opacity=".8"/></svg><i class="grain"></i><i class="spec"></i><i class="shine"></i></div><svg class="fe ge" viewBox="0 0 310 500" aria-hidden="true"><path d="${TICKET}"/></svg>
<p class="kick">${d.top}</p>${deep('0', 'gnum', 11)}<p class="lab glab">${d.label}</p><p class="gdt">${d.from}<br>to ${d.to}</p><i class="perf"></i></div>`;
  tilt(e, e.firstChild, X); return { e, card: e.firstChild, num: layers(e.querySelector('.gnum')) };
}

/* ---------- the food card ---------- */
const PLATES = [[-1.2, 10, 8.5, 52], [7.2, 9.8, 6.5, 24], [12.8, 10.1, 8, 74], [1.7, 17.2, 6.9, 86], [8.5, 16, 7.5, 46], [15.1, 17.5, 5.7, 30]];
export function food(C, U, X) {
  const d = C.food, e = X.h('div', 'k3');
  e.innerHTML = `<div class="tl foodk"><b class="drop"></b>${slab('fx', 7, 1.8)}<div class="ff"></div><svg class="fe" viewBox="0 0 310 500" aria-hidden="true"><path d="${TICKET}"/></svg><p class="kick">${d.top}</p>${deep(d.big, 'fword', 10)}
${d.plates.map((n, i) => { const [x, y, s, z] = PLATES[i]; return `<button class="plate" aria-label="Spin the plate" style="left:${x}em;top:${y}em;width:${s}em;height:${s}em;transform:translateZ(${z}px)"><span class="bob" style="animation-delay:${-i * .9}s"><i style="transform:translateZ(-5px)"></i><i style="transform:translateZ(-2.5px)"></i><span class="dish"><img src="${U[n]}" alt=""></span></span></button>`; }).join('')}
<div class="flow">${deep('0', 'fnum')}<p class="lab">${d.label}</p></div></div>`;
  e.querySelectorAll('.plate').forEach(p => p.onclick = () => { X.sfx.tick(); X.sfx.whoosh(); p.firstChild.animate([{ transform: 'none' }, { transform: 'translateZ(70px) rotateY(200deg) scale(1.12)', offset: .5 }, { transform: 'rotateY(360deg)' }], { duration: X.RM ? 1 : 900, easing: 'cubic-bezier(.3,.7,.3,1)' }); });
  tilt(e, e.firstChild, { ...X, max: 15 }); return { e, num: layers(e.querySelector('.fnum')) };
}

/* ---------- the guitar emblem ---------- */
const wing = `M150 208C140 186 122 172 96 164C64 154 34 132 6 88C8 116 16 138 30 154C20 152 11 147 2 138C9 160 23 176 44 185C34 188 24 187 13 182C27 199 48 208 74 208C66 214 57 217 45 218C78 230 118 226 150 230ZM140 206C116 200 84 190 58 166C84 180 114 186 140 206Z`;
export function emblem(C, X) {
  const g = C.guitar, stripes = range(17).map(i => { const y = -150 + i * 34; return `<path d="M155 ${y + 78}C120 ${y + 30} 70 ${y + 22} -10 ${y + 70}M155 ${y + 78}C190 ${y + 30} 240 ${y + 22} 320 ${y + 70}" stroke="${i % 2 ? '#c3132c' : '#c9ccd4'}" stroke-width="${i % 2 ? 1.7 : 1}" opacity="${i % 2 ? .95 : .6}"/>`; }).join('');
  return `<div class="ef"><svg viewBox="0 0 310 500" preserveAspectRatio="none" aria-hidden="true"><rect width="310" height="500" fill="#07070a"/><g fill="none">${stripes}</g><radialGradient id="e1"><stop offset="0" stop-color="#07070a"/><stop offset=".55" stop-color="#07070a" stop-opacity=".9"/><stop offset="1" stop-color="#07070a" stop-opacity="0"/></radialGradient><ellipse cx="155" cy="236" rx="190" ry="128" fill="url(#e1)"/></svg></div>
<svg class="fe" viewBox="0 0 310 500" aria-hidden="true"><path style="stroke:#c9ccd4" d="M22 2H288A20 20 0 0 0 308 22V356A14 14 0 0 0 308 384V478A20 20 0 0 0 288 498H22A20 20 0 0 0 2 478V384A14 14 0 0 0 2 356V22A20 20 0 0 0 22 2Z"/></svg><p class="kick" style="transform:translateZ(26px);color:#fff">${g.top}</p>
${range(6).map(i => `<svg class="em" viewBox="0 0 310 260" ${i < 5 ? 'aria-hidden="true"' : `role="img" aria-label="${g.mark}"`} style="transform:translateZ(${20 + i * 4}px)"><defs><linearGradient id="m${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".42" stop-color="#aeb3bf"/><stop offset=".5" stop-color="#4c505b"/><stop offset=".56" stop-color="#e9ebf0"/><stop offset="1" stop-color="#777c89"/></linearGradient></defs><g fill="${i < 5 ? (i ? '#2a2c33' : '#7d0c1c') : `url(#m${i})`}" stroke="${i < 5 ? 'none' : '#0a0a0d'}" stroke-width="1.6" stroke-linejoin="round" paint-order="stroke"><g transform="translate(5 -84)"><path fill-rule="evenodd" d="${wing}"/><path transform="translate(300 0) scale(-1 1)" fill-rule="evenodd" d="${wing}"/></g>
<path d="M155 14L166 62L190 78L166 90L155 132L144 90L120 78L144 62Z"/><text x="155" y="196" text-anchor="middle" class="emt">${g.mark}</text><path d="M4 214C60 204 110 206 142 216L155 256L168 216C200 206 250 204 306 214C250 212 206 218 176 230L155 258L134 230C104 218 60 212 4 214Z"/></g>${i === 5 ? `<path d="M155 58l8 14 14 4-14 6-8 16-8-16-14-6 14-4z" fill="#c3132c" stroke="#0a0a0d"/>` : ''}</svg>`).join('')}
<p class="esub">${g.sub}</p>`;
}

/* ---------- the duel ---------- */
const back = `<div class="yb"><svg viewBox="0 0 59 86" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="bk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6d1530"/><stop offset=".5" stop-color="#2a1038"/><stop offset="1" stop-color="#0c4a35"/></linearGradient><pattern id="bz" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0H7V7H0Z" fill="none" stroke="#e8c577" stroke-width=".28"/><circle cx="3.5" cy="3.5" r=".75" fill="#e8c577"/></pattern></defs><rect width="59" height="86" fill="url(#bk)"/><rect x="3" y="3" width="53" height="80" rx="2.4" fill="url(#bz)" opacity=".5"/><rect x="3" y="3" width="53" height="80" rx="2.4" fill="none" stroke="#e8c577" stroke-width=".7"/><path d="M29.5 17Q44 27 44 43T29.5 69Q15 59 15 43T29.5 17Z" fill="#1a0a20" stroke="#e8c577" stroke-width=".9"/><path d="M29.5 21.500Q40.5 30 40.5 43T29.5 64.500Q18.5 56 18.5 43T29.5 21.500Z" fill="none" stroke="#e8c577" stroke-width=".35"/><path transform="translate(20.7 34) scale(.55)" d="${HEART}" fill="#c2264b" stroke="#ffe2a6" stroke-width="1.5"/></svg></div>`;
/* our own emblems: rose, crescent guitar moon, spark, joined hearts */
const SIGN = { her: '<path d="M12 21C6 18 3 14 4 9c3 0 5 1 6.5 3C10 8 10.5 5 12 3c1.5 2 2 5 1.5 9C15 10 17 9 20 9c1 5-2 9-8 12Z"/>', him: '<path d="M16.5 3.500A9 9 0 1 0 20.5 15 7.5 7.5 0 0 1 16.5 3.500Z"/>', spell: '<path d="M12 2l2.4 7.600L22 12l-7.6 2.400L12 22l-2.4-7.600L2 12l7.6-2.400Z"/>', fusion: '<path d="M8.5 18C4 14.5 2 12 2 9.200A3.7 3.7 0 0 1 8.5 7a3.7 3.7 0 0 1 3.5-1.400A3.7 3.7 0 0 1 15.5 7 3.7 3.7 0 0 1 22 9.200c0 2.8-2 5.3-6.5 8.800L12 20.500Z"/>' };
const sign = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${SIGN[k]}</svg>`;
// rose vines up both sides of the picture, drawn in card units (1em = 10)
const leaf = (x, y, r, k = 1) => `<path transform="translate(${x} ${y}) rotate(${r}) scale(${k})" d="M0 0C3 -3 8 -3 11 0C8 3 3 3 0 0Z"/>`;
const bud = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M0 -7C5 -7 8 -3 7 1C6 6 2 8 0 8C-2 8 -6 6 -7 1C-8 -3 -5 -7 0 -7Z"/><path class="in" d="M-5 -1C-2 -4 3 -4 4 -1C5 2 1 4 -1 2C-3 0 0 -2 1 0M-6 2C-3 7 4 7 6 1"/></g>`;
const side = `<path class="st" d="M21 193C13 178 27 164 20 146C13 128 27 112 20 94C15 80 22 68 21 58"/>${[[19, 184, -150], [22, 170, -35], [18, 158, -145], [22, 136, -30], [18, 120, -150], [22, 104, -40], [18, 86, -140], [21, 72, -50]].map(a => leaf(...a, .78)).join('')}${bud(21, 54, .72)}`;
const VINE = `<svg class="vn" viewBox="0 0 200 291.5" aria-hidden="true">${side}<g transform="translate(200 0) scale(-1 1)">${side}</g></svg>`;
const face = (c, U) => `<div class="yc ${c.kind}"><div class="yn"><b><span>${c.name}</span></b><i class="sg">${sign(c.kind)}</i></div><div class="lv">${c.level ? sign('fusion').repeat(c.level) : '<span>Spell Card</span>'}</div><div class="ya"><img src="${U[c.img]}" alt=""></div>${VINE}<div class="yt"><div><p class="ys">[ ${c.type} ]</p>${c.mats ? `<p class="mt">${c.mats}</p>` : ''}<p>${c.text}</p></div></div><div class="yd"><small>${c.no}</small>${c.atk ? `<span>ATK <b>${c.atk}</b></span><span>DEF <b>${c.def}</b></span>` : ''}</div>${c.kind === 'fusion' ? '<i class="foil"></i>' : ''}<i class="glint"></i></div>`;

export function duel(C, U, X) {
  const { h, RM, sfx, sleep, anim, after, live } = X, D = C.duel, e = h('div', 'duel'), mat = h('div', 'mat'), say = h('p', 'dsay'), bar = h('div', 'lbar'); e.append(mat, say, bar); let alive = true; X.life.off.push(() => alive = false);
  const put = (el, t) => el.style.transform = t, at = (x, y, s, r = 0) => `translate(calc(var(--yw)*${x}),calc(var(--yw)*${y})) scale(${s}) rotate(${r}deg)`;
  const card = c => { const o = h('div', 'yh', `<div class="yk"><div class="yf">${back}${face(c, U)}</div></div>`); put(o, 'translate(0,120svh) rotate(14deg)'); mat.append(o); const b = o.querySelector('.yn b'), n = b.firstChild, t = o.querySelector('.yt'), q = t.firstChild, fit = () => { const k = b.clientWidth / n.offsetWidth; n.style.transform = k < 1 ? `scaleX(${k})` : ''; for (let z = 1.04; z > .6; z -= .02) { q.style.fontSize = z + 'em'; if (q.offsetHeight <= t.clientHeight) break; } }; fit(); document.fonts.load('700 20px "Alegreya SC"').then(() => document.fonts.load('500 14px Alegreya')).then(fit).catch(() => {}); tilt(o, o.firstChild, { ...X, max: 14 }); return o; };
  const deal = async o => { await sleep(40); sfx.whoosh(); put(o, at(0, 0, 1)); await sleep(RM ? 60 : 760); }, flip = async (o, c) => { if (o.done) return; o.done = 1; sfx.snap(); o.classList.add('up'); live.textContent = `${c.name}. ${c.text}`; await sleep(RM ? 60 : 620); };
  const ask = (t, el) => new Promise(r => { bar.innerHTML = ''; const b = h('button', 'cta', t), go = () => { bar.innerHTML = ''; if (el) { el.onclick = null; el.style.cursor = ''; } r(); }; b.onclick = go; if (el) { el.onclick = go; el.style.cursor = 'pointer'; } bar.append(b); b.animate([{ opacity: 0 }, { opacity: 1 }], 350); });
  const talk = t => { say.textContent = t; say.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], RM ? 1 : 420); };
  (async () => {
    const pic = h('div', 'pola dp', `<img src="${U[D.photo]}" alt="">`); mat.append(pic); talk(D.open); await ask(D.draw, pic); if (!alive) return; anim(pic, [{ transform: 'translate(-50%,-50%) rotate(-4deg)' }, { transform: 'translate(-50%,-160svh) rotate(-30deg)' }], { duration: 520, easing: 'cubic-bezier(.6,0,.9,.5)' }).then(() => pic.remove());
    const a = card(D.her); talk(D.hers); await deal(a); await ask(D.flip, a); if (!alive) return; await flip(a, D.her); await ask(D.mine); if (!alive) return;
    const b = card(D.him); a.style.zIndex = 1; b.style.zIndex = 2; put(a, at(-.3, -.05, .84, -11)); talk(D.his); await deal(b); await flip(b, D.him); await ask(D.cast); if (!alive) return;
    const s = card(D.spell); s.style.zIndex = 3; put(a, at(-.265, -.44, .5, -4)); put(b, at(.265, -.44, .5, 4)); talk(D.spells); await sleep(40); sfx.whoosh(); put(s, at(0, .34, .62)); await sleep(RM ? 60 : 760); await flip(s, D.spell); await ask(D.fuse, s); if (!alive) return;
    /* the fusion */
    talk(''); const v = h('div', 'vortex', '<i></i><i></i>'); mat.prepend(v); X.rays.burst(); X.rise(); navigator.vibrate?.([20, 50, 30, 50, 40, 50, 60]);
    s.animate([{ filter: 'brightness(1)', opacity: 1 }, { filter: 'brightness(2.6)', opacity: 0 }], { duration: RM ? 1 : 700, fill: 'forwards' }); v.animate([{ opacity: 0, transform: 'scale(.2) rotate(0)' }, { opacity: 1, transform: 'scale(1) rotate(500deg)', offset: .7 }, { opacity: 0, transform: 'scale(.05) rotate(900deg)' }], { duration: RM ? 1 : 2100, easing: 'ease-in-out', fill: 'both' });
    const spin = (o, dir) => anim(o, range(13).map(i => { const q = i / 12, r = .514 * (1 - q * q), t = (dir > 0 ? -1.03 : -2.11 - 2.06 * q) - Math.PI * 3.2 * q * q; return { transform: `translate(calc(var(--yw)*${(r * Math.cos(t)).toFixed(3)}),calc(var(--yw)*${(r * Math.sin(t)).toFixed(3)})) scale(${(.5 - .44 * q * q).toFixed(3)}) rotate(${(-540 * q * q).toFixed(0)}deg)`, filter: `brightness(${(1 + q * 2.4).toFixed(2)})` }; }), { duration: RM ? 1 : 1900, easing: 'linear' });
    await Promise.all([spin(a, -1), spin(b, 1)]); if (!alive) return; a.remove(); b.remove(); s.remove(); const fl = h('div', 'flash'); fl.style.zIndex = 9; e.append(fl); fl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 900, easing: 'ease-out', fill: 'both' }); sfx.boom(); sfx.chime(); X.rays.burst(); v.remove();
    const f = card(D.fusion); f.classList.add('up'); f.style.transition = 'none'; put(f, at(0, 0, 1)); live.textContent = `${D.fusion.name}. ${D.fusion.text}`;
    if (!RM) for (const i of range(26)) { const p = h('div', 'spk', `<svg viewBox="0 0 32 32"><path fill="${['#c2264b', '#1f9b6c', '#ffd97a'][i % 3]}" d="${HEART}"/></svg>`), g = i * 6.2832 / 26, r = 34 + i * 17 % 26; mat.prepend(p); anim(p, [{ transform: 'translate(-50%,-50%) scale(.2)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(g) * r}vmin),calc(-50% + ${Math.sin(g) * r * 1.3}vmin)) rotate(${i * 40}deg) scale(1.1)`, opacity: 1, offset: .6 }, { transform: `translate(calc(-50% + ${Math.cos(g) * r * 1.25}vmin),calc(-50% + ${Math.sin(g) * r * 1.5 + 12}vmin)) scale(.6)`, opacity: 0 }], { duration: 1900, easing: 'cubic-bezier(.1,.7,.3,1)' }).then(() => p.remove()); }
    await anim(f, [{ transform: 'scale(.1) rotateY(-900deg)' }, { transform: 'scale(1.08) rotateY(14deg)', offset: .75 }, { transform: 'none' }], { duration: RM ? 1 : 1500, easing: 'cubic-bezier(.15,.8,.3,1)' }).then(x => x.cancel()); if (!alive) return; talk(D.end); await ask(D.next); if (alive) X.next();
  })(); return e;
}
