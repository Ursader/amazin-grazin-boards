/* Amazin Grazin Boards. Prices and sizes live in MENU; everything else reads from it.
   If a price changes, update it here and in index.html (the menu cards and the structured data). */
(() => {
  'use strict';

  const PHONE = '+14054765526';
  const MENU = {
    small:  { name: 'Small board',      many: 'Small boards',      price: 65,  min: 2,  max: 4 },
    medium: { name: 'Medium board',     many: 'Medium boards',     price: 95,  min: 4,  max: 6 },
    large:  { name: 'Large board',      many: 'Large boards',      price: 135, min: 8,  max: 10 },
    xl:     { name: 'X-Large board',    many: 'X-Large boards',    price: 215, min: 12, max: 20 },
    cups:   { name: 'Charcuterie cup',  many: 'Charcuterie cups',  price: 10,  least: 10 },
    boxes:  { name: 'Snack box',        many: 'Snack boxes',       price: 15 },
    tree:   { name: 'Charcuterie tree', quote: true },
    table:  { name: 'Grazing table',    quote: true }
  };
  const BOARDS = ['small', 'medium', 'large', 'xl'];

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const money = n => '$' + n.toLocaleString('en-US');

  /* ---------- the order ---------- */

  const KEY = 'grazin-order-v2';
  let order = { items: {}, words: [] };
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY));
    if (saved && saved.items && Array.isArray(saved.words)) {
      for (const k in saved.items) if (MENU[k] && saved.items[k] > 0) order.items[k] = Math.min(999, saved.items[k] | 0);
      order.words = saved.words.filter(w => typeof w === 'string').map(clean).filter(Boolean);
    }
  } catch { /* private mode: the order just isn't remembered */ }

  function clean(w) { return w.toUpperCase().replace(/[^A-Z0-9&! ]/g, '').replace(/\s+/g, ' ').trim().slice(0, 8); }

  function add(key, qty) {
    const m = MENU[key];
    if (m.quote) order.items[key] = 1;
    else order.items[key] = Math.min(999, Math.max((order.items[key] || 0) + qty, m.least || 1));
    changed();
  }
  function setQty(key, qty) {
    if (qty < (MENU[key].least || 1)) delete order.items[key];
    else order.items[key] = Math.min(999, qty);
    changed();
  }
  function changed() {
    try { sessionStorage.setItem(KEY, JSON.stringify(order)); } catch { /* see above */ }
    drawOrder();
    drawMessage();
  }

  // Button feedback without moving the page
  function confirmOn(btn) {
    if (!btn.dataset.label) btn.dataset.label = btn.textContent;
    btn.textContent = 'Added';
    btn.classList.add('done');
    clearTimeout(btn.timer);
    btn.timer = setTimeout(() => { btn.textContent = btn.dataset.label; btn.classList.remove('done'); delete btn.dataset.label; }, 1400);
    $('#status').textContent = '';
  }

  const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };

  function drawOrder() {
    const list = $('#lines');
    const active = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.act : null;
    list.replaceChildren();
    for (const key in MENU) {
      const qty = order.items[key];
      if (!qty) continue;
      const m = MENU[key];
      if (m.quote) { list.append(line(m.name, 'Quote', () => { delete order.items[key]; changed(); }, key)); continue; }
      const least = m.least || 1;
      const less = el('button', { type: 'button', textContent: '\u2212', onclick: () => setQty(key, qty - 1) });
      less.setAttribute('aria-label', qty <= least ? `Remove ${m.many}` : `One fewer ${m.name}`);
      less.dataset.act = key + '-less';
      const more = el('button', { type: 'button', textContent: '+', onclick: () => setQty(key, qty + 1) });
      more.setAttribute('aria-label', `One more ${m.name}`);
      more.dataset.act = key + '-more';
      list.append(el('li', {}, el('b', { textContent: qty > 1 ? m.many : m.name }), el('span', { className: 'qty' }, less, el('span', { textContent: qty }), more), el('span', { className: 'cost', textContent: money(m.price * qty) })));
    }
    order.words.forEach((w, i) => list.append(line(`Letter board: ${w}`, 'Quote', () => { order.words.splice(i, 1); changed(); }, 'word' + i)));

    const n = Object.keys(order.items).reduce((t, k) => t + (MENU[k].least ? 1 : order.items[k]), 0) + order.words.length;
    $$('[data-count]').forEach(c => { c.textContent = n; c.hidden = !n; });
    list.hidden = !n;
    $('#empty').hidden = !!n;
    if (active) { const again = $(`[data-act="${active}"]`, list); if (again) again.focus(); }
  }
  function line(name, cost, drop, act) {
    const b = el('button', { type: 'button', className: 'drop', textContent: 'Remove', onclick: drop });
    b.setAttribute('aria-label', 'Remove ' + name);
    b.dataset.act = act;
    return el('li', {}, el('b', { textContent: name }), b, el('span', { className: 'cost', textContent: cost }));
  }

  function message() {
    const f = Object.fromEntries([...new FormData($('#details'))].map(([k, v]) => [k, v.trim()]));
    const out = [];
    const rows = [];
    let total = 0, quoted = false;
    for (const key in MENU) {
      const q = order.items[key], m = MENU[key];
      if (!q) continue;
      if (m.quote) { rows.push(`- ${m.name} (please quote)`); quoted = true; }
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
    confirmOn(b);
  }));

  /* ---------- how many people ---------- */

  const range = $('#guests');
  let picked = {};

  function plan(n) {
    const one = p => BOARDS.find(k => MENU[k].max >= p);
    const got = {};
    const xl = n > 20 ? Math.floor(n / 20) : 0;
    if (xl) got.xl = xl;
    const rest = n - xl * 20;
    if (rest > 0) { const k = one(rest); got[k] = (got[k] || 0) + 1; }
    return got;
  }
  const words = ['', 'One', 'Two', 'Three'];

  function drawFinder() {
    const n = +range.value;
    $('#guests-out').textContent = n;
    range.setAttribute('aria-valuetext', n === 1 ? '1 person' : n + ' people');
    const cups = Math.max(10, n);
    const cupLine = n < 10 ? `Prefer individual servings? 10 cups, the minimum order, come to ${money(100)}.` : `Prefer individual servings? A cup for everyone is ${money(cups * 10)}.`;
    let head, why, alt = cupLine;

    if (n === 1) {
      picked = { boxes: 1 };
      head = 'A snack box, $15'; why = 'It’s packed for one person, with two cheeses, two cured meats, fruit and nuts.'; alt = 'Hungry, or sharing? The Small board serves 2 to 4 for $65.';
    } else {
      picked = plan(n);
      const keys = BOARDS.filter(k => picked[k]).reverse();
      const total = keys.reduce((t, k) => t + picked[k] * MENU[k].price, 0);
      const each = Math.round(total / n);
      if (keys.length === 1 && picked[keys[0]] === 1) {
        const m = MENU[keys[0]];
        head = `${keys[0] === 'xl' ? 'An' : 'A'} ${m.name}, ${money(total)}`;
        why = `It serves ${m.min} to ${m.max}, which works out to about ${money(each)} a person.`;
      } else {
        head = keys.map((k, i) => { const q = picked[k]; const s = `${words[q]} ${q > 1 ? MENU[k].many : MENU[k].name}`; return i ? s.replace(/^./, c => c.toLowerCase()) : s; }).join(' and ') + `, ${money(total)}`;
        why = `Together they serve up to ${keys.reduce((t, k) => t + picked[k] * MENU[k].max, 0)}, at about ${money(each)} a person.`;
        if (n >= 40) alt = 'With this many people, it’s worth asking Casey about a full grazing table.';
      }
    }
    $('#pick').textContent = head;
    $('#pick-why').textContent = why;
    $('#pick-alt').textContent = alt;
    $$('.item').forEach(a => {
      const on = !!picked[a.dataset.item];
      a.classList.toggle('match', on);
      if (on) { const q = picked[a.dataset.item]; const solo = Object.keys(picked).length === 1 && q === 1; a.dataset.fit = solo ? (n === 1 ? "For 1 person" : `For ${n} people`) : `${q} of these`; }
    });
  }
  range.addEventListener('input', () => { drawFinder(); syncPeople(); });
  $$('[data-step]').forEach(b => b.addEventListener('click', () => { range.value = +range.value + +b.dataset.step; drawFinder(); syncPeople(); }));
  $('#pick-add').addEventListener('click', e => { for (const k in picked) add(k, picked[k]); syncPeople(); confirmOn(e.currentTarget); });

  // Carry the head count into the order form until the visitor types their own
  const people = $('#f-people');
  let ownPeople = false;
  people.addEventListener('input', () => { ownPeople = people.value !== ''; });
  function syncPeople() { if (!ownPeople) { people.value = range.value; drawMessage(); } }

  /* ---------- letter boards ---------- */

  const NS = 'http://www.w3.org/2000/svg';
  const tray = $('#tray');
  const FOOD = 10;
  const svg = (tag, attrs, ...kids) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); n.append(...kids); return n; };
  const pen = document.createElement('canvas').getContext('2d');
  let shown = '';

  function drawTray(word) {
    pen.font = '900 300px Archivo, Arial, sans-serif';
    const defs = svg('defs', {});
    const out = [];
    let x = 14, i = 0;
    for (const ch of word) {
      if (ch === ' ') { x += 90; i++; continue; }
      const w = pen.measureText(ch).width;
      const food = (i * 3 + 7) % FOOD + 1;
      const id = 'food' + i;
      defs.append(svg('pattern', { id, patternUnits: 'userSpaceOnUse', x: 0, y: 0, width: 280, height: 280 },
        svg('image', { href: `../assets/img/t${food}-460.webp`, width: 280, height: 280, preserveAspectRatio: 'xMidYMid slice' })));
      const t = (cls, dx, dy, extra) => svg('text', { class: cls, x: dx, y: 232 + dy, ...extra }, ch);
      const inner = svg('g', ch === shown[i] ? {} : { class: 'pop' }, t('cast', 9, 13), t('food', 0, 0, { fill: `url(#${id})` }), t('inner', 0, 0), t('wall', 0, 0));
      out.push(svg('g', { transform: `translate(${x.toFixed(1)} 0)` }, inner));
      x += w + 22;
      i++;
    }
    tray.replaceChildren(defs, ...out);
    tray.setAttribute('viewBox', `0 0 ${Math.max(420, x).toFixed(0)} 262`);
    tray.setAttribute('aria-label', 'Letter board preview: ' + word);
    shown = word;
  }
  const input = $('#spell');
  input.addEventListener('input', () => { const w = clean(input.value); drawTray(w || 'YOU'); });
  $('#speller').addEventListener('submit', e => {
    e.preventDefault();
    const w = clean(input.value);
    if (!w) { input.focus(); return; }
    if (!order.words.includes(w)) order.words.push(w);
    changed();
    confirmOn($('button', e.currentTarget));
  });

  /* ---------- photos ---------- */

  const thumbs = $$('#grid button');
  const viewer = $('#viewer'), vImg = $('#v-img');
  let at = 0;
  const visible = () => thumbs.filter(b => !b.hidden);
  function show(i) {
    const set = visible();
    at = (i + set.length) % set.length;
    const im = $('img', set[at]);
    vImg.src = set[at].dataset.full;
    vImg.width = im.width; vImg.removeAttribute('width');
    vImg.alt = im.alt;
    $('#v-cap').textContent = im.alt;
  }
  thumbs.forEach(b => b.addEventListener('click', () => { show(visible().indexOf(b)); viewer.showModal(); document.documentElement.style.overflow = 'hidden'; }));
  $('#v-prev').onclick = () => show(at - 1);
  $('#v-next').onclick = () => show(at + 1);
  $('#v-close').onclick = () => viewer.close();
  viewer.addEventListener('click', e => { if (e.target === viewer) viewer.close(); });
  viewer.addEventListener('close', () => { document.documentElement.style.overflow = ''; vImg.removeAttribute('src'); const b = visible()[at]; if (b) b.focus(); });
  viewer.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(at - 1); if (e.key === 'ArrowRight') show(at + 1); });
  let touchX = null;
  viewer.addEventListener('touchstart', e => { touchX = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
  viewer.addEventListener('touchend', e => { if (touchX === null) return; const d = e.changedTouches[0].clientX - touchX; if (Math.abs(d) > 50) show(at + (d < 0 ? 1 : -1)); touchX = null; });

  // The full gallery is long, so "All" starts with the first 12
  const FIRST = 12;
  const more = $("#more");
  let kind = "all", expanded = false;
  function sift() {
    let n = 0;
    thumbs.forEach(t => { const fits = kind === "all" || t.dataset.kind === kind; if (fits) n++; t.hidden = !fits || (kind === "all" && !expanded && n > FIRST); });
    more.hidden = kind !== "all" || expanded || thumbs.length <= FIRST;
    more.textContent = `Show all ${thumbs.length} photos`;
  }
  $$("[data-filter]").forEach(b => b.addEventListener("click", () => {
    $$("[data-filter]").forEach(o => o.setAttribute("aria-pressed", o === b));
    kind = b.dataset.filter; sift();
  }));
  more.addEventListener("click", () => { expanded = true; sift(); thumbs[FIRST].focus({ preventScroll: true }); });
  sift();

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
  if (!matchMedia("(pointer: coarse)").matches) {
    const text = $("#send-text"), copy = $("#copy");
    text.className = "btn line-light"; copy.className = "btn light";
    text.before(copy);
  }

  drawFinder();
  drawOrder();
  drawMessage();
  drawTray(clean(input.value) || 'PARTY');
  if (document.fonts && document.fonts.load) document.fonts.load('900 300px Archivo').then(() => drawTray(shown));
})();
