// The store. Items are in store.json. Checkout is in checkout.json: once "open" is true and it has the shop's
// public Tebex token and each item's package number, the buttons sell. The token only identifies the shop, like
// its address does. Tebex's PRIVATE key must never go in this site.
const $ = (q, from = document) => from.querySelector(q), API = 'https://headless.tebex.io/api';
const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const trying = new URLSearchParams(location.search).has('preview'); // store.html?preview shows the form before the shop is open.
let shop = { open: false, token: '', packages: {} }, item = null;
const sells = (it) => shop.open === true && !!shop.token && !!shop.packages[it.id];

function tile(it) {
  const box = make('article', 'it'), pic = make('div', 'pic');
  if (it.inside) box.classList.add('bundle');
  if (it.video) { // Plays by itself, silently, while it is on screen. People who ask for less motion press play instead.
    const v = make('video'); Object.assign(v, { src: it.video, poster: it.picture, muted: true, loop: true, playsInline: true, preload: 'metadata' }); v.setAttribute('playsinline', ''); v.setAttribute('aria-label', `${it.name}, turning`);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) v.controls = true; else new IntersectionObserver((e) => (e[0].isIntersecting ? v.play().catch(() => { v.controls = true; }) : v.pause()), { threshold: .2 }).observe(v);
    pic.append(v);
  } else { const i = make('img'); i.src = it.picture; i.alt = ''; pic.append(i); }
  box.append(pic, make('h3', '', it.name), make('p', '', it.about));
  if (it.inside) { const ul = make('ul', 'in'); for (const [name, about] of it.inside) { const li = make('li'); li.append(make('b', '', name), about); ul.append(li); } box.append(ul); }
  if (it.owner) { box.append(make('p', 'mine', 'Not for sale')); return box; }
  const can = sells(it) || trying, b = make('button', 'play', can ? 'Buy or gift' : 'Coming soon'); b.type = 'button';
  if (can) b.onclick = () => start(it); else { b.disabled = true; b.setAttribute('aria-disabled', 'true'); }
  box.append(make('strong', 'price', `${it.price} USD`), b); return box;
}

// ---- Who gets it ----
const box = $('#buy'), form = $('#who'), go = $('.play', form), err = $('.err', form), fields = { me: $('#me'), them: $('#them') }, found = { me: null, them: null }, turn = { me: 0, them: 0 }, timers = {};
const gift = () => form.elements.for.value === 'gift';
function refresh() {
  $('#friend').hidden = !gift(); const to = gift() ? found.them : found.me;
  $('.gets', form).textContent = to && (!gift() || found.me) ? `${to.name} gets the ${item.name}.` : '';
  const ready = !!found.me && (!gift() || !!found.them); go.toggleAttribute('data-ready', ready);
  if (sells(item)) { go.textContent = 'Go to checkout'; go.removeAttribute('aria-disabled'); } else { go.textContent = 'Checkout opens soon'; go.setAttribute('aria-disabled', 'true'); }
}
function show(k, state, text) { const wrap = fields[k].closest('.name'), say = $('.say', wrap), img = $('img', wrap); say.className = `say ${state}`; say.textContent = text; img.hidden = state !== 'ok'; if (state === 'ok') img.src = `https://mc-heads.net/avatar/${found[k].id}/48`; refresh(); }
// Looks the name up, so nobody pays for a name that is spelled wrong.
async function look(k) {
  const mine = ++turn[k], name = fields[k].value.trim(); found[k] = null;
  if (!name) return show(k, '', '');
  if (!/^\w{3,16}$/.test(name)) return show(k, 'no', 'Usernames have 3 to 16 letters, numbers or _');
  show(k, '', 'Looking for this player…');
  try {
    const r = await fetch(`https://playerdb.co/api/player/minecraft/${encodeURIComponent(name)}`), j = await r.json().catch(() => null); if (mine !== turn[k]) return;
    const p = j && j.data && j.data.player; if (p && p.username && p.raw_id) { found[k] = { name: p.username, id: p.raw_id }; return show(k, 'ok', `Found ${p.username}`); }
    if (r.status >= 500 && !(j && /not_found|invalid/i.test(j.code || ''))) throw new Error('down');
    show(k, 'no', 'No Minecraft: Java Edition player has this name. Check the spelling.');
  } catch { if (mine === turn[k]) show(k, 'no', 'Couldn’t look up names right now. Try again in a minute.'); }
}
for (const k of ['me', 'them']) fields[k].addEventListener('input', () => { found[k] = null; turn[k]++; show(k, '', ''); err.textContent = ''; clearTimeout(timers[k]); timers[k] = setTimeout(() => look(k), 500); });
form.addEventListener('change', (e) => { if (e.target.name === 'for') { refresh(); err.textContent = ''; } });
function start(it) { item = it; $('#buy-name').textContent = it.name; $('.cost', box).textContent = `${it.price} USD`; err.textContent = ''; refresh(); box.showModal(); }

