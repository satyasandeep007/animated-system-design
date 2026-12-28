// A small moving picture of a lesson, drawn from the same map as its big one.
{
  const FILL = { client: '#f3f5ee', edgebox: '#a9b8ff', service: '#6ff2be', store: '#ffd3a3', cache: '#a9b8ff', queue: '#ffd3a3', state: '#6ff2be', cells: '#6ff2be', object: '#6ff2be' };
  window.thumb = ([w, h, boxes, wires, path]) => {
    const at = i => boxes[i], line = path.map((i, k) => `${k ? 'L' : 'M'}${at(i)[0]} ${at(i)[1]}`).join('');
    return `<svg class="thumb" viewBox="0 0 ${w} ${h}" aria-hidden="true">${wires.map(([a, b]) => `<path d="M${at(a)[0]} ${at(a)[1]}L${at(b)[0]} ${at(b)[1]}" stroke="#2f5f4e" stroke-width="5"/>`).join('')}${path.length > 1 ? `<circle r="15" fill="#6ff2be"><animateMotion dur="${path.length * .9}s" repeatCount="indefinite" path="${line}"/></circle>` : ''}${boxes.map(([x, y, k]) => { const s = k === 'cells' ? [150, 58] : [92, 50]; return `<rect x="${x - s[0] / 2}" y="${y - s[1] / 2}" width="${s[0]}" height="${s[1]}" rx="${k === 'state' || k === 'queue' ? 25 : 11}" fill="${k === 'client' ? FILL.client : '#0f241d'}" stroke="${FILL[k] || '#6ff2be'}" stroke-width="4"/>`; }).join('')}</svg>`;
  };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Pictures only move while they are on screen
  const eye = new IntersectionObserver(list => list.forEach(e => e.isIntersecting && !calm ? e.target.unpauseAnimations() : e.target.pauseAnimations()));
  window.watchThumbs = root => root.querySelectorAll('svg.thumb').forEach(s => { s.pauseAnimations(); eye.observe(s); });
}
