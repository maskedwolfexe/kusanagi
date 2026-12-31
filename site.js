'use strict';
// Where the downloads live. Fill this in once, like 'yourname/kusanagi'.
const REPO = 'maskedwolfexe/kusanagi';
const FILES = { mac: 'Kusanagi.zip', windows: 'Kusanagi-Setup.exe' };
{
  const mac = /Mac/.test(navigator.platform || navigator.userAgent), order = mac ? ['mac', 'windows'] : ['windows', 'mac'];
  for (const box of document.querySelectorAll('.get')) {
    const links = order.map((os, i) => {
      const a = document.createElement('a');
      a.className = i ? 'play second' : 'play';
      a.textContent = `Download for ${os === 'mac' ? 'Mac' : 'Windows'}`;
      if (REPO) a.href = `https://github.com/${REPO}/releases/latest/download/${FILES[os]}`;
      else a.setAttribute('aria-disabled', 'true');
      return a;
    });
    box.replaceChildren(...links);
    if (!REPO) { const p = document.createElement('p'); p.className = 'dim'; p.textContent = 'Downloads open soon.'; box.append(p); }
  }
}
