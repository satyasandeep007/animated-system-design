// The animated stage. Give it boxes, wires and flows, and it draws the diagram,
// moves a labelled dot along the wires and keeps the step list in time with it.
// Nothing here knows about any one case study. See ../CONTRIBUTING.md for the data format.
{
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  // A small sign on each box, so its job can be seen at a glance
  const SIGN = {
    client: ['Person or app', 'M0-1.200A2.300 2.300 0 1 0-.01-1.200M-4.500 5.500A4.500 4.500 0 0 1 4.500 5.500'], edgebox: ['Entry point', 'M0-5.500L5-3.500V0Q5 4 0 6Q-5 4-5 0V-3.500Z'],
    service: ['Server or class', 'M-5-4.500H5V-.8H-5ZM-5 1H5V4.700H-5ZM-2.800-2.600H-2.700M-2.800 2.900H-2.700'], store: ['Database', 'M-4.500-3.500A4.500 1.800 0 0 0 4.500-3.500A4.500 1.800 0 0 0-4.500-3.500V3.500A4.500 1.800 0 0 0 4.500 3.500V-3.500M-4.500 0A4.500 1.800 0 0 0 4.500 0'],
    cache: ['Fast memory', 'M1.500-6L-3.500 1H0L-1.500 6L3.500-1H0Z'], queue: ['Queue', 'M-5-4V4M-1.700-4V4M1.700-4V4M5-4V4'], state: ['State or rule', 'M-4.500 0L-1.500 3.500L4.500-3.500'], cells: ['List of values', 'M-5-3H-1V3H-5ZM1-3H5V3H1Z'],
  };
  const badge = (kind, x, y) => SIGN[kind] ? `<g class="badge" transform="translate(${x} ${y})"><circle r="11"/><path d="${SIGN[kind][1]}"/></g>` : '';

  // Points along a curve and along a line with corners, to test what they touch
  const curve = (a, b, c, d) => Array.from({ length: 41 }, (_, i) => { const t = i / 40, u = 1 - t; return [0, 1].map(k => u ** 3 * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t ** 3 * d[k]); });
  const line = way => way.slice(1).flatMap((b, i) => { const a = way[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5)); return Array.from({ length: n + 1 }, (_, k) => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); });
  const rounded = way => way.map((c, i) => {
    if (!i) return `M${c[0]} ${c[1]}`;
    if (i === way.length - 1) return `L${c[0]} ${c[1]}`;
    const near = o => { const d = Math.hypot(o[0] - c[0], o[1] - c[1]), r = Math.min(12, d / 2); return d ? [c[0] + (o[0] - c[0]) / d * r, c[1] + (o[1] - c[1]) / d * r] : c; };
    const [x1, y1] = near(way[i - 1]), [x2, y2] = near(way[i + 1]);
    return `L${x1} ${y1}Q${c[0]} ${c[1]} ${x2} ${y2}`;
  }).join('');

  // Outline of a box, centred on 0,0
  const outline = (kind, w, h) => {
    const x = -w / 2, y = -h / 2;
    if (kind === 'store' || kind === 'cache') {
      const r = 7;
      return `<path class="shape" d="M${x} ${y + r}A${w / 2} ${r} 0 0 1 ${-x} ${y + r}V${-y - r}A${w / 2} ${r} 0 0 1 ${x} ${-y - r}Z"/><path class="rim" d="M${x} ${y + r}A${w / 2} ${r} 0 0 0 ${-x} ${y + r}"/>`;
    }
    return `<rect class="shape" x="${x}" y="${y}" width="${w}" height="${h}" rx="${{ queue: h / 2, state: h / 2, client: 15 }[kind] || 10}"/>`;
  };

  // A box with a row of small tiles in it: a queue, a list, a set of bits. *a is lit, !a is wrong, ~a is waiting, _ is empty.
  const TILE = { '*': 'lit', '!': 'no', '~': 'wt', _: 'empty', '': '' };
  const cells = (name, text, w, h) => {
    const list = text.split(/\s+/).filter(Boolean), gap = 3, cw = Math.min(38, (w - 16 + gap) / Math.max(1, list.length) - gap), x0 = -(list.length * (cw + gap) - gap) / 2;
    return `<rect class="shape" x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="12"/><text y="${-h / 2 + 18}" font-size="13">${esc(name)}</text>` + list.map((t, i) => {
      const mark = '*!~_'.includes(t[0]) ? t[0] : '', word = mark ? t.slice(1) : t, x = x0 + i * (cw + gap);
      return `<g class="tile ${TILE[mark]}"><rect x="${x}" y="${h / 2 - 35}" width="${cw}" height="26" rx="7"/><text x="${x + cw / 2}" y="${h / 2 - 17.5}" font-size="${Math.min(13, cw / Math.max(1, word.length) * 1.55)}">${esc(word)}</text></g>`;
    }).join('') + badge('cells', -w / 2 + 2, -h / 2 + 2);
  };

  // Colours for comments, strings and common words in the code samples
  const WORDS = /\b(class|interface|type|const|let|new|return|if|else|for|of|in|while|throw|implements|extends|static|private|readonly|async|await|import|from|export|this|super|abstract|function|try|catch|finally|null|true|false|SELECT|FROM|WHERE|INSERT|INTO|VALUES|UPDATE|SET|DELETE|BEGIN|COMMIT|ROLLBACK|CREATE|TABLE|INDEX|PRIMARY|KEY|ON|AND|OR|NOT|NULL|ORDER|BY|LIMIT|JOIN|UNIQUE|CONFLICT|DO|NOTHING|RETURNING|FOR|GET|POST|PUT|DELETE)\b/g;
  const paint = text => text.split(/(\/\/.*|--(?= ).*|'[^'\n]*'|`[^`]*`|"[^"\n]*")/).map((t, i) => i % 2 ? `<span class="${/^(\/\/|--)/.test(t) ? 'cm' : 'st'}">${esc(t)}</span>` : esc(t).replace(WORDS, '<span class="kw">$1</span>')).join('');

  class Stage {
    constructor(host, spec) {
      Object.assign(this, { host, spec, flow: 0, i: 0, speed: 1, token: 0, playing: !calm.matches, away: true });
      host.classList.add('stage');
      host.innerHTML = `
        <div class="picks" role="group" aria-label="Choose what to watch"${spec.flows.length < 2 ? ' hidden' : ''}>${spec.flows.map((f, n) => `<button type="button" data-flow="${n}">${esc(f.name)}</button>`).join('')}</div>
        <div class="stage-row">
          <div class="board"><svg role="group" aria-label="${esc(spec.label)}"></svg>
            <div class="bar"><button type="button" data-do="back" aria-label="Previous step">Back</button><button type="button" class="go" data-do="play">Play</button><button type="button" data-do="next" aria-label="Next step">Next</button><i></i><button type="button" data-do="speed" aria-label="Playback speed">1x</button></div>
          </div>
          <div><div class="about" hidden></div><ol class="steps"></ol></div>
        </div>
        <ul class="key" aria-label="What the signs mean">${[...new Set(Object.values(spec.nodes).map(n => n.kind))].filter(k => SIGN[k]).map(k => `<li><svg viewBox="-12 -12 24 24" class="node ${k}" aria-hidden="true">${badge(k, 0, 0)}</svg>${SIGN[k][0]}</li>`).join('')}</ul>
        <div class="code" hidden></div>`;
      this.svg = host.querySelector('svg');
      this.list = host.querySelector('.steps');
      this.info = host.querySelector('.about');
      this.bar = host.querySelector('.bar i');
      host.addEventListener('click', e => this.click(e));
      this.svg.addEventListener('keydown', e => {
        const n = e.target.closest('[data-node]');
        if (n && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); this.explain(n.dataset.node); }
      });
      this.draw();
      this.hold();
      this.pick(0);
      this.button();
      this.watch = new ResizeObserver(() => {
        if (!host.clientWidth || host.clientWidth === this.width) return;
        const flip = this.tall !== this.isTall();
        if (flip) this.draw();
        this.hold();
        if (flip) this.go(this.i);
      });
      this.watch.observe(host);
      // Rest while the picture is out of sight or its tab is closed
      this.sight = new IntersectionObserver(([e]) => {
        const away = !e.isIntersecting;
        if (away === this.away) return;
        this.away = away;
        if (this.playing) this.go(this.i);
      }, { threshold: .35 });
      this.sight.observe(host.querySelector('.board'));
    }

    get steps() { return this.spec.flows[this.flow].steps; }
    isTall() { return this.host.clientWidth < 720; }
    place(id) {
      const n = this.spec.nodes[id], [x, y] = this.tall ? n.tall : n.at;
      const [w, h] = n.size ? n.size[this.tall ? 1 : 0] : this.tall ? [108, 42] : [126, 48];
      return { x, y, w, h };
    }
    wire(a, b) { return this.spec.edges.find(e => (e.a === a && e.b === b) || (e.a === b && e.b === a)); }

    // The line between two boxes, always drawn from a to b
    route(a, b, e = {}) {
      const p = this.place(a), q = { ...this.place(b) }, lane = this.tall ? e.laneTall : e.lane, port = this.tall ? e.portTall : e.port;
      if (lane != null) {
        const s = Math.sign(q.x - p.x), up = lane < p.y ? 1 : -1, r = 14;
        return `M${p.x} ${p.y - up * p.h / 2}V${lane + up * r}Q${p.x} ${lane} ${p.x + s * r} ${lane}H${q.x - s * r}Q${q.x} ${lane} ${q.x} ${lane + up * r}V${q.y - up * q.h / 2}`;
      }
      const dx = q.x - p.x, dy = q.y - p.y;
      const across = this.tall ? Math.abs(dy) < (p.h + q.h) / 2 + 8 : Math.abs(dx) > (p.w + q.w) / 2 + 8;
      if (across) {
        const s = Math.sign(dx), x1 = p.x + s * p.w / 2, x2 = q.x - s * q.w / 2, y2 = q.y + (port || 0), m = (x1 + x2) / 2;
        if (this.spec.grid && !this.clear(a, b, curve([x1, p.y], [m, p.y], [m, y2], [x2, y2]))) return this.around(a, b, p, q);
        return `M${x1} ${p.y}C${m} ${p.y} ${m} ${y2} ${x2} ${y2}`;
      }
      const s = Math.sign(dy), y1 = p.y + s * p.h / 2, y2 = q.y - s * q.h / 2, x2 = q.x + (port || 0), m = (y1 + y2) / 2;
      if (this.spec.grid && !this.clear(a, b, curve([p.x, y1], [p.x, m], [x2, m], [x2, y2]))) return this.around(a, b, p, q);
      return `M${p.x} ${y1}C${p.x} ${m} ${x2} ${m} ${x2} ${y2}`;
    }

    // Does a line miss every other box?
    clear(a, b, points) {
      const others = Object.keys(this.spec.nodes).filter(id => id !== a && id !== b).map(id => this.place(id));
      return points.every(([x, y]) => !others.some(o => Math.abs(x - o.x) < o.w / 2 + 1 && Math.abs(y - o.y) < o.h / 2 + 1));
    }
    // The shortest way from p to q through the gaps between rows and columns
    around(a, b, p, q) {
      const all = Object.keys(this.spec.nodes).map(id => this.place(id)), [W, H] = this.spec.size[this.tall ? 1 : 0];
      const gaps = (k, half, end) => { const at = [...new Set(all.map(n => n[k]))].sort((x, y) => x - y); return [Math.max(4, at[0] - half), ...at.slice(1).map((v, i) => (v + at[i]) / 2), Math.min(end - 4, at[at.length - 1] + half)]; };
      const xs = gaps('x', this.tall ? 60 : 78, W), ys = gaps('y', this.tall ? 40 : 48, H), ways = [];
      const side = (n, x) => [n.x + Math.sign(x - n.x) * n.w / 2, n.y], end = (n, y) => [n.x, n.y + Math.sign(y - n.y) * n.h / 2];
      for (const y of ys) ways.push([end(p, y), [p.x, y], [q.x, y], end(q, y)]);
      for (const x of xs) ways.push([side(p, x), [x, p.y], [x, q.y], side(q, x)]);
      for (const x of xs) for (const y of ys) {
        ways.push([end(p, y), [p.x, y], [x, y], [x, q.y], side(q, x)], [side(p, x), [x, p.y], [x, y], [q.x, y], end(q, y)]);
        for (const x2 of xs) ways.push([side(p, x), [x, p.y], [x, y], [x2, y], [x2, q.y], side(q, x2)]);
      }
      const length = w => w.slice(1).reduce((sum, c, i) => sum + Math.abs(c[0] - w[i][0]) + Math.abs(c[1] - w[i][1]), w.length * 12);
      const inside = (n, [x, y]) => Math.abs(x - n.x) < n.w / 2 - 1 && Math.abs(y - n.y) < n.h / 2 - 1;
      const good = ways.filter(w => { const pts = line(w); return this.clear(a, b, pts) && !pts.some(c => inside(p, c) || inside(q, c)); }).sort((v, w) => length(v) - length(w))[0];
      return good ? rounded(good) : `M${p.x} ${p.y}L${q.x} ${q.y}`;
    }

    draw() {
      this.tall = this.isTall();
      const { nodes, edges, size } = this.spec, [W, H] = size[this.tall ? 1 : 0];
      this.W = W;
      this.svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      this.svg.innerHTML =
        edges.map((e, n) => `<path class="edge" data-edge="${n}" d="${this.route(e.a, e.b, e)}"${e.quiet || (this.tall && e.quietTall) ? ' visibility="hidden"' : ''}/>`).join('') +
        Object.keys(nodes).map(id => {
          const n = nodes[id], p = this.place(id);
          const act = n.about ? 'tabindex="0" role="button"' : '';
          return `<g data-node="${id}" ${act} aria-label="${esc(n.name)}" transform="translate(${p.x} ${p.y})"></g>`;
        }).join('') + '<g class="moves"></g>';
      this.layer = this.svg.querySelector('.moves');
    }

    // Everything that has changed by the end of step n
    after(n) {
      const all = {};
      this.steps.slice(0, n + 1).forEach(s => Object.entries(s.set || {}).forEach(([id, v]) => { all[id] = { ...all[id], ...v }; }));
      return all;
    }
    paint(state, lit = []) {
      for (const g of this.svg.querySelectorAll('[data-node]')) {
        const id = g.dataset.node, n = this.spec.nodes[id], s = state[id] || {}, { w, h } = this.place(id), size = this.tall ? 12.5 : 14.5;
        g.setAttribute('class', `node ${n.kind || ''} ${s.tone || ''} ${lit.includes(id) ? 'on' : ''} ${n.about ? '' : 'fixed'}`);
        if (n.kind === 'cells') { g.innerHTML = cells(n.name, { ...n.start, ...s }.cells, w, h); continue; }
        if (n.draw) { g.innerHTML = n.draw({ ...n.start, ...s }, this.tall); continue; }
        const nw = s.note ? s.note.length * 6.5 + 18 : 0, shift = s.note ? Math.max(nw / 2 + 4 - this.place(id).x, Math.min(0, this.W - 4 - nw / 2 - this.place(id).x)) : 0;
        g.innerHTML = outline(n.kind, w, h) + badge(n.kind, -w / 2 + 2, -h / 2 + 2) + `<text y="${n.kind === 'store' || n.kind === 'cache' ? 8 : 5}" font-size="${size}">${esc(n.name)}</text>` +
          (s.note ? `<g class="note" transform="translate(${shift > 0 ? shift : Math.min(0, shift)} ${h / 2 + 8})"><rect x="${-nw / 2}" y="-10" width="${nw}" height="20" rx="10"/><text y="4" font-size="12">${esc(s.note)}</text></g>` : '');
      }
    }
    light(pairs) {
      this.svg.querySelectorAll('.edge').forEach((el, n) => {
        const e = this.spec.edges[n], on = pairs.some(([a, b]) => (e.a === a && e.b === b) || (e.a === b && e.b === a));
        el.classList.toggle('on', on);
        if (e.quiet || (this.tall && e.quietTall)) el.setAttribute('visibility', on ? 'visible' : 'hidden');
      });
    }

    moves(step) { return step.moves || (step.path ? [step] : []); }
    // Show the end of the current step with nothing moving
    settle() {
      const m = this.moves(this.steps[this.i]);
      this.layer.innerHTML = '';
      this.paint(this.after(this.i), m.map(x => x.path[x.path.length - 1]));
      this.light(m.flatMap(x => x.path.slice(1).map((b, k) => [x.path[k], b])));
    }

    go(i) {
      const mine = ++this.token, step = this.steps[i], moves = this.moves(step);
      clearTimeout(this.timer);
      this.i = i;
      [...this.list.querySelectorAll('button')].forEach((b, n) => { n === i ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'); });
      const still = calm.matches || !moves.length || this.away;
      const longest = Math.max(1, ...moves.map(m => m.path.length - 1)), time = (longest * 950 + 250) / this.speed;
      const read = (1500 + step.say.length * 48 + (i === this.steps.length - 1 ? 1200 : 0)) / this.speed;
      this.bar.style.setProperty('--t', `${(still ? 0 : time) + read}ms`);
      [...this.bar.children].forEach((b, n) => { b.className = ''; if (n === i) void b.offsetWidth; b.className = n < i ? 'done' : n === i ? 'now' : ''; });
      const end = () => {
        this.settle();
        if (!this.playing || this.away) return;
        this.timer = setTimeout(() => { if (mine === this.token) this.turn(1); }, read);
      };
      if (still) return end();

      this.layer.innerHTML = '';
      const runs = moves.map(m => {
        const legs = m.path.slice(1).map((b, k) => {
          const a = m.path[k], e = this.wire(a, b), back = e && e.a === b;
          const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
          p.setAttribute('d', back ? this.route(b, a, e) : this.route(a, b, e));
          return { p, back, len: p.getTotalLength() };
        });
        const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'), w = m.label ? m.label.length * 7.4 + 22 : 0;
        g.setAttribute('class', `move ${m.tone || ''}`);
        g.setAttribute('transform', 'translate(-200 -200)');
        g.innerHTML = `<circle r="14" opacity=".25"/><circle r="7.5"/>` + (w ? `<g><rect x="${-w / 2}" y="-12" width="${w}" height="24" rx="12"/><text y="4.6" font-size="13">${esc(m.label)}</text></g>` : '');
        this.layer.append(g);
        return { m, legs, g, w };
      });
      const before = this.after(i - 1);
      this.paint(before);
      const t0 = performance.now();
      let shown = -1;
      const frame = now => {
        if (mine !== this.token) return;
        const t = Math.max(0, Math.min(1, (now - t0) / time)); // the first frame can start before t0
        const leg0 = Math.min(longest - 1, Math.floor(t * longest));
        if (leg0 !== shown) {
          shown = leg0;
          const here = runs.map(r => { const k = Math.min(r.legs.length - 1, leg0); return [r.m.path[k], r.m.path[k + 1]]; });
          this.paint(before, here.map(x => x[0]));
          this.light(here);
        }
        for (const { legs, g, w } of runs) {
          const at = t * legs.length, k = Math.min(legs.length - 1, Math.floor(at)), u = at - k, ease = u < .5 ? 2 * u * u : 1 - 2 * (1 - u) ** 2;
          const { p, back, len } = legs[k], q = p.getPointAtLength(len * (back ? 1 - ease : ease));
          g.setAttribute('transform', `translate(${q.x} ${q.y})`);
          if (w) g.lastChild.setAttribute('transform', `translate(${Math.max(w / 2 + 4 - q.x, Math.min(0, this.W - w / 2 - 4 - q.x))} ${q.y < 44 ? 27 : -27})`);
        }
        t < 1 ? requestAnimationFrame(frame) : end();
      };
      requestAnimationFrame(frame);
    }

    // Show the steps and the code of one flow
    fill(n) {
      this.flow = n;
      this.host.querySelectorAll('[data-flow]').forEach((b, k) => b.setAttribute('aria-pressed', k === n));
      this.list.innerHTML = this.steps.map((s, k) => `<li><button type="button" data-step="${k}" class="${s.tone === 'bad' ? 'bad' : ''}"><strong>${esc(s.title)}</strong><span>${esc(s.say)}</span></button></li>`).join('');
      this.bar.innerHTML = this.steps.map(() => '<b></b>').join('');
      const { code } = this.spec.flows[n], box = this.host.querySelector('.stage > .code, .code');
      box.hidden = !code;
      if (code) box.innerHTML = `<div><h3>${esc(code.title)}</h3><button type="button" class="copy">Copy</button></div><pre>${paint(code.text)}</pre>`;
    }
    // Keep room for the tallest step, so the text below never jumps while it plays
    hold() {
      const { flow, i, host } = this;
      this.width = host.clientWidth;
      host.style.minHeight = '';
      let most = 0;
      this.spec.flows.forEach((f, n) => {
        this.fill(n);
        for (const b of this.list.querySelectorAll('button')) { b.setAttribute('aria-current', 'step'); most = Math.max(most, host.offsetHeight); b.removeAttribute('aria-current'); }
      });
      host.style.minHeight = most + 'px';
      this.fill(flow);
      this.list.querySelectorAll('button')[i]?.setAttribute('aria-current', 'step');
    }
    pick(n, i = 0) {
      this.info.hidden = true;
      this.fill(n);
      this.go(i);
    }
    // One step on or back. After the last step comes the next flow, and after the last flow the first one again
    turn(by) {
      const to = this.i + by, { flows } = this.spec;
      if (this.steps[to]) return this.go(to);
      const n = (this.flow + by + flows.length) % flows.length;
      this.pick(n, by > 0 ? 0 : flows[n].steps.length - 1);
    }
    start() { this.playing = true; this.button(); this.info.hidden = true; this.go(this.i); }
    stop() { this.playing = false; clearTimeout(this.timer); this.button(); }
    button() { this.host.querySelector('.go').textContent = this.playing ? 'Pause' : 'Play'; this.host.classList.toggle('playing', this.playing); }
    explain(id) {
      const n = this.spec.nodes[id];
      if (!n.about) return;
      this.resume = this.playing || (!this.info.hidden && this.resume);
      this.stop();
      this.info.hidden = false;
      this.info.innerHTML = `<h3>${esc(n.name)}</h3><p>${esc(n.about)}</p><button type="button" data-do="close">Back to the steps</button>`;
    }
    click(e) {
      const t = e.target.closest('[data-flow],[data-step],[data-do],[data-node]');
      if (!t) return;
      const d = t.dataset;
      if (d.node) return this.explain(d.node);
      if (d.flow) this.pick(+d.flow);
      if (d.step) this.go(+d.step);
      if (d.do === 'play') this.playing ? this.stop() : this.start();
      if (d.do === 'back') this.turn(-1);
      if (d.do === 'next') this.turn(1);
      if (d.do === 'speed') { this.speed = { 1: 1.5, 1.5: 2, 2: 0.5, 0.5: 1 }[this.speed]; t.textContent = this.speed + 'x'; }
      if (d.do === 'close') { this.info.hidden = true; if (this.resume) this.start(); }
    }
  }
  window.Stage = Stage;
  window.esc = esc;
  window.paint = paint;
  window.badge = badge;
}
