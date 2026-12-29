// Buddy, the little server who guides you through the course, and the light and dark switch.
{
  const FACE = {
    hi: '<circle cx="46" cy="58" r="6"/><circle cx="74" cy="58" r="6"/>|<path class="ln" d="M50 73Q60 82 70 73"/>',
    happy: '<path class="ln" d="M39 60Q46 50 53 60"/><path class="ln" d="M67 60Q74 50 81 60"/>|<path class="ey" d="M47 70H73Q71 86 60 86T47 70Z"/>',
    think: '<circle cx="48" cy="55" r="6"/><circle cx="76" cy="55" r="6"/>|<path class="ln" d="M53 77H68"/>',
    oops: '<circle cx="46" cy="58" r="6"/><circle cx="74" cy="58" r="6"/>|<path class="ln" d="M51 79Q60 71 69 79"/>',
  };
  window.buddy = (mood = 'hi') => {
    const [eyes, mouth] = FACE[mood].split('|');
    return `<svg class="buddy ${mood === 'happy' ? 'hi' : mood}" viewBox="0 0 128 124" aria-hidden="true"><g class="all"><path class="lg" d="M44 104V116M76 104V116M18 74L8 86"/><g class="arm"><path class="lg" d="M102 74L116 62"/></g><path class="lg" d="M60 24V12"/><circle class="lt" cx="60" cy="9" r="7"/><rect class="bd" x="16" y="22" width="88" height="84" rx="22"/><rect class="fc" x="26" y="38" width="68" height="54" rx="17"/><circle class="lt" cx="36" cy="30" r="3"/><circle class="lt" cx="47" cy="30" r="3" style="animation-delay:-.6s"/><circle class="ck" cx="35" cy="73" r="5"/><circle class="ck" cx="85" cy="73" r="5"/><g class="eyes ey">${eyes}</g>${mouth}</g></svg>`;
  };
  const root = document.documentElement;
  const SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M5 19l1.4-1.4M17.6 6.4L19 5"/></svg>';
  const MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.500 10.500Z"/></svg>';
  window.siteBar = (home, middle, right = '') => {
    const t = document.createElement('template');
    t.innerHTML = `<div class="site"><div class="wrap"><a class="name" href="${home}" aria-label="System design course, home">${buddy()}<span>System design course</span></a>${middle}<div class="right">${right}<button type="button" id="theme"></button></div></div></div>`;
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
