/* Letter board preview.
   Each letter is a white card tray filled the way the real ones are: whole pieces of food,
   grouped by kind, overlapping a little, never cut off by the edge of the letter.
   The pieces are cut out of photos of real boards and share one picture, assets/img/pieces.webp. */
(() => {
  'use strict';

  // Where each piece sits in pieces.webp: x, y, width, height
  const PIECES = {
    apri: [[497,418,39,39], [474,538,45,26], [202,538,48,27], [191,568,44,21]],
    bberry: [[396,364,63,44], [1,504,62,32], [1,463,57,39]],
    bg: [[236,418,38,42], [150,504,36,31], [127,463,37,37]],
    blue: [[435,504,32,30], [252,538,27,27], [533,463,34,34], [562,504,32,28], [596,504,38,28], [281,538,31,27]],
    carrot: [[1,568,96,25], [65,504,83,32], [1,538,91,28], [314,538,71,27], [188,504,88,31], [278,504,72,31]],
    choc: [[513,364,41,43], [469,504,30,30], [286,463,36,36]],
    corn: [[387,538,85,27], [341,568,49,19]],
    cube: [[556,364,41,43], [51,364,69,51], [303,364,37,45], [164,364,43,47], [1,364,48,52], [60,463,65,38]],
    cuke: [[1,184,76,106]],
    diph: [[186,1,162,171]],
    dipw: [[1,1,183,181]],
    gg: [[461,364,50,44], [1,418,55,43], [122,364,40,48], [276,418,48,42], [407,418,48,40]],
    manch: [[437,1,132,124]],
    olive: [[352,504,37,31], [324,463,32,36]],
    pcube: [[58,418,43,43], [569,463,47,33]],
    pea: [[521,538,100,26], [501,504,59,29], [94,538,64,28]],
    pist: [[392,568,28,19], [237,568,26,20], [265,568,26,20], [422,568,30,18], [134,568,27,23], [163,568,26,22]],
    rasp: [[209,364,45,47], [370,418,35,41], [538,418,56,39], [103,418,45,43], [166,463,42,37], [342,364,52,45], [256,364,45,47]],
    rcube: [[406,463,46,35], [358,463,46,36], [454,463,39,35], [210,463,35,37]],
    rg: [[150,418,39,43], [326,418,42,42], [495,463,36,35], [457,418,38,40], [247,463,37,37], [596,418,37,39], [191,418,43,43]],
    sfold: [[350,1,85,135]],
    sfold2: [[187,184,108,90]],
    straw: [[55,292,49,69], [359,292,53,57], [173,292,81,60], [1,292,52,70], [461,184,59,75], [544,292,57,53], [388,184,71,77], [106,292,65,63], [522,184,67,71]],
    walnut: [[391,504,42,31], [454,568,37,17], [160,538,40,28], [99,568,33,24], [293,568,46,20]],
    fig: [[305,292,52,58], [256,292,47,59]],
    rose: [[79,184,106,98], [297,184,89,87]],
    herb: [[414,292,128,56]]
  };
  const FAMILY = { straw: 'red', rasp: 'red', rg: 'red', gg: 'green', pea: 'green', olive: 'green', bberry: 'dark', blue: 'dark', bg: 'dark', cube: 'cream', pcube: 'cream', rcube: 'cream', walnut: 'nut', pist: 'nut', carrot: 'orange', apri: 'orange' };
  const KINDS = Object.keys(FAMILY);
  // What peeks out from between the pieces, as on the real boards
  const UNDER = { straw: ['choc', 'straw', 'blue'], rasp: ['blue', 'rasp', 'choc'], bberry: ['rasp', 'bberry'], olive: ['olive', 'corn'], carrot: ['carrot'], pcube: ['pcube', 'cube'] };
  const SMALL = ['blue', 'choc', 'pist', 'blue'];

  const SIZE = 300;                 // type size the letters are planned at; everything below is in the same units
  const PAD = 18, TOP = 16, DEEP = 11;
  const RIM = 2.2;                  // half the thickness of the card
  const FONT = `900 ${SIZE}px Archivo, Arial, sans-serif`;
  const BASE = TOP + 212, TALL = BASE + DEEP + 22;
  const STEP = 3;                   // how finely to look for places to put food
  const K = .5;                     // size of the food compared with the letter

  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };
  const pen = canvas(1, 1).getContext('2d');
  const widths = new Map();
  const widthOf = ch => { if (!widths.has(ch)) { pen.font = FONT; widths.set(ch, Math.ceil(pen.measureText(ch).width)); } return widths.get(ch); };
  const random = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  /* ---------- planning: which piece goes where ---------- */

  function outline(c, ch, grow, s = 1) {
    c.font = FONT; c.textBaseline = 'alphabetic'; c.lineJoin = 'miter'; c.miterLimit = 3;
    if (grow > 0) { c.lineWidth = grow * 2; c.strokeText(ch, PAD, BASE); }
    c.fillText(ch, PAD, BASE);
    if (grow < 0) { c.save(); c.globalCompositeOperation = 'destination-out'; c.lineWidth = -grow * 2; c.strokeText(ch, PAD, BASE); c.restore(); }
  }

  // How far every point inside the tray is from the nearest wall
  function depth(inside, W, H) {
    const d = new Float32Array(W * H), D = Math.SQRT2;
    for (let i = 0; i < d.length; i++) d[i] = inside[i] ? 1e4 : 0;
    for (let y = 1; y < H; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (d[i]) d[i] = Math.min(d[i], d[i - 1] + 1, d[i - W] + 1, d[i - W - 1] + D, d[i - W + 1] + D); }
    for (let y = H - 2; y >= 0; y--) for (let x = W - 2; x > 0; x--) { const i = y * W + x; if (d[i]) d[i] = Math.min(d[i], d[i + 1] + 1, d[i + W] + 1, d[i + W + 1] + D, d[i + W - 1] + D); }
    return d;
  }

  // And how far a point outside is from the tray, so food may lap over the card a little
  function reach(inside, W, H) { const out = new Uint8Array(W * H); for (let i = 0; i < out.length; i++) out[i] = inside[i] ? 0 : 1; return depth(out, W, H); }

  const plans = new Map();
  function plan(ch, spot, last) {
    const key = ch + spot;
    if (plans.has(key)) { const p = plans.get(key); Object.assign(last, p.after); return p; }
    const rnd = random(ch.charCodeAt(0) * 977 + spot * 7919 + 5);
    const pick = a => a[rnd() * a.length | 0];
    const mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const W = widthOf(ch) + PAD * 2, H = TALL;
    const c = canvas(W, H).getContext('2d', { willReadFrequently: true });
    outline(c, ch, -RIM);
    const px = c.getImageData(0, 0, W, H).data;
    const inside = new Uint8Array(W * H), taken = new Uint8Array(W * H), cover = new Uint8Array(W * H);
    for (let i = 0; i < inside.length; i++) inside[i] = px[i * 4 + 3] > 127 ? 1 : 0;
    const far = depth(inside, W, H), gap = reach(inside, W, H);
    const spots = []; for (let y = 1; y < H; y += STEP) for (let x = 1; x < W; x += STEP) if (inside[y * W + x]) spots.push(y * W + x);
    if (!spots.length) return null;
    const widest = Math.max(...spots.map(i => far[i]));
    const usual = far[spots.map(i => i).sort((a, b) => far[a] - far[b])[spots.length * .93 | 0]];
    // May food reach this point? A little over the card is fine.
    const ok = (x, y, over = 2.5) => { const X = Math.round(x), Y = Math.round(y); return X > 0 && Y > 0 && X < W - 1 && Y < H - 1 && gap[Y * W + X] <= over; };
    const stamp = (map, p, grow) => { const co = Math.cos(p.a), si = Math.sin(p.a), a = p.w / 2 * grow, b = p.h / 2 * grow, r = Math.ceil(Math.hypot(a, b)); for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const u = (x * co + y * si) / a, v = (y * co - x * si) / b; if (p.box ? Math.abs(u) <= 1 && Math.abs(v) <= 1 : u * u + v * v <= 1) { const X = Math.round(p.x + x), Y = Math.round(p.y + y); if (X >= 0 && Y >= 0 && X < W && Y < H) map[Y * W + X] = 1; } } };
    const sets = [], over = [], under = [], extra = [];

    // 1. A dip where the letter is widest, in about half the letters
    let rows = 0;
    if (widest > usual * 1.12 && !last.dip && rnd() < .85) {
      const best = mix(spots.filter(i => far[i] > widest - 1.5))[0], kind = last.dips++ % 2 ? 'diph' : 'dipw', s = PIECES[kind][0];
      const size = Math.min(s[2] * K, widest * 2 + 3), p = { s, x: best % W, y: best / W | 0, w: size, h: size * s[3] / s[2], a: rnd() * 6.3 };
      sets.push(p); stamp(taken, p, .9); stamp(cover, p, 1); last.dip = true;
    } else last.dip = false;

    // 2. Set pieces that run right across a straight part: folded salami, sliced cucumber, cheese
    const across = mix(['sfold', 'cuke', 'manch', 'rose', rnd() < .4 && 'sfold2']).filter(k => k && k !== last.kind);
    const want = spots.length * 4 > 15000 ? 3 : 2;
    for (const kind of across) {
      if (rows >= want) break;
      const s = pick(PIECES[kind]), wide = kind === 'sfold2' ? s[3] : s[2], long = kind === 'sfold2' ? s[2] : s[3];
      let tries = 0;
      for (const i of mix(spots.filter(i => far[i] > usual * .86 && far[i] < usual * 1.12)).slice(0, 90)) {
        const x = i % W, y = i / W | 0, fit = Math.min(1.12, (far[i] * 2 + 1) / (wide * K));
        if (fit < .68) continue;
        const w = wide * K * fit, l = long * K * fit;
        if (kind === 'rose') {
          const p = { s, x, y, w: s[2] * K * fit * .98, h: s[3] * K * fit * .98, a: rnd() * 6.3 };
          let clear = true; for (let t = 0; t < 12 && clear; t++) { const X = x + Math.cos(t * .5236) * w * .48, Y = y + Math.sin(t * .5236) * w * .48; clear = ok(X, Y) && !taken[Math.round(Y) * W + Math.round(X)]; }
          if (!clear) continue;
          sets.push(p); stamp(taken, p, .84); stamp(cover, p, .92); rows++; break;
        }
        const start = rnd() * 12 | 0; let placed = false;
        for (let t = 0; t < 12 && !placed; t++) {
          const a = (start + t) % 12 * Math.PI / 12, co = Math.cos(a), si = Math.sin(a); let clear = true;
          for (let v = -1; v <= 1 && clear; v += .25) for (const u of [-1, 0, 1]) { const X = x + u * w * .49 * co - v * l * .5 * si, Y = y + u * w * .49 * si + v * l * .5 * co; if (!ok(X, Y, 3) || taken[Math.round(Y) * W + Math.round(X)]) { clear = false; break; } }
          if (!clear) continue;
          const flip = rnd() < .5 ? Math.PI : 0, p = { s, x, y, w: s[2] * K * fit, h: s[3] * K * fit, a: a + flip + (kind === 'sfold2' ? Math.PI / 2 : 0), box: true };
          sets.push(p); stamp(taken, p, .86); stamp(cover, p, .97); rows++; placed = true; last.kind = kind;
        }
        if (placed || ++tries > 60) break;
      }
    }

    // 3. Share the rest out into patches, one kind of food each, no two alike side by side
    const G = 3, gw = Math.ceil(W / G), gh = Math.ceil(H / G), open = new Uint8Array(gw * gh); 
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { const i = Math.min(H - 1, y * G + 1) * W + Math.min(W - 1, x * G + 1); if (inside[i] && !taken[i]) { open[y * gw + x] = 1; } }
    const zone = new Int16Array(gw * gh).fill(-1), away = new Float32Array(gw * gh).fill(1e6), cells = []; for (let i = 0; i < open.length; i++) if (open[i]) cells.push(i);
    const flood = (from, n) => { away[from] = 0; zone[from] = n; let q = [from]; while (q.length) { const next = []; for (const i of q) for (const j of [i - 1, i + 1, i - gw, i + gw]) if (open[j] && away[j] > away[i] + 1) { away[j] = away[i] + 1; zone[j] = n; next.push(j); } q = next; } };
    let count = 0;
    let from = cells.length ? cells.reduce((a, b) => (b % gw) + (b / gw | 0) < (a % gw) + (a / gw | 0) ? b : a) : 0;
    while (cells.length && count < 24) { flood(from, count++); from = cells.reduce((a, b) => away[b] > away[a] ? b : a); if (away[from] < 21) break; }
    const near = Array.from({ length: count }, () => new Set());
    for (const i of cells) for (const j of [i + 1, i + gw]) if (open[j] && zone[i] !== zone[j]) { near[zone[i]].add(zone[j]); near[zone[j]].add(zone[i]); }
    const kinds = [], used = new Set(last.kinds.slice(-3));
    for (let z = 0; z < count; z++) {
      const beside = [...near[z]].map(n => FAMILY[kinds[n]]), list = mix([...KINDS]);
      const k = list.find(k => !used.has(k) && !beside.includes(FAMILY[k])) || list.find(k => !kinds.includes(k) && !beside.includes(FAMILY[k])) || list.find(k => !beside.includes(FAMILY[k])) || list[0];
      kinds.push(k); used.add(k);
    }
    last.kinds = kinds;

    // 4. Pack each patch, working along it so the pieces nestle together
    const body = p => { const long = Math.max(p.w, p.h), r = Math.min(p.w, p.h) / 2, n = Math.max(1, Math.round(long / r / 1.3) - 1), a = p.a + (p.h > p.w ? Math.PI / 2 : 0), out = []; for (let i = 0; i < n; i++) { const t = n < 2 ? 0 : (i / (n - 1) - .5) * (long - r * 2); out.push([p.x + Math.cos(a) * t, p.y + Math.sin(a) * t, r]); } return out; };
    const fits = (p, over) => { const co = Math.cos(p.a), si = Math.sin(p.a); for (let t = 0; t < 12; t++) { const u = Math.cos(t * .5236) * p.w * .49, v = Math.sin(t * .5236) * p.h * .49; if (!ok(p.x + u * co - v * si, p.y + u * si + v * co, over)) return false; } return true; };
    const hits = (b, all, k) => { for (const q of all) for (const [x, y, r] of q.body) for (const [X, Y, R] of b) { const m = (r + R) * k; if ((x - X) * (x - X) + (y - Y) * (y - Y) < m * m) return true; } return false; };
    const inSet = b => b.some(([x, y]) => taken[Math.round(y) * W + Math.round(x)]);
    const make = (kind, i, a) => { const s = pick(PIECES[kind]), g = K * (.92 + rnd() * .16); return { s, x: i % W + (rnd() - .5) * STEP, y: (i / W | 0) + (rnd() - .5) * STEP, w: s[2] * g, h: s[3] * g, a }; };
    const long = { carrot: 1, pea: 1 };
    const at = i => zone[((i / W | 0) / G | 0) * gw + ((i % W) / G | 0)];
    const patches = Array.from({ length: count }, () => []); for (const i of spots) { const z = at(i); if (z >= 0) patches[z].push(i); }
    patches.forEach((patch, z) => {
      const kind = kinds[z], lean = rnd() * 6.3, dir = rnd() * 6.3, dx = Math.cos(dir), dy = Math.sin(dir);
      const order = patch.map(i => [(i % W) * dx + (i / W | 0) * dy + rnd() * 6, i]).sort((a, b) => a[0] - b[0]);
      for (const [, i] of order) {
        if (far[i] < 5) continue;
        for (let t = 0; t < (long[kind] ? 5 : 1); t++) {
          const p = make(kind, i, long[kind] ? lean + (t ? t * .63 : 0) + (rnd() - .5) * .5 : kind === 'straw' ? (rnd() - .5) * 2.6 : rnd() * 6.3);
          if (!fits(p, 2.5)) continue;
          p.body = body(p);
          if (hits(p.body, over, long[kind] ? .8 : .84) || inSet(p.body)) continue;
          p.z = z; over.push(p); stamp(cover, p, .9); break;
        }
      }
    });
    // 5. Tuck more underneath wherever the tray still shows
    for (const small of [false, true]) for (const i of mix([...spots])) {
      if (cover[i] || far[i] < 3) continue;
      const z = at(i), kind = small || z < 0 ? pick(SMALL) : pick(UNDER[kinds[z]] || [kinds[z]]);
      const p = make(kind, i, rnd() * 6.3); if (small) { p.w *= .86; p.h *= .86; }
      let good = false;
      for (let t = 0; t < 9 && !good; t++) { if (t) { const a = t * 2.4, r = 2 + t * .9; p.x = i % W + Math.cos(a) * r; p.y = (i / W | 0) + Math.sin(a) * r; } good = fits(p, 2); }
      if (!good) continue;
      stamp(cover, p, .85); under.push(p);
    }
    // 6. A sprig of rosemary or a fig on some letters
    if (rnd() < .6) for (const i of mix(spots.filter(i => far[i] > usual * .7 && !taken[i])).slice(0, 60)) {
      const herb = rnd() < .5, s = pick(PIECES[herb ? 'herb' : 'fig']), p = { s, x: i % W, y: i / W | 0, w: s[2] * K, h: s[3] * K, a: rnd() * 6.3 };
      if (!fits(p, 2.5)) continue;
      extra.push(p); break;
    }
    over.sort((a, b) => a.z - b.z || a.y - b.y);
    const made = { W, H, ch, steps: [...under.map(p => [p, 1]), null, ...sets.map(p => [p, 2]), ...over.map(p => [p, 2]), ...extra.map(p => [p, 2])] };
    made.after = { ...last };
    plans.set(key, made);
    return made;
  }

  /* ---------- drawing ---------- */

  const sheet = new Image();
  let ready = null;
  const load = (src = 'assets/img/pieces.webp') => ready ||= Promise.all([new Promise((yes, no) => { sheet.onload = yes; sheet.onerror = no; sheet.src = src; }), document.fonts ? document.fonts.load(FONT, 'A').catch(() => {}) : 0]);

  // The empty tray: soft shadow, the outside of the walls, the white card edge, then the inside
  function shell(p, s) {
    const w = p.W * s, h = p.H * s, layer = () => { const c = canvas(w, h).getContext('2d'); c.scale(s, s); return c; };
    const tint = (grow, color, dy = 0) => { const c = layer(); c.translate(0, dy); c.fillStyle = c.strokeStyle = color; outline(c, p.ch, grow); return c.canvas; };
    const out = layer(); const put = (im, dx = 0, dy = 0) => out.drawImage(im, dx, dy, p.W, p.H);
    out.save(); out.shadowColor = 'rgba(40,24,20,.34)'; out.shadowBlur = 12 * s; out.shadowOffsetX = 5 * s; out.shadowOffsetY = 9 * s; put(tint(RIM, '#b9b2aa'), 0, DEEP - 2); out.restore();
    out.save(); out.shadowColor = 'rgba(40,24,20,.4)'; out.shadowBlur = 3 * s; out.shadowOffsetY = 1.5 * s; put(tint(RIM, '#c4bdb5'), 0, DEEP); out.restore();
    const side = tint(RIM, '#e2ddd7'); for (let d = DEEP - .5; d > 0; d -= .5) put(side, 0, d);
    const lit = tint(RIM, '#efece8'); for (let d = 3; d > 0; d -= .5) put(lit, 0, d);
    put(tint(RIM, '#fff'));
    put(tint(-RIM, '#ece8e2'));
    const floor = layer(); floor.fillStyle = floor.strokeStyle = '#c9c1b7'; outline(floor, p.ch, -RIM); floor.globalCompositeOperation = 'source-in'; floor.setTransform(1, 0, 0, 1, 0, 0); floor.drawImage(tint(-RIM, '#bbb1a6', 7), 0, 0); put(floor.canvas);
    return out;
  }
  function drop(c, [p, level], s) {
    c.save();
    c.shadowColor = level > 1 ? 'rgba(24,8,4,.62)' : 'rgba(24,8,4,.5)'; c.shadowBlur = (level > 1 ? 3 : 2) * s; c.shadowOffsetX = .5 * s; c.shadowOffsetY = 1.3 * s;
    c.translate(p.x, p.y); c.rotate(p.a);
    c.drawImage(sheet, p.s[0], p.s[1], p.s[2], p.s[3], -p.w / 2, -p.h / 2, p.w, p.h);
    c.restore();
  }
  // Darken what lies underneath before the top pieces go on
  function shade(c, p) { const t = canvas(c.canvas.width, c.canvas.height).getContext('2d'); t.setTransform(c.getTransform()); t.fillStyle = t.strokeStyle = 'rgba(28,10,6,.3)'; outline(t, p.ch, -RIM + 1.5); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(t.canvas, 0, 0); c.restore(); }

  function fill(p, s, slow) {
    const c = shell(p, s), todo = p.steps; let i = 0;
    const go = upTo => { for (; i < upTo; i++) todo[i] ? drop(c, todo[i], s) : shade(c, p); };
    if (!slow) go(todo.length);
    else { const t0 = performance.now() + slow, run = now => { if (!c.canvas.isConnected && now > t0 + 100) return; go(Math.ceil(todo.length * Math.min(1, Math.max(0, (now - t0) / 750)))); if (i < todo.length) requestAnimationFrame(run); }; requestAnimationFrame(run); }
    return c.canvas;
  }

  window.LetterTrays = { load, plan, fill, widthOf, PAD, TALL, TOP, DEEP };
})();
