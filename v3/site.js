/* Amazin Grazin Boards, version 3.
   Prices and serving sizes live in MENU. If a price changes, update it here and in
   index.html (the menu cards, the price buttons and the structured data). */
(() => {
  'use strict';

  const PHONE = '+14054765526';
  const MENU = {
    small:  { name: 'Small board',      many: 'Small boards',      price: 65,  min: 2,  max: 4,  bites: ['grape', 'fig', 'cheddar'] },
    medium: { name: 'Medium board',     many: 'Medium boards',     price: 95,  min: 4,  max: 6,  bites: ['rosebud', 'raspberry', 'apricot'] },
    large:  { name: 'Large board',      many: 'Large boards',      price: 135, min: 8,  max: 10, bites: ['fig', 'rose', 'blackberry'] },
    xl:     { name: 'X-Large board',    many: 'X-Large boards',    price: 215, min: 12, max: 20, bites: ['rose', 'strawberry', 'cheddar'] },
    cups:   { name: 'Charcuterie cup',  many: 'Charcuterie cups',  price: 10,  least: 10,        bites: ['strawberry', 't-olive', 't-mozz'] },
    boxes:  { name: 'Snack box',        many: 'Snack boxes',       price: 15,                    bites: ['blueberry', 'grape', 'rosebud'] },
    tree:   { name: 'Charcuterie tree', quote: true,                                             bites: ['rosemary', 't-salami', 't-grape'] },
    table:  { name: 'Grazing table',    quote: true,                                             bites: ['dip', 'romanesco', 'pumpkin'] }
  };
  const BOARDS = ['small', 'medium', 'large', 'xl'];

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
  const money = n => '$' + n.toLocaleString('en-US');
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const pic = name => `../assets/bites/${name}.webp`;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Runs fn(true) when the element is on screen and fn(false) when it leaves
  const watch = (node, fn) => new IntersectionObserver(e => fn(e[e.length - 1].isIntersecting)).observe(node);

  /* ---------- the order ---------- */

  const KEY = 'grazin-order-v3';
  let order = { items: {}, words: [], tree: [] };
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY));
    if (saved && saved.items && Array.isArray(saved.words)) {
      for (const k in saved.items) if (MENU[k] && saved.items[k] > 0) order.items[k] = Math.min(999, saved.items[k] | 0);
      order.words = saved.words.filter(w => typeof w === 'string').map(clean).filter(Boolean);
      if (Array.isArray(saved.tree)) order.tree = saved.tree.filter(t => typeof t === 'string').slice(0, 12);
    }
  } catch { /* private mode: the order just isn't remembered */ }

  function clean(w) { return w.toUpperCase().replace(/[^A-Z0-9&! ]/g, '').replace(/\s+/g, ' ').trim().slice(0, 8); }
  const listed = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];

  function add(key, qty) {
    const m = MENU[key];
    if (m.quote) order.items[key] = 1;
    else order.items[key] = Math.min(999, Math.max((order.items[key] || 0) + qty, m.least || 1));
    changed();
  }
  function setQty(key, qty) {
    if (qty < (MENU[key].least || 1)) delete order.items[key];
    else order.items[key] = Math.min(999, qty);
    changed(true);
  }
  function changed(calm) {
    try { sessionStorage.setItem(KEY, JSON.stringify(order)); } catch { /* see above */ }
    drawOrder(calm);
    drawMessage();
  }

  // "Added", plus a handful of snacks flying to the order button
  function confirmOn(btn, bites) {
    if (!btn.dataset.label) btn.dataset.label = btn.textContent;
    btn.style.minWidth = btn.offsetWidth + 'px';
    btn.textContent = 'Added!';
    btn.classList.add('done');
    clearTimeout(btn.timer);
    btn.timer = setTimeout(() => { btn.textContent = btn.dataset.label; btn.classList.remove('done'); btn.style.minWidth = ''; delete btn.dataset.label; }, 1500);
    $('#status').textContent = '';
    toss(btn, bites);
  }
  function toss(from, bites) {
    const goal = $$('.order-link').find(a => a.offsetWidth);
    const bump = () => $$('.count').forEach(c => { c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); });
    if (still || !goal || !from.animate) return bump();
    const a = from.getBoundingClientRect(), b = goal.getBoundingClientRect();
    const x0 = a.left + a.width / 2, y0 = a.top + a.height / 2, x1 = b.left + b.width / 2, y1 = b.top + b.height / 2;
    for (let i = 0; i < 9; i++) {
      const size = rand(38, 66), im = el('img', { src: pic(bites[i % bites.length]), alt: '', className: 'flying' });
      im.style.height = size + 'px';
      const at = (x, y, s, r) => `translate(${x - size / 2}px, ${y - size / 2}px) rotate(${r}deg) scale(${s})`;
      const mx = x0 + rand(-190, 190), my = y0 - rand(70, 230), r = rand(-220, 220);
      document.body.append(im);
      const go = im.animate([
        { transform: at(x0, y0, .3, 0), easing: 'cubic-bezier(.1,.7,.3,1)' },
        { transform: at(mx, my, 1.15, r), offset: .45, easing: 'cubic-bezier(.6,0,.8,.4)' },
        { transform: at(x1, y1, .35, r * 2) }
      ], { duration: rand(800, 1150), delay: i * 22, fill: 'both' });
      go.onfinish = () => { im.remove(); bump(); };
      go.oncancel = () => im.remove();
    }
  }

  // A spin of the wheel ends in a food burst that falls off the screen
  function burst(from, bites) {
    if (still || !from.animate) return;
    const a = from.getBoundingClientRect(), x0 = a.left + a.width / 2, y0 = a.top + a.height / 2;
    if (y0 < 0 || y0 > innerHeight) return;
    for (let i = 0; i < 14; i++) {
      const size = rand(34, 64), im = el('img', { src: pic(bites[i % bites.length]), alt: '', className: 'flying' });
      im.style.height = size + 'px';
      const a1 = rand(-Math.PI, 0), d = rand(120, 300), r = rand(-300, 300), x1 = x0 + Math.cos(a1) * d, y1 = y0 + Math.sin(a1) * d;
      const at = (x, y, s, r) => `translate(${x - size / 2}px, ${y - size / 2}px) rotate(${r}deg) scale(${s})`;
      document.body.append(im);
      const go = im.animate([
        { transform: at(x0, y0, .3, 0), easing: 'cubic-bezier(.1,.7,.4,1)' },
        { transform: at(x1, y1, 1.1, r), offset: .35, easing: 'cubic-bezier(.5,0,.9,.6)' },
        { transform: at(x0 + (x1 - x0) * 1.7, innerHeight + 80, 1, r * 2.4) }
      ], { duration: rand(1000, 1500), fill: 'both' });
      go.onfinish = go.oncancel = () => im.remove();
    }
  }

  function drawOrder(calm) {
    const list = $('#lines');
    const active = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.act : null;
    list.replaceChildren();
    list.classList.toggle('calm', !!calm);
    const face = name => el('img', { src: pic(name), alt: '', className: 'pic' });
    for (const key in MENU) {
      const qty = order.items[key];
      if (!qty) continue;
      const m = MENU[key];
      if (m.quote) { list.append(line(m.name, face(m.bites[0]), () => { delete order.items[key]; if (key === 'tree') order.tree = []; changed(true); }, key)); continue; }
      const least = m.least || 1;
      const less = el('button', { type: 'button', textContent: '\u2212', onclick: () => setQty(key, qty - 1) });
      less.setAttribute('aria-label', qty <= least ? `Remove ${m.many}` : `One fewer ${m.name}`);
      less.dataset.act = key + '-less';
      const more = el('button', { type: 'button', textContent: '+', onclick: () => setQty(key, qty + 1) });
      more.setAttribute('aria-label', `One more ${m.name}`);
      more.dataset.act = key + '-more';
      list.append(el('li', {}, face(m.bites[0]), el('b', { textContent: qty > 1 ? m.many : m.name }), el('span', { className: 'qty' }, less, el('span', { textContent: qty }), more), el('span', { className: 'cost', textContent: money(m.price * qty) })));
    }
    order.words.forEach((w, i) => list.append(line(`Letter board: ${w}`, face('raspberry'), () => { order.words.splice(i, 1); changed(true); }, 'word' + i)));

    const n = Object.keys(order.items).reduce((t, k) => t + (MENU[k].least ? 1 : order.items[k]), 0) + order.words.length;
    $$('[data-count]').forEach(c => { c.textContent = n; c.hidden = !n; });
    list.hidden = !n;
    $('#empty').hidden = !!n;
    if (active) { const again = $(`[data-act="${active}"]`, list); if (again) again.focus(); }
  }
  function line(name, face, drop, act) {
    const b = el('button', { type: 'button', className: 'drop', textContent: 'Remove', onclick: drop });
    b.setAttribute('aria-label', 'Remove ' + name);
    b.dataset.act = act;
    return el('li', {}, face, el('b', { textContent: name }), b, el('span', { className: 'cost', textContent: 'Quote' }));
  }

  function message() {
    const f = Object.fromEntries([...new FormData($('#details'))].map(([k, v]) => [k, v.trim()]));
    const out = [];
    const rows = [];
    let total = 0, quoted = false;
    for (const key in MENU) {
      const q = order.items[key], m = MENU[key];
      if (!q) continue;
      if (m.quote) { rows.push(`- ${m.name}${key === 'tree' && order.tree.length ? ' with ' + listed(order.tree) : ''} (please quote)`); quoted = true; }
      else { rows.push(`- ${q} ${q > 1 ? m.many : m.name}, ${money(m.price * q)}`); total += m.price * q; }
    }
    order.words.forEach(w => { rows.push(`- Letter board that says ${w} (please quote)`); quoted = true; });
    out.push(`Hi Casey${f.name ? `, this is ${f.name}` : ''}. ${rows.length ? "I'd like to order:" : "I'd like to ask about an order."}`);
    if (rows.length) out.push(rows.join('\n'));
    if (total) out.push(`Menu total: ${money(total)}${quoted ? ' plus the quoted items' : ''}`);
    const info = [];
    if (f.date) { const [y, m, d] = f.date.split('-').map(Number); info.push('Date: ' + new Date(y, m - 1, d).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })); }
    if (f.people) info.push('People: ' + f.people);
    if (f.place) info.push('Where: ' + f.place);
    if (f.notes) info.push('Notes: ' + f.notes);
    if (f.email) info.push('Please add me to your email list: ' + f.email);
    if (info.length) out.push(info.join('\n'));
    return out.join('\n\n');
  }
  function drawMessage() {
    const text = message();
    $('#bubble').textContent = text;
    $('#send-text').href = `sms:${PHONE}?&body=${encodeURIComponent(text)}`;
  }

  $('#details').addEventListener('input', () => { $('#status').textContent = ''; drawMessage(); });
  $('#details').addEventListener('submit', e => e.preventDefault());
  $('#copy').addEventListener('click', async () => {
    const say = t => { $('#status').textContent = t; };
    try { await navigator.clipboard.writeText(message()); say('Copied. Paste it into a text to (405) 476-5526.'); }
    catch {
      const r = document.createRange(); r.selectNodeContents($('#bubble'));
      const s = getSelection(); s.removeAllRanges(); s.addRange(r);
      say('Your browser blocked copying. The message is selected, so copy it from there.');
    }
  });
  $('#send-text').addEventListener('click', () => {
    if (!matchMedia('(pointer: coarse)').matches) $('#status').textContent = 'No messaging app on this computer? Copy the message and text it to (405) 476-5526.';
  });
  $$('[data-add]').forEach(b => b.addEventListener('click', () => {
    const k = b.dataset.add; add(k, MENU[k].least || 1);
    confirmOn(b, MENU[k].bites);
  }));

  /* ---------- the food pit ---------- */

  // Cutouts and their width on a desktop screen, in px
  const FOOD = { strawberry: 122, macaron: 138, rose: 172, dip: 206, fig: 92, figb: 88, grape: 72, tomato: 62, blueberry: 54, raspberry: 82, blackberry: 72, cheddar: 150, pumpkin: 88, pineapple: 92, romanesco: 122, apricot: 96, ginger: 84, 't-mozz': 78, rosebud: 96, blackgrape: 88 };
  const SHAPE = { strawberry: [248, 261], macaron: [300, 260], rose: [342, 314], dip: [402, 420], fig: [166, 206], figb: [144, 164], grape: [139, 145], tomato: [113, 113], blueberry: [133, 133], raspberry: [186, 190], blackberry: [109, 158], cheddar: [319, 300], pumpkin: [112, 105], pineapple: [176, 169], romanesco: [232, 260], apricot: [194, 156], ginger: [89, 94], 't-mozz': [88, 83], rosebud: [140, 136], blackgrape: [176, 132] };

  (() => {
    const hero = $('#hero'), pit = $('#pit'), puck = $('#puck'), moreBtn = $('#more-food');
    const first = ['dip', 'rose', 'macaron', 'strawberry', 'cheddar', 'grape', 'fig', 'romanesco', 'raspberry', 'tomato', 'blackberry', 'pineapple', 'blueberry', 'grape', 'strawberry', 'apricot', 'rosebud', 'pumpkin', 't-mozz', 'ginger', 'figb', 'tomato', 'blueberry', 'grape', 'macaron', 'blackgrape'];
    const MOST = 42;
    let W = 0, H = 0, k = 1, bodies = [], round = null, running = false, seen = true, calm = 0, awake = 0, last = 0, held = null;
    const kick = { x: 0, y: 0, vx: 0, vy: 0 };

    function measure() {
      const r = hero.getBoundingClientRect(), p = puck.getBoundingClientRect();
      W = r.width; H = r.height;
      k = clamp(W / 1350, .56, 1.15);
      round = { x: p.left - r.left + p.width / 2 - kick.x, y: p.top - r.top + p.height / 2 - kick.y, r: p.width / 2 };
    }
    function body(name, x, y) {
      const w = FOOD[name] * k, h = w * SHAPE[name][1] / SHAPE[name][0];
      const im = el('img', { src: pic(name), alt: '', className: 'bite', draggable: false });
      im.width = w; im.height = h; im.style.width = w + 'px'; im.style.height = h + 'px';
      const b = { im, w, h, r: (w + h) / 4 * (name === 'cheddar' ? .8 : name === 'ginger' ? .85 : .95), x, y, px: 0, py: 0, stuck: 0, pass: false, resting: false, vx: rand(-90, 90), vy: rand(0, 120), a: rand(-180, 180), va: rand(-200, 200) };
      b.m = b.r * b.r;
      im.addEventListener('pointerdown', e => grab(e, b));
      pit.append(im);
      bodies.push(b);
      return b;
    }
    const draw = () => { for (const b of bodies) b.im.style.transform = `translate(${(b.x - b.w / 2).toFixed(1)}px,${(b.y - b.h / 2).toFixed(1)}px) rotate(${b.a.toFixed(1)}deg)`; if (kick.x || kick.y) puck.style.transform = `translate(${kick.x.toFixed(1)}px,${kick.y.toFixed(1)}px) rotate(${(kick.x * .5).toFixed(1)}deg)`; else puck.style.transform = ''; };

    function step(dt) {
      const floor = H - 8 * k, damp = Math.pow(.86, dt * 6);
      for (const b of bodies) {
        if (held && held.b === b) {
          b.vx = (held.x - b.x) * 16; b.vy = (held.y - b.y) * 16;
        } else b.vy += 2100 * dt;
        b.vx = clamp(b.vx * (1 - .25 * dt), -2600, 2600); b.vy = clamp(b.vy, -2600, 2600);
        // Resting food loses its spin and stops rolling
        if (b.resting) { b.va *= 1 - Math.min(1, 9 * dt); if (Math.abs(b.vx) < 160) b.vx *= 1 - Math.min(40, 5 + awake * awake * .3) * dt; b.resting = false; }
        b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt; b.va *= damp;
        if (b.x < b.r) { b.x = b.r; if (b.vx < 0) b.vx *= -.45; }
        if (b.x > W - b.r) { b.x = W - b.r; if (b.vx > 0) b.vx *= -.45; }
        if (b.y > floor - b.r) {
          b.y = floor - b.r; b.resting = true;
          if (b.vy > 0) b.vy *= b.vy > 160 ? -.34 : 0;
          b.vx *= Math.pow(.02, dt); b.va += (b.vx / b.r * 57.3 - b.va) * Math.min(1, dt * 14);
        }
        // the logo is a bumper
        const dx = b.x - round.x, dy = b.y - round.y, reach = b.r + round.r, d2 = dx * dx + dy * dy;
        const touching = d2 < reach * reach;
        // Food wedged against the logo for a while drops behind it
        b.stuck = touching && dy < 0 ? b.stuck + dt : 0;
        if (b.stuck > .9) b.pass = true; else if (!touching) b.pass = false;
        if (touching && !b.pass && d2 > 1) {
          const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, vn = b.vx * nx + b.vy * ny;
          b.x = round.x + nx * reach; b.y = round.y + ny * reach;
          if (vn < 0) {
            const e = vn < -150 ? 1.6 : 1; b.vx -= e * vn * nx; b.vy -= e * vn * ny;
            b.va += (b.vx * -ny + b.vy * nx) / b.r * 12;
            const hit = clamp(-vn * b.m / 60000, 0, 130); kick.vx -= nx * hit; kick.vy -= ny * hit;
          }
        }
      }
      for (let i = 0; i < bodies.length; i++) for (let j = i + 1; j < bodies.length; j++) {
        const a = bodies[i], b = bodies[j], dx = b.x - a.x, dy = b.y - a.y, reach = a.r + b.r;
        if (Math.abs(dx) > reach || Math.abs(dy) > reach) continue;
        const d2 = dx * dx + dy * dy;
        if (d2 >= reach * reach) continue;
        const d = Math.sqrt(d2) || 1, nx = dx / d, ny = dy / d, over = reach - d, sum = a.m + b.m;
        const push = Math.max(0, over - .4) * .55;
        a.x -= nx * push * b.m / sum; a.y -= ny * push * b.m / sum; b.x += nx * push * a.m / sum; b.y += ny * push * a.m / sum;
        a.resting = b.resting = true;
        const rvx = b.vx - a.vx, rvy = b.vy - a.vy, vn = rvx * nx + rvy * ny;
        if (vn < 0) {
          const jn = -(vn < -140 ? 1.28 : 1) * vn / (1 / a.m + 1 / b.m);
          a.vx -= jn * nx / a.m; a.vy -= jn * ny / a.m; b.vx += jn * nx / b.m; b.vy += jn * ny / b.m;
          const vt = rvx * -ny + rvy * nx, jt = clamp(-vt * .28 / (1 / a.m + 1 / b.m), -jn * .5, jn * .5);
          a.vx -= jt * -ny / a.m; a.vy -= jt * nx / a.m; b.vx += jt * -ny / b.m; b.vy += jt * nx / b.m;
          if (vn < -90) { a.va += clamp(vt / a.r * 9, -140, 140); b.va += clamp(vt / b.r * 9, -140, 140); }
        }
      }
      kick.vx += (-kick.x * 260 - kick.vx * 11) * dt; kick.vy += (-kick.y * 260 - kick.vy * 11) * dt;
      kick.x = clamp(kick.x + kick.vx * dt, -26, 26); kick.y = clamp(kick.y + kick.vy * dt, -26, 26);
    }
    function frame(t) {
      if (!running) return;
      const dt = Math.min(.12, (t - last) / 1000 || .016), n = Math.ceil(dt / .0075); last = t;
      for (let i = 0; i < n; i++) step(dt / n);
      // Go to sleep once nothing has really moved for a moment
      calm += dt; awake += dt;
      let settled = false;
      if (calm > .35) {
        settled = !held && Math.abs(kick.x) + Math.abs(kick.y) < 1;
        for (const b of bodies) { if (b.stuck || Math.hypot(b.x - b.px, b.y - b.py) > 2.5 + awake * .3) settled = false; b.px = b.x; b.py = b.y; }
        calm = 0;
      }
      if (settled) { for (const b of bodies) b.vx = b.vy = b.va = 0; kick.x = kick.y = kick.vx = kick.vy = 0; running = false; }
      draw();
      if (running) requestAnimationFrame(frame);
    }
    function wake() { calm = awake = 0; if (running || !seen || still) return; running = true; last = performance.now(); requestAnimationFrame(frame); }

    function grab(e, b) {
      if (e.button) return;
      e.preventDefault();
      const box = () => hero.getBoundingClientRect();
      let r = box(), moved = 0, px = e.clientX, py = e.clientY;
      const to = ev => { r = box(); held.x = ev.clientX - r.left; held.y = ev.clientY - r.top; };
      held = { b, x: e.clientX - r.left, y: e.clientY - r.top };
      b.im.setPointerCapture(e.pointerId); b.im.classList.add('held'); wake();
      const move = ev => { moved += Math.abs(ev.clientX - px) + Math.abs(ev.clientY - py); px = ev.clientX; py = ev.clientY; to(ev); wake(); };
      const up = ev => {
        b.im.removeEventListener('pointermove', move); b.im.removeEventListener('pointerup', up); b.im.removeEventListener('pointercancel', up);
        b.im.classList.remove('held'); held = null;
        if (ev.type === 'pointerup' && moved < 8) { b.vy = -rand(850, 1150); b.vx = rand(-260, 260); b.va = rand(-700, 700); }
        wake();
      };
      b.im.addEventListener('pointermove', move); b.im.addEventListener('pointerup', up); b.im.addEventListener('pointercancel', up);
    }
    // Sweeping the mouse through the pile nudges it
    hero.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' || held || still) return;
      const r = hero.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, sp = Math.hypot(e.movementX, e.movementY);
      if (sp < 3) return;
      for (const b of bodies) if (Math.hypot(b.x - x, b.y - y) < b.r) { b.vx += clamp(e.movementX * 14, -340, 340); b.vy += clamp(e.movementY * 14, -340, 120) - 30; b.va += e.movementX * 6; wake(); }
    });

    function pour(names, spread) {
      names.forEach((n, i) => {
        const go = () => { const b = body(n, rand(.06, .94) * W, -rand(60, 160)); draw(); wake(); return b; };
        if (still) go(); else setTimeout(go, i * spread);
      });
      if (still) { for (let i = 0; i < 1500; i++) step(.008); kick.x = kick.y = 0; draw(); }
    }
    moreBtn.hidden = false;
    moreBtn.addEventListener('click', () => {
      if (bodies.length < MOST) pour(Array.from({ length: 7 }, () => first[Math.floor(Math.random() * first.length)]), 70);
      else for (const b of bodies) { b.vy = -rand(700, 1500); b.vx = rand(-420, 420); b.va = rand(-500, 500); }
      moreBtn.textContent = bodies.length + 7 >= MOST ? 'Shake the table!' : 'More food!';
      if (still && bodies.length >= MOST) moreBtn.hidden = true;
      wake();
    });

    let w0 = 0;
    const start = () => { measure(); w0 = W; pour(W < 700 ? first.slice(0, 21) : first, 75); };
    addEventListener('resize', () => {
      const wide = hero.clientWidth; measure();
      if (Math.abs(wide - w0) > 90) { bodies.forEach(b => b.im.remove()); bodies = []; w0 = wide; pour(W < 700 ? first.slice(0, 21) : first, 20); }
      else { if (still) { for (let i = 0; i < 400; i++) step(.008); draw(); } wake(); }
    });
    watch(hero, on => { seen = on; if (on) wake(); else running = false; });
    if (puck.complete) start(); else { puck.onload = puck.onerror = start; }
  })();

  /* ---------- the snack wheel ---------- */

  const wheel = $('#wheel'), disc = $('#disc'), slots = $$('.slot'), cards = $$('#cards article');
  const N = slots.length, ARC = 360 / N;
  let turn = 0, spinning = 0, chosen = -1, onSlot = 0;
  const phone = matchMedia('(max-width: 760px)');

  function drawWheel() {
    const front = phone.matches ? 90 : 0, r = wheel.clientWidth * (phone.matches ? .345 : .335);
    disc.style.transform = `rotate(${turn + front}deg)`;
    slots.forEach((s, i) => {
      const a = i * ARC + turn, near = Math.max(0, Math.cos(a * Math.PI / 180)), at = (a + front) * Math.PI / 180;
      s.style.transform = `translate(${(Math.cos(at) * r).toFixed(1)}px,${(Math.sin(at) * r).toFixed(1)}px) scale(${(1 + .42 * near ** 3).toFixed(3)})`;
    });
    const i = ((Math.round(-turn / ARC) % N) + N) % N;
    if (i !== chosen) pickSlot(i);
  }
  function pickSlot(i) {
    chosen = i;
    const key = slots[i].dataset.item;
    slots.forEach((s, j) => s.classList.toggle('on', j === i));
    cards.forEach(c => c.classList.toggle('on', c.dataset.card === key));
    $$('[data-go]').forEach(b => b.setAttribute('aria-pressed', b.dataset.go === key));
  }
  // Eases the wheel to an angle, with a little overshoot
  function rollTo(goal, ms, done) {
    cancelAnimationFrame(spinning);
    if (still) { turn = goal; drawWheel(); if (done) done(); return; }
    const from = turn, t0 = performance.now(), big = Math.abs(goal - from) > 200;
    (function tick(t) {
      const p = clamp((t - t0) / ms, 0, 1), c = 1.25;
      const e = big ? 1 - (1 - p) ** 4 : 1 + (c + 1) * (p - 1) ** 3 + c * (p - 1) ** 2;
      turn = from + (goal - from) * e; drawWheel();
      if (p < 1) spinning = requestAnimationFrame(tick); else if (done) done();
    })(t0);
  }
  function serve(key) {
    const i = slots.findIndex(s => s.dataset.item === key), base = -i * ARC;
    rollTo(base + Math.round((turn - base) / 360) * 360, 650);
  }
  $('#spin').addEventListener('click', () => {
    let i = Math.floor(Math.random() * N); if (i === chosen) i = (i + 1) % N;
    const base = -i * ARC, live = $('#cards');
    live.setAttribute('aria-live', 'off'); // announce the winner, not every item it passes
    rollTo(base + Math.ceil((turn - base) / 360) * 360 - 1080, 2600, () => { live.setAttribute('aria-live', 'polite'); burst(slots[i], MENU[slots[i].dataset.item].bites); });
  });
  $$('[data-go]').forEach(b => b.addEventListener('click', () => serve(b.dataset.go)));
  slots.forEach(s => s.addEventListener('click', e => { if (e.detail && performance.now() - onSlot < 250) return; serve(s.dataset.item); }));

  wheel.addEventListener('pointerdown', e => {
    if (e.button || e.target.closest('.spin')) return;
    const b = disc.getBoundingClientRect(), cx = b.left + b.width / 2, cy = b.top + b.height / 2;
    const ang = ev => Math.atan2(ev.clientY - cy, ev.clientX - cx) * 180 / Math.PI;
    let was = ang(e), far = 0, speed = 0, t = performance.now();
    cancelAnimationFrame(spinning);
    const move = ev => {
      let d = ang(ev) - was; if (d > 180) d -= 360; if (d < -180) d += 360;
      was = ang(ev); far += Math.abs(d); turn += d;
      const now = performance.now(); speed = speed * .6 + d / Math.max(8, now - t) * .4; t = now;
      if (far > 4) wheel.classList.add('held');
      drawWheel();
    };
    const up = () => {
      removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      wheel.classList.remove('held');
      if (far > 4) onSlot = performance.now();
      speed = performance.now() - t > 90 ? 0 : clamp(speed, -1.8, 1.8);
      rollTo(Math.round((turn + speed * 520) / ARC) * ARC, clamp(500 + Math.abs(speed) * 700, 500, 2200));
    };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  });
  wheel.addEventListener('dragstart', e => e.preventDefault());
  phone.addEventListener('change', drawWheel); addEventListener('resize', drawWheel);

  /* ---------- how many people ---------- */

  const range = $('#guests'), picks = $('#picks');
  const BEADS = ['#ff5b3d', '#46b4ff', '#a5d63f', '#ff8fc4', '#ffc21a', '#1a0f14'];
  for (let i = 0; i < 60; i++) { const p = el('i'); p.style.setProperty('--c', BEADS[(i * 5 + (i >> 2)) % 6]); p.style.setProperty('--t', 6 + (i * 37 % 23) + '%'); picks.append(p); }
  let picked = {};

  function plan(n) {
    const got = {}, xl = n > 20 ? Math.floor(n / 20) : 0, rest = n - xl * 20;
    if (xl) got.xl = xl;
    if (rest > 0) { const key = BOARDS.find(b => MENU[b].max >= rest); got[key] = (got[key] || 0) + 1; }
    return got;
  }
  const words = ['', 'One', 'Two', 'Three'];
  function drawFinder(turnToo) {
    const n = +range.value;
    $('#guests-out').textContent = n;
    range.setAttribute('aria-valuetext', n === 1 ? '1 person' : n + ' people');
    [...picks.children].forEach((p, i) => p.classList.toggle('in', i < n));
    const cups = Math.max(10, n);
    let head, why, alt = n < 10 ? `Prefer individual servings? 10 cups, the minimum order, come to ${money(100)}.` : `Prefer individual servings? A cup for everyone is ${money(cups * 10)}.`;
    if (n === 1) {
      picked = { boxes: 1 };
      head = 'A snack box, $15'; why = 'It’s packed for one person, with two cheeses, two cured meats, fruit and nuts.'; alt = 'Hungry, or sharing? The Small board serves 2 to 4 for $65.';
    } else {
      picked = plan(n);
      const keys = BOARDS.filter(b => picked[b]).reverse();
      const total = keys.reduce((t, b) => t + picked[b] * MENU[b].price, 0), each = Math.round(total / n);
      if (keys.length === 1 && picked[keys[0]] === 1) {
        const m = MENU[keys[0]];
        head = `${keys[0] === 'xl' ? 'An' : 'A'} ${m.name}, ${money(total)}`;
        why = `It serves ${m.min} to ${m.max}, which works out to about ${money(each)} a person.`;
      } else {
        head = keys.map((b, i) => { const q = picked[b], s = `${words[q]} ${q > 1 ? MENU[b].many : MENU[b].name}`; return i ? s.replace(/^./, c => c.toLowerCase()) : s; }).join(' and ') + `, ${money(total)}`;
        why = `Together they serve up to ${keys.reduce((t, b) => t + picked[b] * MENU[b].max, 0)}, at about ${money(each)} a person.`;
        if (n >= 40) alt = 'With this many people, it’s worth asking Casey about a full grazing table.';
      }
    }
    $('#pick').textContent = head;
    $('#pick-why').textContent = why;
    $('#pick-alt').textContent = alt;
    if (turnToo) { const top = n === 1 ? 'boxes' : BOARDS.filter(b => picked[b]).pop(); if (slots[chosen].dataset.item !== top) serve(top); }
  }
  range.addEventListener('input', () => { drawFinder(true); syncPeople(); });
  $('#pick-add').addEventListener('click', e => { const bites = []; for (const key in picked) { add(key, picked[key]); bites.push(...MENU[key].bites); } syncPeople(); confirmOn(e.currentTarget, bites); });

  // Carry the head count into the order form until the visitor types their own
  const people = $('#f-people');
  let ownPeople = false;
  people.addEventListener('input', () => { ownPeople = people.value !== ''; });
  function syncPeople() { if (!ownPeople) { people.value = range.value; drawMessage(); } }

  /* ---------- the snack tree ---------- */

  // picture, label, name in the message, height over width
  const ROWS = [
    ['t-salami', 'Salami', 'salami', .86], ['t-cheddar', 'Cheddar', 'cheddar', 1.09], ['t-strawberry', 'Strawberries', 'strawberries', 1.17], ['t-grape', 'Grapes', 'grapes', 1.37],
    ['t-olive', 'Olives', 'olives', 1.37], ['t-mozz', 'Mozzarella', 'mozzarella', .94], ['t-tomato', 'Tomatoes', 'tomatoes', 1.35], ['blackberry', 'Blackberries', 'blackberries', 1.45]
  ];
  const TALL = 9, tree = $('#tree');
  let stack = [0, 3, 1, 2];
  const ghost = el('div', { className: 'outline' }), cone = el('div', { className: 'cone' }), sprig = el('img', { src: pic('rosemary'), alt: '', className: 'sprig', draggable: false });
  tree.append(ghost, el('div', { className: 'plate' }), cone, sprig);

  function treeSize() { const h = tree.clientHeight; return { base: 40, rise: (h - 40 - h * .2) / TALL, wide: Math.min(tree.clientWidth * .74, h * .56), h }; }
  function addRow(level, food, quiet) {
    const s = treeSize(), [name, , , tall] = ROWS[food];
    const w = s.wide * (1 - level / (TALL + 1.6)), size = s.rise * 1.22, ph = Math.min(size * 1.06, size * tall), pw = ph / tall;
    const row = el('div', { className: 'trow' + (quiet ? ' still' : '') });
    row.style.bottom = s.base + level * s.rise + s.rise * .5 + 'px'; row.style.zIndex = 10 + level;
    const n = clamp(Math.round(w * 1.42 / (pw * .92)), 3, 13);
    for (let i = 0; i < n; i++) {
      const t = (n === 1 ? 0 : i / (n - 1) * 2 - 1) * 84 * Math.PI / 180, z = Math.cos(t), scale = .74 + .26 * z;
      const im = el('img', { src: pic(name), alt: '', draggable: false });
      im.style.cssText = `height:${ph * scale}px;width:${pw * scale}px;left:${Math.sin(t) * w / 2 - pw * scale / 2}px;top:${z * w * .1 - ph * scale / 2}px;z-index:${Math.round(z * 20)};rotate:${Math.sin(t) * 14 + (i * 53 % 11 - 5)}deg;--i:${Math.abs(i - (n >> 1))}`;
      row.append(im);
    }
    tree.append(row);
  }
  function crown() {
    const s = treeSize(), top = s.base + stack.length * s.rise;
    for (const c of [ghost, cone]) { c.style.bottom = s.base - 8 + 'px'; c.style.width = s.wide * 1.02 + 'px'; c.style.height = (TALL + 1.6) * s.rise + 'px'; }
    // Hide the bare cone above the last row
    cone.style.clipPath = (() => { const cut = clamp(1 - (stack.length * s.rise + 24) / ((TALL + 1.6) * s.rise), 0, 1) * 100, half = cut / 2; return `polygon(${50 - half}% ${cut}%,${50 + half}% ${cut}%,100% 100%,0 100%)`; })();
    sprig.style.height = s.h * .27 + 'px'; sprig.style.bottom = top - s.rise * .1 + 'px'; sprig.style.zIndex = 9 + stack.length;
    $$('#foods button').forEach(b => { b.disabled = stack.length >= TALL; });
    $('#tree-undo').disabled = !stack.length;
    $('#tree-undo').style.opacity = stack.length ? '' : .45;
    tree.setAttribute('aria-label', stack.length ? 'Your charcuterie tree, from the bottom: ' + listed(stack.map(f => ROWS[f][2])) : 'Your charcuterie tree, empty so far');
    $('#tree-note').textContent = stack.length >= TALL ? 'That’s as tall as this one goes. Eat a row to swap something in.' : 'Trees have no set price, so Casey will quote yours.';
  }
  function redrawTree() { $$('.trow', tree).forEach(r => r.remove()); stack.forEach((f, i) => addRow(i, f, true)); crown(); }
  ROWS.forEach(([name, label], f) => {
    const b = el('button', { type: 'button' }, el('img', { src: pic(name), alt: '' }), label);
    b.addEventListener('click', () => { if (stack.length >= TALL) return; stack.push(f); addRow(stack.length - 1, f); crown(); });
    $('#foods').append(b);
  });
  $('#tree-undo').addEventListener('click', () => {
    if (!stack.length) return;
    stack.pop(); const row = $$('.trow:not(.bye)', tree).pop();
    row.classList.remove('still'); row.classList.add('bye'); setTimeout(() => row.remove(), still ? 0 : 650); crown();
  });
  $('#tree-add').addEventListener('click', e => {
    const kinds = [...new Set(stack)];
    order.tree = kinds.map(f => ROWS[f][2]); add('tree', 1);
    confirmOn(e.currentTarget, kinds.length ? kinds.map(f => ROWS[f][0]) : MENU.tree.bites);
  });
  let treeW = 0;
  new ResizeObserver(() => { const w = tree.clientWidth + tree.clientHeight; if (w !== treeW) { treeW = w; redrawTree(); } }).observe(tree);

  /* ---------- letter boards ---------- */

  const NS = 'http://www.w3.org/2000/svg';
  const tray = $('#tray');
  const svg = (tag, attrs, ...kids) => { const n = document.createElementNS(NS, tag); for (const a in attrs) n.setAttribute(a, attrs[a]); n.append(...kids); return n; };
  const pen = document.createElement('canvas').getContext('2d');
  let shown = '';
  function drawTray(word) {
    pen.font = '900 300px Archivo, Arial, sans-serif';
    const defs = svg('defs', {}), out = [];
    let x = 14, i = 0, fresh = 0;
    for (const ch of word) {
      if (ch === ' ') { x += 90; i++; continue; }
      const w = pen.measureText(ch).width, food = (i * 3 + 7) % 10 + 1, id = 'food' + i;
      defs.append(svg('pattern', { id, patternUnits: 'userSpaceOnUse', x: 0, y: 0, width: 280, height: 280 },
        svg('image', { href: `../assets/img/t${food}-460.webp`, width: 280, height: 280, preserveAspectRatio: 'xMidYMid slice' })));
      const t = (cls, dx, dy, extra) => svg('text', { class: cls, x: dx, y: 232 + dy, ...extra }, ch);
      const pop = ch !== shown[i];
      const inner = svg('g', pop ? { class: 'pop', style: `animation-delay:${fresh++ * 70}ms` } : {}, t('cast', 9, 13), t('food', 0, 0, { fill: `url(#${id})` }), t('inner', 0, 0), t('wall', 0, 0));
      const g = svg('g', { transform: `translate(${x.toFixed(1)} 0) rotate(${[-3, 2, -1.5, 3, -2.5, 1.5, -2, 2.5][i % 8]} ${(w / 2).toFixed(0)} 130)` }, inner);
      g.addEventListener('pointerenter', () => { inner.setAttribute('class', ''); inner.removeAttribute('style'); void inner.getBoundingClientRect(); inner.setAttribute('class', 'hop'); });
      out.push(g);
      x += w + 22;
      i++;
    }
    tray.replaceChildren(defs, ...out);
    tray.setAttribute('viewBox', `0 0 ${Math.max(420, x).toFixed(0)} 262`);
    tray.setAttribute('aria-label', 'Letter board preview: ' + word);
    shown = word;
  }
  const input = $('#spell');
  input.addEventListener('input', () => drawTray(clean(input.value) || 'YOU'));
  $$('.tries button').forEach(b => b.addEventListener('click', () => { input.value = b.textContent; shown = ''; drawTray(b.textContent); }));
  $('#speller').addEventListener('submit', e => {
    e.preventDefault();
    const w = clean(input.value);
    if (!w) { input.focus(); return; }
    if (!order.words.includes(w)) order.words.push(w);
    changed();
    confirmOn($('[type=submit]', e.currentTarget), ['raspberry', 'cheddar', 'blueberry', 'rosebud', 'grape']);
  });

  /* ---------- the long table ---------- */

  (() => {
    const walk = $('#walk');
    let own = false, seen = false;
    // Until someone drags it, the table drifts sideways as the page scrolls
    const drift = () => {
      if (own || !seen || still) return;
      const r = walk.getBoundingClientRect(), p = clamp((innerHeight - r.top) / (innerHeight + r.height), 0, 1);
      walk.scrollLeft = p * Math.min(walk.scrollWidth - walk.clientWidth, innerWidth * .75);
    };
    watch(walk, on => { seen = on; drift(); if (on) $$('img', walk).forEach(i => { i.loading = 'eager'; }); });
    addEventListener('scroll', drift, { passive: true });
    const stop = () => { own = true; };
    walk.addEventListener('wheel', e => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) stop(); }, { passive: true });
    walk.addEventListener('touchstart', stop, { passive: true });
    walk.addEventListener('keydown', e => { if (e.key.startsWith('Arrow')) stop(); });
    const go = d => { stop(); walk.scrollBy({ left: d * innerWidth * .7, behavior: still ? 'auto' : 'smooth' }); };
    $('#walk-on').addEventListener('click', () => { if (walk.scrollLeft + walk.clientWidth >= walk.scrollWidth - 8) { stop(); walk.scrollTo({ left: 0, behavior: still ? 'auto' : 'smooth' }); } else go(1); });
    $('#walk-back').addEventListener('click', () => go(-1));
    walk.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse' || e.button) return;
      stop(); e.preventDefault();
      let x = e.clientX, v = 0;
      walk.classList.add('held');
      const move = ev => { const d = ev.clientX - x; x = ev.clientX; walk.scrollLeft -= d; v = v * .7 + d * .3; };
      const up = () => {
        removeEventListener('pointermove', move); removeEventListener('pointerup', up); walk.classList.remove('held');
        if (!still) (function glide() { if (Math.abs(v) < .4) return; walk.scrollLeft -= v; v *= .94; requestAnimationFrame(glide); })();
      };
      addEventListener('pointermove', move); addEventListener('pointerup', up);
    });
  })();

  /* ---------- the photo pile ---------- */

  const photos = $('#photos'), grid = $('#grid'), shots = $$('.shot', grid), layout = $('#layout'), cap = $('#deck-cap');
  const lean = shots.map((_, i) => (i * 47 % 17) - 8);
  let kind = 'all', deck = [], piled = false, flicked = 0;
  const visible = () => shots.filter(s => kind === 'all' || s.dataset.kind === kind);

  function stackUp(quiet) {
    deck.forEach((s, d) => {
      const i = shots.indexOf(s);
      s.style.zIndex = deck.length - d;
      s.style.transform = `translate(${(i * 31 % 13 - 6) * Math.min(d, 1)}px,${(i * 17 % 9 - 4) * Math.min(d, 1)}px) rotate(${d ? lean[i] : lean[i] * .25}deg)`;
      s.classList.toggle('near', d < 5);
      s.tabIndex = d ? -1 : 0;
      if (d < 5) $('img', s).loading = 'eager';
    });
    if (deck.length && !quiet) cap.textContent = $('img', deck[0]).alt;
  }
  function pileUp() { piled = true; photos.classList.add('piled'); photos.classList.remove('spread'); deck = visible(); shots.forEach(s => { s.hidden = !deck.includes(s); s.classList.remove('near', 'deal'); }); layout.textContent = `Lay all ${deck.length} out`; stackUp(); }
  function layOut() {
    piled = false; photos.classList.remove('piled'); photos.classList.add('spread');
    const set = visible(); let n = 0;
    shots.forEach(s => { s.hidden = !set.includes(s); s.removeAttribute('style'); s.tabIndex = 0; s.classList.remove('near', 'deal'); if (!s.hidden) { void s.offsetWidth; s.classList.add('deal'); s.style.animationDelay = Math.min(n++, 16) * 28 + 'ms'; } });
    layout.textContent = 'Stack them back up';
  }
  function flick(dir, dx = 0) {
    if (deck.length < 2) return;
    const top = deck[0];
    if (!still) { top.classList.add('gone'); top.style.transform = `translate(${dir * Math.max(innerWidth * .6, 420)}px,${rand(-90, 60)}px) rotate(${dir * rand(18, 38)}deg)`; }
    deck.push(deck.shift()); stackTopHold(top);
  }
  function stackTopHold(top) {
    const gone = top.style.transform; stackUp();
    if (still) return;
    top.style.transform = gone; top.style.zIndex = 200;
    setTimeout(() => { top.classList.remove('gone'); top.style.transition = 'none'; if (piled) stackUp(true); void top.offsetWidth; top.style.transition = ''; }, 330);
  }
  shots.forEach(s => s.addEventListener('pointerdown', e => {
    if (!piled || s !== deck[0] || e.button) return;
    const x = e.clientX, y = e.clientY; let dx = 0, dy = 0;
    s.setPointerCapture(e.pointerId);
    const move = ev => { dx = ev.clientX - x; dy = ev.clientY - y; if (Math.abs(dx) > 5) { s.classList.add('held'); s.style.transform = `translate(${dx}px,${dy * .4}px) rotate(${dx * .06}deg)`; } };
    const up = ev => {
      s.removeEventListener('pointermove', move); s.removeEventListener('pointerup', up); s.removeEventListener('pointercancel', up);
      s.classList.remove('held');
      if (Math.abs(dx) > 5) flicked = performance.now();
      if (Math.abs(dx) > 70) flick(Math.sign(dx)); else stackUp();
    };
    s.addEventListener('pointermove', move); s.addEventListener('pointerup', up); s.addEventListener('pointercancel', up);
  }));
  $('#deck-next').addEventListener('click', () => flick(1));
  $('#deck-prev').addEventListener('click', () => { if (deck.length < 2) return; deck.unshift(deck.pop()); const s = deck[0]; if (!still) { s.style.transition = 'none'; s.style.transform = `translate(-${Math.max(innerWidth * .5, 380)}px,40px) rotate(-26deg)`; s.classList.add('near'); void s.offsetWidth; s.style.transition = ''; } stackUp(); });
  $$('[data-filter]').forEach(b => b.addEventListener('click', () => {
    $$('[data-filter]').forEach(o => o.setAttribute('aria-pressed', o === b));
    kind = b.dataset.filter; if (piled) pileUp(); else layOut();
  }));
  layout.hidden = false;
  layout.addEventListener('click', () => { if (piled) layOut(); else { pileUp(); photos.scrollIntoView({ block: 'start' }); } });

  const viewer = $('#viewer'), vImg = $('#v-img');
  let at = 0, back = null;
  const set = () => piled ? deck : visible();
  function show(i) {
    const all = set(); at = (i + all.length) % all.length;
    const im = $('img', all[at]);
    vImg.src = all[at].dataset.full; vImg.alt = im.alt; $('#v-cap').textContent = im.alt;
  }
  shots.forEach(s => s.addEventListener('click', () => { if (performance.now() - flicked < 300) return; back = s; show(set().indexOf(s)); viewer.showModal(); document.documentElement.style.overflow = 'hidden'; }));
  $('#v-prev').onclick = () => show(at - 1);
  $('#v-next').onclick = () => show(at + 1);
  $('#v-close').onclick = () => viewer.close();
  viewer.addEventListener('click', e => { if (e.target === viewer) viewer.close(); });
  viewer.addEventListener('close', () => { document.documentElement.style.overflow = ''; vImg.removeAttribute('src'); if (back) back.focus(); });
  viewer.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(at - 1); if (e.key === 'ArrowRight') show(at + 1); });
  let touchX = null;
  viewer.addEventListener('touchstart', e => { touchX = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
  viewer.addEventListener('touchend', e => { if (touchX === null) return; const d = e.changedTouches[0].clientX - touchX; if (Math.abs(d) > 50) show(at + (d < 0 ? 1 : -1)); touchX = null; });

  /* ---------- the smile ---------- */

  (() => {
    const face = $('#face');
    const put = (name, x, y, w, cls, r = 0) => { const im = el('img', { src: pic(name), alt: '', className: cls, draggable: false }); im.style.cssText = `left:${x}%;top:${y}%;width:${w}%;--r:${r}deg`; face.append(im); return im; };
    put('fig', 31, 35, 21, 'white', 0); put('fig', 69, 35, 21, 'white flip', 0);
    const eyes = [put('blueberry', 31, 36, 13, 'eye'), put('blueberry', 69, 36, 13, 'eye')];
    ['strawberry', 'grape', 'rosebud', 'tomato', 'macaron', 'grape', 'rosebud', 'tomato', 'strawberry'].forEach((n, i, all) => {
      const a = (158 - i * 136 / (all.length - 1)) * Math.PI / 180;
      put(n, 50 + Math.cos(a) * 36, 48 + Math.sin(a) * 36, { strawberry: 15, macaron: 17, rosebud: 14, grape: 11.5, tomato: 10.5 }[n], 'mouth', (i - 4) * -13);
    });
    if (still) return;
    let on = false; watch(face, v => { on = v; });
    addEventListener('pointermove', e => {
      if (!on) return;
      const r = face.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height * .36), d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 160) * r.width * .035;
      eyes.forEach(i => { i.style.transform = `translate(${dx / d * k}px,${dy / d * k}px)`; });
    }, { passive: true });
  })();

  /* ---------- small things ---------- */

  const now = new Date();
  $('#year').textContent = now.getFullYear();
  const pad = n => String(n).padStart(2, '0');
  $('#f-date').min = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  // Hours are Central time, wherever the visitor is
  const central = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', weekday: 'short', hour: 'numeric', hourCycle: 'h23' }).formatToParts(now).map(p => [p.type, p.value]));
  const open = !['Sat', 'Sun'].includes(central.weekday) && +central.hour >= 9 && +central.hour < 17;
  $('#open-now').textContent = open ? '(open now)' : '(closed now)';

  // Computers often have no texting app, so copying the message leads there
  if (!matchMedia('(pointer: coarse)').matches) {
    const text = $('#send-text'), copy = $('#copy');
    text.className = 'btn ghost'; copy.className = 'btn';
    text.before(copy);
  }

  turn = -2 * ARC; // start on the Large board, which suits the starting head count
  drawWheel();
  drawFinder();
  drawOrder(true);
  drawMessage();
  pileUp();
  cap.textContent = 'Grab the top photo and throw it, or tap it for a closer look.';
  drawTray(clean(input.value) || 'PARTY');
  if (document.fonts && document.fonts.load) document.fonts.load('900 300px Archivo').then(() => drawTray(shown));
})();