// ---- Checkout: a Tebex basket for this player, then Tebex's own payment page ----
async function call(path, body) {
  const r = await fetch(API + path, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(body) }), j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.detail || j.title || 'Checkout did not answer'); return j.data || j;
}
let busy = false;
form.addEventListener('submit', async (e) => {
  e.preventDefault(); if (busy || !sells(item)) return; err.textContent = '';
  if (!found.me) { err.textContent = 'Type your username first.'; return fields.me.focus(); }
  if (gift() && !found.them) { err.textContent = 'Type your friend’s username first.'; return fields.them.focus(); }
  if (gift() && found.me.id === found.them.id) { err.textContent = 'That is your own username. Type your friend’s, or choose Me.'; return fields.them.focus(); }
  busy = true; go.textContent = 'Opening checkout…'; const here = location.origin + location.pathname, to = gift() ? found.them : found.me;
  try {
    const basket = await call(`/accounts/${encodeURIComponent(shop.token)}/baskets`, { username: found.me.name, complete_url: `${here}?done=${encodeURIComponent(to.name)}`, cancel_url: here, complete_auto_redirect: true, custom: { item: item.id, for: to.id, gift: gift() } });
    const full = await call(`/baskets/${encodeURIComponent(basket.ident)}/packages`, { package_id: String(shop.packages[item.id]), quantity: 1, ...(gift() ? { target_username_id: found.them.id } : {}) });
    const link = (full.links && full.links.checkout) || (basket.links && basket.links.checkout); if (!/^https:\/\/([\w-]+\.)*tebex\.io\//.test(link || '')) throw new Error('No checkout page');
    location.assign(link);
  } catch { err.textContent = 'Checkout didn’t open, and nothing was charged. Try again in a minute, or open a ticket in our Discord.'; busy = false; refresh(); }
});
addEventListener('pageshow', () => { busy = false; });

const get = (f) => fetch(f, { cache: 'no-cache' }).then((r) => r.json());
Promise.all([get('store.json'), get('checkout.json').catch(() => shop)]).then(([all, c]) => {
  shop = { ...shop, ...c }; $('#bundles').replaceChildren(...all.filter((x) => x.inside).map(tile)); $('#items').replaceChildren(...all.filter((x) => !x.inside).map(tile));
  const done = new URLSearchParams(location.search).get('done'), note = $('#note');
  if (done && /^\w{3,16}$/.test(done)) { note.textContent = `Thank you! Tebex is finishing the payment. The cosmetic goes to ${done}.`; note.hidden = false; }
  else if (trying && !all.some(sells)) { note.textContent = 'Preview: you can try the form, but nothing can be bought yet.'; note.hidden = false; }
}).catch(() => { const n = $('#note'); n.textContent = 'The store didn’t load. Refresh the page.'; n.hidden = false; });
