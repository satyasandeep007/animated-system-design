// Live traffic: many requests run through the diagram at the same time and never stop.
// It reads the same flows as the step by step player. Each flow is one kind of request, and its steps are the way it takes.
// One request at a time carries its labels, so you can follow it through the crowd.
{
  const COLOURS = ['blue', 'wait', 'violet', 'green', 'rose'];
  const LEVELS = [['Calm', .45], ['Normal', 1], ['Rush', 3]];
  const GAP = 3; // distance between two points of a sampled line

  class Traffic extends Stage {
    build() {
      const { host, spec } = this, many = spec.flows.length > 1;
      Object.assign(this, { flow: many ? -1 : 0, level: 1, crowd: [], pulses: {}, count: 0, last: 0 });
      this.colour = spec.flows.map((f, n) => f.colour || COLOURS[n % COLOURS.length]);
      host.classList.add('stage', 'traffic');
      host.innerHTML = `
        <div class="picks" role="group" aria-label="Choose which requests to watch"${many ? '' : ' hidden'}>${many ? '<button type="button" data-flow="-1">Everything</button>' : ''}${spec.flows.map((f, n) => `<button type="button" data-flow="${n}"><i style="--c: var(--${this.colour[n]})"></i>${esc(f.name || 'Requests')}</button>`).join('')}</div>
        <div class="board"><div class="screen"><svg role="group" aria-label="${esc(spec.label)}"></svg><canvas aria-hidden="true"></canvas></div>
          <div class="bar"><button type="button" class="go" data-do="play">Play</button><span class="levels" role="group" aria-label="How much traffic">${LEVELS.map(([name], n) => `<button type="button" data-level="${n}">${name}</button>`).join('')}</span><p class="count"><b>0</b> requests done</p></div>
        </div>
        <div class="strip"></div>
        ${this.legend()}
        <details class="way-text"${this.playing ? '' : ' open'}><summary>Read what happens on the way</summary><div></div></details>`;
      this.svg = host.querySelector('svg');
      this.canvas = host.querySelector('canvas');
      this.pen = this.canvas.getContext('2d');
      this.strip = host.querySelector('.strip');
      this.listen();
      this.draw();
      this.pick(this.flow);
      this.button();
      this.watch = new ResizeObserver(() => {
        if (!host.clientWidth || host.clientWidth === this.width) return;
        if (this.tall !== this.isTall()) { this.draw(); this.pick(this.flow); }
        this.fit();
      });
      this.watch.observe(host);
      // Rest while the picture is out of sight or its tab is closed
      this.sight = new IntersectionObserver(([e]) => { this.away = !e.isIntersecting; this.run(); }, { threshold: .1 });
      this.sight.observe(host.querySelector('.board'));
    }

    // The canvas lies exactly on top of the drawing and uses the same units
    fit() {
      this.width = this.host.clientWidth;
      const box = this.svg.getBoundingClientRect(), sharp = Math.min(2, devicePixelRatio || 1);
      this.canvas.width = Math.round(box.width * sharp);
      this.canvas.height = Math.round(box.height * sharp);
      this.scale = this.canvas.width / this.W;
      this.show();
    }

    // Show one kind of request, or all of them with -1
    pick(n) {
      const { spec } = this, shown = spec.flows.map((f, k) => k).filter(k => n < 0 || k === n);
      Object.assign(this, { flow: n, crowd: [], pulses: {}, star: null, rest: 0, count: 0 });
      this.lines = {};
      this.next = Object.fromEntries(shown.map((k, i) => [k, .2 + i * .5]));
      // Which boxes and wires these requests use, and which wires carry dots both ways
      const boxes = new Set(), ways = this.ways = new Set();
      for (const k of shown) for (const legs of this.trips(k)) legs.forEach(([a, b]) => { boxes.add(a).add(b); ways.add(`${a}>${b}`); });
      this.host.querySelectorAll('[data-flow]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.flow === n));
      this.idle = n < 0 ? [] : Object.keys(spec.nodes).filter(id => !boxes.has(id));
      this.svg.querySelectorAll('.edge').forEach((el, i) => {
        const e = spec.edges[i], used = ways.has(`${e.a}>${e.b}`) || ways.has(`${e.b}>${e.a}`), quiet = !!(e.quiet || (this.tall && e.quietTall));
        el.setAttribute('visibility', quiet && !used ? 'hidden' : 'visible');
        el.classList.toggle('faint', n < 0 ? quiet : !used);
        el.style.stroke = n >= 0 && used ? `color-mix(in srgb, var(--${this.colour[n]}) 45%, var(--raised))` : '';
      });
      this.host.querySelector('.way-text div').innerHTML = shown.map(k => `<section><h3>${esc(spec.flows[k].name || 'The way')}</h3><ol>${spec.flows[k].steps.map(s => `<li><strong>${esc(s.title)}.</strong> ${esc(s.say)}</li>`).join('')}</ol></section>`).join('');
      this.about = false;
      // Start in the middle of a busy day, not with an empty picture. The labelled request comes a moment later
      this.rest = 1e9;
      for (let t = 0; t < 12; t += .05) this.tick(.05);
      this.rest = .3; this.count = 0;
      this.say();
      this.state({});
      this.counter();
      this.fit();
      this.run();
    }

    // Boxes that no shown request uses step back
    state(set) {
      this.paint(set);
      this.svg.querySelectorAll('[data-node]').forEach(g => g.classList.toggle('faint', this.idle.includes(g.dataset.node)));
    }

    // Every pair of boxes that the requests of one flow pass, with the replies between two steps
    trips(k) {
      const steps = this.spec.flows[k].steps, pairs = path => path.slice(1).map((b, i) => [path[i], b]);
      const out = steps.flatMap((s, i) => [...this.moves(s).map(m => pairs(m.path)), pairs(this.reply(s, steps[i + 1]))]);
      for (const [from, to] of this.spec.flows[k].skip || []) out.push(pairs(this.reply(steps[from - 1], steps[to - 1])));
      return out;
    }
    // A step often ends in a database and the next one starts at the service that asked. Then the answer travels back first.
    // People and queues do not answer: the sender just carries on
    reply(step, next) {
      const path = this.moves(step)[0]?.path || [], start = next && this.moves(next)[0]?.path[0], at = path.lastIndexOf(start);
      return ['client', 'queue'].includes(this.spec.nodes[path[path.length - 1]]?.kind) || at < 0 || at === path.length - 1 ? [] : path.slice(at).reverse();
    }

    // Points on the wire from a to b. When dots go both ways, each direction keeps to its own side
    points(a, b) {
      const key = `${a}>${b}`;
      if (this.lines[key]) return this.lines[key];
      const e = this.wire(a, b), back = e.a === b, p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      p.setAttribute('d', back ? this.route(b, a, e) : this.route(a, b, e));
      const len = p.getTotalLength(), n = Math.max(2, Math.ceil(len / GAP)), side = this.ways.has(`${b}>${a}`) ? 4 : 0;
      const raw = Array.from({ length: n + 1 }, (_, i) => { const q = p.getPointAtLength(len * (back ? n - i : i) / n); return [q.x, q.y]; });
      const list = raw.map(([x, y], i) => { const [x1, y1] = raw[Math.max(0, i - 1)], [x2, y2] = raw[Math.min(n, i + 1)], d = Math.hypot(x2 - x1, y2 - y1) || 1; return [Math.max(6, Math.min(this.W - 6, x - (y2 - y1) / d * side)), y + (x2 - x1) / d * side]; });
      return this.lines[key] = { list, len };
    }

    // ---------- The requests ----------
    launch(k) {
      const r = { k, i: -1, seen: [], movers: [], wait: 0, steps: this.spec.flows[k].steps };
      if (!this.star && this.rest <= 0) this.star = r;
      this.crowd.push(r);
      this.begin(r, 0);
    }
    mover(path, m = {}, answer) { return { path, k: 0, s: 0, wait: 0, label: m.label, bad: m.tone === 'bad', answer }; }
    begin(r, i) {
      r.i = i; r.answering = false;
      const step = r.steps[i];
      r.movers = this.moves(step).map(m => this.mover(m.path, m));
      if (!r.movers.length) r.wait = r === this.star ? 1.2 : .3;
      if (r === this.star) this.say();
    }
    // All dots of a step have arrived: send the answer back, then start the next step
    arrive(r) {
      const step = r.steps[r.i];
      if (!r.answering) {
        const skip = (this.spec.flows[r.k].skip || []).find(([from, , share]) => from === r.i + 1 && Math.random() < share);
        r.to = skip ? skip[1] - 1 : r.i + 1;
        r.seen.push(skip ? Object.fromEntries(this.moves(step).map(m => [m.path[m.path.length - 1], { tone: 'ok', note: skip[3] }])) : step.set || {});
        if (r === this.star) this.state(this.sum(r));
        const path = this.reply(step, r.steps[r.to]);
        if (path.length) { r.answering = true; r.movers = [this.mover(path, {}, true)]; return; }
      }
      if (r.steps[r.to]) return this.begin(r, r.to);
      r.done = true; this.count++; this.counter();
      if (r === this.star) { this.star = null; this.rest = 1.3; }
    }
    sum(r) { const all = {}; for (const set of r.seen) for (const [id, v] of Object.entries(set)) all[id] = { ...all[id], ...v }; return all; }

    // Move everything by a moment
    tick(dt) {
      const level = LEVELS[this.level][1], many = this.flow < 0, speed = this.tall ? 125 : 185;
      if (!this.star && this.rest > 0 && (this.rest -= dt) <= 0) { this.state({}); this.say(); }
      for (const k in this.next) {
        if ((this.next[k] -= dt) > 0) continue;
        this.next[k] = (many ? 1.5 : .8) / (many ? this.spec.flows[k].often || 1 : 1) / level * (.6 + Math.random() * .8);
        if (this.crowd.length < 220) this.launch(+k);
      }
      for (const r of this.crowd) {
        if (r.wait > 0) { r.wait -= dt; if (r.wait > 0) continue; }
        for (const m of r.movers) {
          if (m.end) continue;
          if (m.wait > 0) { m.wait -= dt; continue; }
          const { len } = this.points(m.path[m.k], m.path[m.k + 1]);
          m.s += speed * dt;
          if (m.s < len) continue;
          this.pulses[m.path[m.k + 1]] = { t: 1, c: m.bad ? 'bad' : this.colour[r.k] };
          if (m.k + 2 < m.path.length) { m.k++; m.s = 0; m.wait = .1; } else m.end = true;
        }
        if (r.movers.every(m => m.end)) this.arrive(r);
      }
      this.crowd = this.crowd.filter(r => !r.done);
      for (const id in this.pulses) if ((this.pulses[id].t -= dt * 2.2) <= 0) delete this.pulses[id];
    }

    // ---------- The picture ----------
    // Canvas needs real colours, so read them again when the theme changes
    paints() {
      const theme = document.documentElement.dataset.theme;
      if (this.theme !== theme) {
        this.theme = theme;
        const css = getComputedStyle(this.host);
        this.tint = Object.fromEntries([...new Set([...this.colour, 'bad', 'ink', 'bg', 'raised'])].map(c => [c, this.solid(css.getPropertyValue('--' + c).trim())]));
      }
      return this.tint;
    }
    solid(c) { this.pen.fillStyle = '#000'; this.pen.fillStyle = c; return this.pen.fillStyle; }
    show() {
      const { pen, scale } = this, tint = this.paints(), small = this.tall ? .85 : 1;
      pen.setTransform(1, 0, 0, 1, 0, 0);
      pen.clearRect(0, 0, this.canvas.width, this.canvas.height);
      pen.setTransform(scale, 0, 0, scale, 0, 0);
      for (const [id, { t, c }] of Object.entries(this.pulses)) {
        const p = this.place(id), g = 3 + (1 - t) * 7;
        pen.globalAlpha = t * .55; pen.strokeStyle = tint[c]; pen.lineWidth = 3;
        pen.beginPath(); pen.roundRect(p.x - p.w / 2 - g, p.y - p.h / 2 - g, p.w + g * 2, p.h + g * 2, 12 + g); pen.stroke();
      }
      const signs = [];
      for (const r of this.crowd) for (const m of r.movers) {
        if (m.end || r.wait > 0) continue;
        const { list, len } = this.points(m.path[m.k], m.path[m.k + 1]), star = r === this.star;
        const at = Math.min(list.length - 1, m.s / len * (list.length - 1)), i = Math.floor(at), [x, y] = list[i], size = (star ? 7 : m.answer ? 3.6 : 4.8) * small;
        pen.fillStyle = pen.strokeStyle = tint[m.bad ? 'bad' : this.colour[r.k]];
        pen.lineCap = 'round';
        // The tail gets thinner and lighter
        for (let k = Math.min(i, star ? 16 : 11), n = k; k > 0; k--) {
          const f = 1 - k / (n + 1);
          pen.globalAlpha = f * .5; pen.lineWidth = size * 2 * f;
          pen.beginPath(); pen.moveTo(...list[i - k]); pen.lineTo(...list[i - k + 1]); pen.stroke();
        }
        if (star) { pen.globalAlpha = .22; pen.beginPath(); pen.arc(x, y, 14 * small, 0, 7); pen.fill(); }
        pen.globalAlpha = 1;
        pen.beginPath(); pen.arc(x, y, size, 0, 7); pen.fill();
        if (star) { pen.fillStyle = tint.raised; pen.beginPath(); pen.arc(x, y, size * .42, 0, 7); pen.fill(); }
        if (star && m.label) signs.push([x, y, m]);
      }
      pen.globalAlpha = 1; pen.textAlign = 'center'; pen.textBaseline = 'middle'; pen.font = '800 13px Nunito, system-ui, sans-serif';
      const placed = [];
      for (const [x, y, m] of signs) {
        const w = pen.measureText(m.label).width + 20, cx = Math.max(w / 2 + 4, Math.min(this.W - w / 2 - 4, x)), low = y < 44;
        let cy = low ? y + 27 : y - 27;
        // Two labels on the same wire stand on top of each other
        while (placed.some(p => Math.abs(p[0] - cx) < (p[2] + w) / 2 && Math.abs(p[1] - cy) < 25)) cy += low ? 26 : -26;
        placed.push([cx, cy, w]);
        pen.fillStyle = tint[m.bad ? 'bad' : 'ink'];
        pen.beginPath(); pen.roundRect(cx - w / 2, cy - 12, w, 24, 12); pen.fill();
        pen.fillStyle = tint.bg; pen.fillText(m.label, cx, cy + 1);
      }
    }
    run() {
      cancelAnimationFrame(this.frame);
      if (!this.playing || this.away) return;
      this.last = performance.now();
      const loop = now => {
        this.tick(Math.min(.05, Math.max(0, (now - this.last) / 1000)));
        this.last = now;
        this.show();
        this.frame = requestAnimationFrame(loop);
      };
      this.frame = requestAnimationFrame(loop);
    }

    // ---------- Words and buttons ----------
    counter() { this.host.querySelector('.count b').textContent = this.count.toLocaleString('en-US'); }
    // Under the picture: what the labelled request does now, or the box somebody pressed
    say() {
      if (this.about) return;
      const r = this.star, step = r?.steps[r.i];
      this.strip.innerHTML = step ? `<p><i style="--c: var(--${this.colour[r.k]})"></i><b>${esc(this.spec.flows[r.k].name || 'The request')}</b> ${esc(step.title)}</p>` : `<p>${this.playing ? 'Watch the request with a label, or press a box to read what it does.' : 'Press Play to see the requests move, or press a box to read what it does.'}</p>`;
    }
    explain(id) {
      const n = this.spec.nodes[id];
      if (!n.about) return;
      this.about = true;
      this.strip.innerHTML = `<p><b>${esc(n.name)}</b> ${esc(n.about)}</p><button type="button" data-do="close">Close</button>`;
    }
    button() {
      super.button();
      this.host.querySelectorAll('[data-level]').forEach((b, n) => b.setAttribute('aria-pressed', n === this.level));
    }
    click(e) {
      const t = e.target.closest('[data-flow],[data-level],[data-do],[data-node]');
      if (!t) return;
      const d = t.dataset;
      if (d.node) return this.explain(d.node);
      if (d.flow) this.pick(+d.flow);
      if (d.level) { this.level = +d.level; this.button(); }
      if (d.do === 'play') { this.playing = !this.playing; this.button(); this.say(); this.run(); }
      if (d.do === 'close') { this.about = false; this.say(); }
    }
  }
  window.Traffic = Traffic;
}
