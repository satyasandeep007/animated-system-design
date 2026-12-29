// Puff, the little cloud who guides you through the course, and the light and dark switch.
{
  const open = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="6" ry="8"/><circle class="gl" cx="${x + 2}" cy="${y - 3}" r="2.4"/>`;
  // Eyes | mouth | anything extra
  const FACE = {
    hi: `${open(50, 68)}${open(80, 68)}|<path class="ln" d="M56 81Q65 90 74 81"/>|`,
    happy: '<path class="ln" d="M43 71Q50 60 57 71"/><path class="ln" d="M73 71Q80 60 87 71"/>|<path class="ey" d="M54 79H76Q75 93 65 93T54 79Z"/>|',
    think: `${open(53, 64)}${open(83, 64)}|<path class="ln" d="M59 83H71"/>|`,
    oops: `${open(50, 69)}${open(80, 69)}|<path class="ln" d="M57 86Q65 78 73 86"/>|<path class="rain" d="M30 108C25 115 26 121 30 121S35 115 30 108ZM100 108C95 115 96 121 100 121S105 115 100 108Z"/>`,
  };
  const arm = d => `<path class="lg" d="${d}"/><path class="hand" d="${d}"/>`;
  window.puff = (mood = 'hi') => {
    const [eyes, mouth, extra] = FACE[mood].split('|');
    return `<svg class="puff ${mood === 'happy' ? 'hi' : mood}" viewBox="0 0 128 124" aria-hidden="true"><g class="all"><path class="leg" d="M50 102V114M80 102V114"/><path class="lt" d="M40 121V116Q40 111 45 111H54V121ZM90 121V116Q90 111 85 111H76V121Z"/>${arm('M14 84L3 76')}<g class="arm">${arm('M116 82L126 68')}</g><path class="bd" d="M34 105A22 22 0 0 1 24 64A24 24 0 0 1 56 34A27 27 0 0 1 102 54A26 26 0 0 1 96 105Z"/><path class="sh" d="M32 97Q40 101 48 97Q58 102 68 97Q80 102 94 97"/><path class="lt bolt" d="M116 18L106 32H113L109 43L122 28H115Z"/><circle class="ck" cx="37" cy="81" r="5"/><circle class="ck" cx="93" cy="81" r="5"/><g class="eyes ey">${eyes}</g>${mouth}${extra}</g></svg>`;
  };
  const root = document.documentElement;
  const SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M5 19l1.4-1.4M17.6 6.4L19 5"/></svg>';
  const MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.500 10.500Z"/></svg>';
  window.siteBar = (home, middle, right = '') => {
    const t = document.createElement('template');
    t.innerHTML = `<div class="site"><div class="wrap"><a class="name" href="${home}" aria-label="System design course, home">${puff()}<span>System design course</span></a>${middle}<div class="right">${right}<button type="button" id="theme"></button></div></div></div>`;
    const bar = t.content.firstElementChild, b = bar.querySelector('#theme');
    const draw = () => { const dark = root.dataset.theme === 'dark'; b.innerHTML = dark ? SUN : MOON; b.setAttribute('aria-label', dark ? 'Use the light theme' : 'Use the dark theme'); };
    b.addEventListener('click', () => { root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'; try { localStorage.setItem('theme', root.dataset.theme); } catch { /* storage may be blocked */ } draw(); });
    draw();
    return bar;
  };
  window.party = () => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const box = document.createElement('div'), colours = ['--blue', '--rose', '--violet', '--sun', '--ok'];
    box.className = 'party';
    box.innerHTML = Array.from({ length: 60 }, (_, i) => `<i style="left:${Math.random() * 100}%;background:var(${colours[i % 5]});--x:${Math.random() * 160 - 80}px;animation-delay:${Math.random() * .7}s"></i>`).join('');
    document.body.append(box);
    setTimeout(() => box.remove(), 3400);
  };
}
// The voice assistant is extra, so it loads last and the page never waits for it
document.head.append(Object.assign(document.createElement('script'), { src: new URL('assistant.js', document.currentScript.src).href }));
