'use strict';
// Where the downloads live.
const REPO = 'maskedwolfexe/kusanagi';
// Turn this on when Kusanagi is out.
const OUT = false;
const FILES = { mac: 'Kusanagi.zip', windows: 'Kusanagi-Setup.exe' };
// The steps for the first start, shown as soon as someone presses Download.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const help = (os) => { const d = document.getElementById(`help-${os}`); if (!d || d.open) return; d.showModal(); const v = d.querySelector('video'); if (v && !calm) v.play().catch(() => {}); };
for (const d of document.querySelectorAll('.help')) {
  d.querySelector('button').addEventListener('click', () => d.close());
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  d.addEventListener('close', () => d.querySelector('video')?.pause());
}
// The video on the page plays by itself while you can see it.
if (!calm) { const see = new IntersectionObserver((all) => { for (const e of all) if (e.isIntersecting) e.target.play().catch(() => {}); else e.target.pause(); }, { threshold: 0.4 }); for (const v of document.querySelectorAll('#install video')) see.observe(v); }
{ const show = new URLSearchParams(location.search).get('steps'); if (show === 'mac' || show === 'windows') help(show); } // ?steps=mac shows them before Kusanagi is out.
const draw = (ready) => {
  const mac = /Mac/.test(navigator.platform || navigator.userAgent), order = mac ? ['mac', 'windows'] : ['windows', 'mac'];
  for (const box of document.querySelectorAll('.get')) {
    const links = order.map((os, i) => {
      const a = document.createElement('a');
      a.className = i ? 'play second' : 'play';
      a.textContent = `Download for ${os === 'mac' ? 'Mac' : 'Windows'}`;
      if (ready) { a.href = `https://github.com/${REPO}/releases/latest/download/${FILES[os]}`; a.addEventListener('click', () => help(os)); }
      else a.setAttribute('aria-disabled', 'true');
      return a;
    });
    box.replaceChildren(...links);
    if (!ready) { const p = document.createElement('p'); p.className = 'dim'; p.textContent = 'Not out yet. Coming soon.'; box.append(p); }
  }
};
draw(false);
// The buttons turn on by themselves once both files are in the newest release.
if (OUT) fetch(`https://api.github.com/repos/${REPO}/releases/latest`).then(async (r) => {
  if (r.ok) { const have = (await r.json()).assets.map((a) => a.name); draw(Object.values(FILES).every((f) => have.includes(f))); }
  else if (r.status !== 404) draw(true); // GitHub is busy: assume the files are there
}).catch(() => draw(true));
