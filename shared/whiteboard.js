// Puts the big whiteboard on the page: zoom, full screen, and drawing it step by step like in an interview.
{
  const KIND = { edge: 'edgebox' }, G = 14;
  const NAMES = { write: 'Writes and orders', read: 'Reads', later: 'Later, nobody waits' };
  // A line with soft corners
  const soft = pts => pts.map(([x, y], i) => {
    if (!i) return `M${x} ${y}`;
    const n = pts[i + 1];
    if (!n) return `L${x} ${y}`;
    const p = pts[i - 1], cut = (a, b) => { const d = Math.hypot(a[0] - b[0], a[1] - b[1]), r = Math.min(12, d / 2); return [b[0] + (a[0] - b[0]) * r / d, b[1] + (a[1] - b[1]) * r / d]; }, a = cut(p, [x, y]), b = cut(n, [x, y]);
    return `L${a}Q${x} ${y} ${b}`;
  }).join('');
  const shape = (o, w, h) => {
    if (o.kind === 'store' || o.kind === 'cache') return `<path class="shape" d="M0 11V${h - 11}A${w / 2} 11 0 0 0 ${w} ${h - 11}V11A${w / 2} 11 0 0 0 0 11Z"/><ellipse class="shape lid" cx="${w / 2}" cy="11" rx="${w / 2}" ry="11"/>`;
    if (o.kind === 'queue') return `<rect class="shape" width="${w}" height="${h}" rx="14"/><path class="lanes" d="${[1, 2, 3].map(k => `M${w - k * 7} 9V${h - 9}`).join('')}"/>`;
    return `<rect class="shape" width="${w}" height="${h}" rx="${o.kind === 'client' ? 26 : 12}"/>`;
  };
  const box = (id, o) => {
    const w = o.w * G, h = o.h * G, lid = o.kind === 'store' || o.kind === 'cache' ? 8 : 0;
    if (o.kind === 'note') return `<g class="sticky" data-box="${id}" transform="translate(${o.x * G} ${o.y * G})"><g><rect width="${w}" height="${h}" rx="4"/><text x="14" y="25" class="t">${esc(o.name)}</text>${o.lines.map((s, i) => `<text x="14" y="${45 + i * 17}">${esc(s)}</text>`).join('')}</g></g>`;
    const high = 20 + (o.tech ? 17 : 0) + o.lines.length * 16, top = (h - high) / 2 + 15 + lid;
    return `<g class="node ${KIND[o.kind] || o.kind}" data-box="${id}" transform="translate(${o.x * G} ${o.y * G})"><g>${shape(o, w, h)}${badge(KIND[o.kind] || o.kind, 2, 2)}<text x="${w / 2}" y="${top}" class="t">${esc(o.name)}</text>${o.tech ? `<text x="${w / 2}" y="${top + 18}" class="tech">${esc(o.tech)}</text>` : ''}${o.lines.map((s, i) => `<text x="${w / 2}" y="${top + 18 + (o.tech ? 17 : 0) + i * 16}" class="why">${esc(s)}</text>`).join('')}</g></g>`;
  };
  const picture = (d, name) => `<svg viewBox="0 0 ${d.w} ${d.h}" width="${d.w}" height="${d.h}" role="img" aria-label="${esc(name)}"><defs>${Object.keys(NAMES).map(k => `<marker id="tip-${k}" class="tip ${k}" viewBox="0 0 10 10" refX="8.500" refY="5" markerWidth="13" markerHeight="13" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0L10 5L0 10Z"/></marker>`).join('')}</defs>
    ${d.zones.map(z => `<g class="zone z-${z.colour}" data-of="${z.ids.join(' ')}"><rect x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}" rx="16"/><g class="tag"><rect x="${z.tag.x}" y="${z.tag.y}" width="${z.tag.w}" height="26" rx="8"/><text x="${z.tag.x + z.tag.w / 2}" y="${z.tag.y + 18}">${esc(z.name)}</text></g></g>`).join('')}
    ${d.lines.map(l => `<g class="way ${l.kind}" data-of="${l.a} ${l.b}"><path pathLength="1" d="${soft(l.points)}" marker-end="url(#tip-${l.kind})"/><path class="run" d="${soft(l.points)}"/></g>`).join('')}
    ${Object.entries(d.boxes).map(([id, o]) => box(id, o)).join('')}
    ${d.lines.filter(l => l.spot).map(l => `<g class="word ${l.kind}" data-of="${l.a} ${l.b}"><rect x="${l.spot.x}" y="${l.spot.y}" width="${l.spot.w}" height="${l.spot.h}" rx="7"/><text x="${l.spot.x + l.spot.w / 2}" y="${l.spot.y + 15}">${esc(l.label)}</text></g>`).join('')}</svg>`;

  const list = items => `<ul>${items.map(x => `<li>${x}</li>`).join('')}</ul>`;
  const end = flow => { const s = flow.steps[flow.steps.length - 1], tones = [s.tone, ...Object.values(s.set || {}).map(v => v.tone)]; return tones.some(t => t === 'bad' || t === 'down') ? 'bad' : tones.includes('wait') ? 'wait' : 'ok'; };
  const parts = (L, d) => [
    ['Scope', 5, 'First I agree on what we build, and what we leave out. I ask before I draw.', `<div class="mini">${L.needs.map(([tag, t, x]) => `<p><b class="${/must/i.test(tag) ? 'must' : ''}">${esc(tag)}</b><strong>${esc(t)}</strong> ${esc(x)}</p>`).join('')}</div>`],
    ['Numbers and targets', 4, 'Only numbers that change the design. I say aloud that they are assumptions.', `<div class="nums">${L.facts.slice(0, 3).map(([n, t]) => `<p><b>${esc(n)}</b>${esc(t.split('. ')[0].replace(/\.$/, ''))}</p>`).join('')}</div><p class="load">${esc(L.board.load)}</p>${list(L.targets.slice(0, 4).map(([k, v]) => `<strong>${esc(k)}:</strong> ${esc(v)}`))}`],
    ['APIs', 3, 'The main calls. Each one becomes an arrow in the picture.', `<div class="calls">${L.apis.map(a => `<p><b class="${a.verb}">${a.verb}</b><code>${esc(a.path)}</code><span>${esc(a.title)}. ${esc(a.why)}</span></p>`).join('')}</div>`],
    ['The big picture', 10, '', `<div class="keyline">${Object.entries(NAMES).filter(([k]) => d.lines.some(l => l.kind === k)).map(([k, t]) => `<span class="${k}"><i></i>${t}</span>`).join('')}</div>${picture(d, 'Whiteboard: ' + L.title)}`],
    ['Tables', 2, 'What I store, and which key finds it. Bold is the key, an arrow points to another table.', `<div class="tabs2">${L.tables.map(t => `<section><h4>${esc(t.name)}</h4>${t.cols.map(([n, type, k]) => `<p class="${k === 'PK' ? 'pk' : ''}">${esc(n)}<span>${k && k !== 'PK' ? `→ ${esc(k)}` : esc(type)}</span></p>`).join('')}</section>`).join('')}</div>`],
    ['The hard part', 15, `Now the hardest question: ${L.problem.replace(/\.$/, '')}. I show the simple way, why it breaks, and what I pick.`, `<p class="asked">${esc(L.problem)}</p><div class="ways">${L.hard.flows.map(f => `<section class="${end(f)}"><h4>${esc(f.name)}</h4><ol>${f.steps.map(s => `<li>${esc(s.title)}</li>`).join('')}</ol></section>`).join('')}</div><p class="pick"><b>I pick: ${esc(L.options[L.pick || 0][0])}.</b> ${esc(L.options[L.pick || 0][1])}. The price: ${esc(L.options[L.pick || 0][2]).replace(/^./, c => c.toLowerCase())}.</p>`],
    ['When something breaks', 4, 'I break one part after another and say what people would notice.', `<div class="breaks">${L.faults.map(f => `<section><h4>${esc(f.name)}</h4><p>${f.steps.slice(1).map(s => esc(s.title)).join('. ')}.</p></section>`).join('')}</div>`],
    ['What I trade', 1, 'Every choice has a price. I name it before they ask.', `<div class="trades">${L.tradeoffs.map(([a, b, c]) => `<p><strong>${esc(a)}</strong> <span>instead of ${esc(b).replace(/^./, x => x.toLowerCase())}</span><br>${esc(c)}</p>`).join('')}</div>`],
    ['To sum up', 1, 'Three or four sentences to finish. Then I ask what they want to look at more closely.', `<p class="sumup">${esc(L.pitch)}</p>`],
  ];

  class Whiteboard {
    constructor(host, L) {
      const d = this.d = layBoard(L.board), all = parts(L, d), wide = d.w + 48;
      Object.assign(this, { host, wide, i: -1, playing: false, scale: 1 });
      const minute = all.map((p, i) => all.slice(0, i).reduce((s, q) => s + q[1], 0));
      this.steps = all.flatMap(([name, min, say], z) => z === 3 ? d.draw.map(([t, x, ids], k) => ({ z, name: t, say: x, from: minute[z] + Math.round(min * k / d.draw.length), to: minute[z] + Math.round(min * (k + 1) / d.draw.length), ids: ids.split(' ') })) : [{ z, name, say, from: minute[z], to: minute[z] + min }]);
      host.className = 'wb';
      host.innerHTML = `<div class="wb-bar"><button type="button" class="btn main" data-do="play">Draw it step by step</button><button type="button" class="btn" data-do="back" hidden>Back</button><button type="button" class="btn" data-do="next" hidden>Next</button><button type="button" class="btn" data-do="end" hidden>Show all</button><p class="now" aria-live="polite"></p><span class="zoom"><button type="button" class="btn" data-do="out" aria-label="Zoom out">−</button><button type="button" class="btn" data-do="fit">Fit</button><button type="button" class="btn" data-do="in" aria-label="Zoom in">+</button><button type="button" class="btn" data-do="full">Full screen</button></span></div>
        <div class="wb-view" tabindex="0" role="region" aria-label="Whiteboard, can be moved sideways"><div class="wb-page" style="width:${wide}px">${all.map(([name, , , html], z) => `<section class="wb-z wb-${z + 1}" data-z="${z}"><h3><b>${z + 1}</b>${esc(name)}</h3>${html}</section>`).join('')}</div></div>`;
      this.view = host.querySelector('.wb-view'); this.page = host.querySelector('.wb-page');
      host.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (b) this.act(b.dataset.do); });
      document.addEventListener('fullscreenchange', () => { host.querySelector('[data-do="full"]').textContent = document.fullscreenElement === host ? 'Close' : 'Full screen'; this.fit(); });
      new ResizeObserver(() => { if (host.clientWidth && host.clientWidth !== this.seen) { this.seen = host.clientWidth; this.fit(); } }).observe(host);
      if (!host.requestFullscreen) host.querySelector('[data-do="full"]').hidden = true;
      this.drag();
      this.fit();
    }
    // As wide as the screen, but never too small to read. On a phone you move it with your finger
    fit() { const room = this.view.clientWidth; if (room) this.size(Math.max(room / this.wide, room < 720 ? .62 : .5)); }
    size(s) {
      const v = this.view, x = (v.scrollLeft + v.clientWidth / 2) / this.scale, y = (v.scrollTop + v.clientHeight / 2) / this.scale;
      this.scale = Math.min(2, Math.max(.2, s));
      this.page.style.zoom = this.scale;
      v.scrollLeft = x * this.scale - v.clientWidth / 2; v.scrollTop = y * this.scale - v.clientHeight / 2;
    }
    drag() {
      const v = this.view; let from;
      v.addEventListener('pointerdown', () => clearTimeout(this.pan));
      v.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button === 0 && v.scrollWidth > v.clientWidth + 2) from = [e.clientX, e.clientY, v.scrollLeft, v.scrollTop]; });
      addEventListener('pointermove', e => { if (from) { e.preventDefault(); v.classList.add('drag'); v.scrollLeft = from[2] - e.clientX + from[0]; v.scrollTop = from[3] - e.clientY + from[1]; } });
      addEventListener('pointerup', () => { from = null; v.classList.remove('drag'); });
    }
    act(what) {
      if (what === 'in' || what === 'out') return this.size(this.scale * (what === 'in' ? 1.25 : .8));
      if (what === 'fit') return this.fit();
      if (what === 'full') return document.fullscreenElement ? document.exitFullscreen() : this.host.requestFullscreen?.();
      if (what === 'end') return this.finish();
      if (what === 'play') { this.playing = !this.playing; return this.playing ? this.go(this.i < 0 ? 0 : this.i) : this.rest(); }
      const to = this.i + (what === 'next' ? 1 : -1);
      if (to >= this.steps.length) return this.finish();
      if (to >= 0) this.go(to);
    }
    rest() { clearTimeout(this.timer); this.buttons(); }
    buttons() {
      const on = this.i >= 0, b = k => this.host.querySelector(`[data-do="${k}"]`);
      b('play').textContent = !on ? (this.done ? 'Draw it again' : 'Draw it step by step') : this.playing ? 'Pause' : 'Play';
      for (const k of ['back', 'next', 'end']) b(k).hidden = !on;
      this.host.classList.toggle('drawing', on);
    }
    finish() {
      this.i = -1; this.playing = false; this.done = true; clearTimeout(this.timer); clearTimeout(this.pan);
      this.host.querySelectorAll('.todo, .fresh').forEach(x => x.classList.remove('todo', 'fresh'));
      this.host.querySelector('.now').textContent = '';
      this.buttons();
    }
    go(i) {
      clearTimeout(this.timer); clearTimeout(this.pan);
      this.i = i;
      const s = this.steps[i], shown = new Set(this.steps.slice(0, i + 1).flatMap(x => x.ids || [])), before = new Set(this.steps.slice(0, i).flatMap(x => x.ids || []));
      this.host.querySelectorAll('.wb-z').forEach(x => { x.classList.toggle('todo', +x.dataset.z > s.z); x.classList.toggle('fresh', +x.dataset.z === s.z && !s.ids); });
      const set = (x, ids, need) => { x.classList.toggle('todo', !need(k => shown.has(k), ids)); x.classList.toggle('fresh', !!s.ids && need(k => shown.has(k), ids) && !need(k => before.has(k), ids)); };
      this.host.querySelectorAll('[data-box]').forEach(x => set(x, [x.dataset.box], (f, ids) => ids.every(f)));
      this.host.querySelectorAll('.way, .word').forEach(x => set(x, x.dataset.of.split(' '), (f, ids) => ids.every(f)));
      this.host.querySelectorAll('.zone').forEach(x => set(x, x.dataset.of.split(' '), (f, ids) => ids.some(f)));
      this.host.querySelector('.now').innerHTML = `<b>Minute ${s.from} to ${s.to}: ${esc(s.name)}</b> ${esc(s.say)}`;
      this.buttons();
      this.look(s.ids ? [...this.host.querySelectorAll('[data-box].fresh')] : [this.host.querySelector(`[data-z="${s.z}"]`)]);
      if (this.playing) this.timer = setTimeout(() => i + 1 < this.steps.length ? this.go(i + 1) : this.finish(), Math.max(3200 + s.say.length * 52, this.view.clientWidth < 720 ? 7000 : 0));
    }
    // Bring the new part into sight, in the frame and on the page
    look(items) {
      const r = items.map(x => x.getBoundingClientRect()), v = this.view.getBoundingClientRect(), bar = this.host.querySelector('.wb-bar').getBoundingClientRect();
      if (!r.length) return;
      const l = Math.min(...r.map(q => q.left)), t = Math.min(...r.map(q => q.top)), w = Math.max(...r.map(q => q.right)) - l, h = Math.max(...r.map(q => q.bottom)) - t, how = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
      this.view.scrollBy({ left: l - v.left - Math.max(16, (v.width - w) / 2), top: document.fullscreenElement === this.host ? t - v.top - Math.max(16, (v.height - h) / 2) : 0, behavior: how });
      // Wider than the screen: show the left side first, then move to the right side
      if (w > v.width) this.pan = setTimeout(() => this.view.scrollBy({ left: Math.max(...items.map(x => x.getBoundingClientRect().right)) - v.right + 16, behavior: how }), 3000);
      if (document.fullscreenElement === this.host) return;
      const low = getComputedStyle(this.host.querySelector('.wb-bar')).position === 'fixed', top = low ? 64 : bar.height + 74, room = innerHeight - top - (low ? bar.height : 0);
      if (t < top || t + h > top + room - 10) scrollBy({ top: t - top - Math.max(16, (room - h) / 2), behavior: how });
    }
  }
  window.Whiteboard = Whiteboard;
}
