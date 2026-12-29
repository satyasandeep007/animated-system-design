// Code samples that look like an editor, and live coding: the solution written step by step, with the thinking beside it.
{
  const set = s => new Set(s.split(' '));
  const CONTROL = set('return if else for while do of in throw try catch finally await yield break continue as switch case import export');
  const WORD = set('class interface enum type const let var new function implements extends static private protected public readonly async abstract this super null true false undefined typeof keyof instanceof void constructor');
  const TYPE = set('string number boolean object unknown any never');
  const SQL = set('SELECT FROM WHERE INSERT INTO VALUES UPDATE SET DELETE BEGIN COMMIT ROLLBACK CREATE TABLE INDEX PRIMARY KEY ON AND OR NOT NULL ORDER BY LIMIT JOIN UNIQUE CONFLICT DO NOTHING RETURNING FOR SKIP LOCKED EXPLAIN ANALYZE DESC ASC IN IS NX PX GET POST PUT PATCH WS');
  const PART = /\/\/[^\n]*|--(?= )[^\n]*|\/\*[\s\S]*?\*\/|'[^'\n]*'|"[^"\n]*"|`[^`]*`|\b\d[\d_.]*\b|[A-Za-z_$][\w$]*|[()[\]{}]|=>|\s+|[^\s]/g;
  const ARROW = /^\s*(:[^=]+)?=\s*(async\s*)?(\([^=]*?\)|\w+)\s*(:[^=]+)?=>/;

  // One colour name for each piece, like the Dark+ theme of VS Code. Returns a list of lines
  const paintLines = text => {
    const lines = ['']; let depth = 0, before = '', word = '';
    const put = (s, c) => s.split('\n').forEach((x, i) => { if (i) lines.push(''); if (x) lines[lines.length - 1] += c ? `<span class="${c}">${esc(x)}</span>` : esc(x); });
    for (const m of text.matchAll(PART)) {
      const s = m[0], rest = text.slice(m.index + s.length, m.index + s.length + 160), next = rest.trimStart()[0];
      let c = '';
      if (/^\s/.test(s)) { put(s); continue; }
      if (/^(\/\/|\/\*|--)/.test(s) && s.length > 2) c = 'cm';
      else if (/^['"`]./.test(s)) c = s[0] === '"' && next === ':' ? 'va' : 'st';
      else if (/^\d/.test(s)) c = 'nu';
      else if (s === '=>') c = 'kw';
      else if ('([{'.includes(s)) c = 'b' + depth++ % 3;
      else if (')]}'.includes(s)) c = 'b' + (depth = Math.max(0, depth - 1)) % 3;
      else if (/^[A-Za-z_$]/.test(s)) {
        const name = before === '.' || next === ':' && !/^(this|null|true|false|undefined)$/.test(s);
        c = SQL.has(s) ? 'kw' : !name && CONTROL.has(s) ? 'ct' : !name && WORD.has(s) ? 'kw' : TYPE.has(s) && !name ? 'ty'
          : /^(\(|<[^()=;]*>\()/.test(rest) && !/^[A-Z]/.test(s) || word === 'const' && ARROW.test(rest) ? 'fn'
            : /^[A-Z][A-Z_]+$/.test(s) || word === 'const' ? 'cn' : /^[A-Z]/.test(s) ? 'ty' : 'va';
        word = s;
      }
      if (!/^\w/.test(s)) word = '';
      before = s;
      put(s, c);
    }
    return lines;
  };
  // Thin lines that show how deep the code is
  const guide = html => html.replace(/^( {2})+/, s => '<i>  </i>'.repeat(s.length / 2));
  const paint = text => paintLines(text).map(l => `<span class="ln">${guide(l)}\n</span>`).join('');

  const kindOf = text => /^\s*(--|SELECT|INSERT|BEGIN|CREATE|UPDATE|EXPLAIN|SET )/m.test(text) ? 'SQL' : /^(GET|POST|PUT|PATCH|DELETE|WS|HTTP|\d{3}) ?/.test(text) ? '{ }' : /^\s*[{[]/.test(text) ? '{ }' : 'TS';
  const top = (name, kind, end = '') => `<div class="ide-top"><span class="lights" aria-hidden="true"><i></i><i></i><i></i></span><h3><b aria-hidden="true">${kind}</b>${esc(name)}</h3>${end}</div>`;
  const terminal = (out, run = '') => `<div class="term"><h4>Terminal</h4><pre class="out">${run ? `<span class="cmd">$ ${esc(run)}</span>\n` : ''}${esc(out)}</pre></div>`;
  // The inside of a code box: the tab with its name, the code, and what it prints
  const sample = (name, text, out) => `${top(name, kindOf(text), '<button type="button" class="copy">Copy</button>')}<pre tabindex="0">${paint(text)}</pre>${out ? terminal(out) : ''}`;

  class LiveCode {
    constructor(host, { file, steps, lines, out }) {
      Object.assign(this, { host, steps, lines, out, file, i: 0, playing: false, speed: 1 });
      host.className = 'live';
      host.innerHTML = `<div class="think"><div class="mind">${buddy()}<div class="says" aria-live="polite">${steps.map(([t, x], n) => `<div data-say="${n}"><b>${esc(t)}</b><p>${esc(x)}</p></div>`).join('')}</div></div>
          <ol class="steps">${steps.map(([t], n) => `<li><button type="button" data-step="${n}"><strong>${esc(t)}</strong></button></li>`).join('')}</ol></div>
        <div class="desk"><div class="bar"><button type="button" data-do="back">Back</button><button type="button" class="go" data-do="play">Play</button><button type="button" data-do="next">Next</button><i>${steps.map(() => '<b></b>').join('')}</i><button type="button" data-do="speed" aria-label="Typing speed">1x</button></div>
          <div class="code">${top(file, 'TS')}<pre class="typing" tabindex="0"></pre><div class="foot"></div><div class="ide-foot"><span class="where"></span><span>TypeScript</span></div></div></div>`;
      this.pre = host.querySelector('.typing');
      host.addEventListener('click', e => {
        const b = e.target.closest('[data-do], [data-step]');
        if (!b) return;
        if (b.dataset.step) return this.go(+b.dataset.step);
        b.dataset.do === 'speed' ? (this.speed = this.speed === 1 ? 2 : 1, b.textContent = this.speed + 'x') : this[b.dataset.do]();
      });
      this.playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.go(0);
    }
    play() {
      this.playing = !this.playing;
      if (this.playing && this.done && this.i === this.steps.length - 1) return this.go(0);
      this.buttons();
      this.playing && this.done ? this.later(600) : clearTimeout(this.wait);
    }
    // Next finishes the typing first, like skipping an animation
    next() { this.playing = false; this.done ? this.go(this.i + 1) : this.finish(); }
    back() { this.playing = false; this.go(this.i - 1); }
    buttons() {
      const { host, i, steps } = this, last = i === steps.length - 1, b = k => host.querySelector(`[data-do="${k}"]`);
      b('play').textContent = this.playing && !(last && this.done) ? 'Pause' : last && this.done ? 'Again' : 'Play';
      b('back').disabled = !i; b('next').disabled = last && this.done;
      host.classList.toggle('busy', !this.done);
      host.querySelectorAll('[data-say]').forEach((x, n) => x.classList.toggle('on', n === i));
      host.querySelectorAll('[data-step]').forEach((x, n) => { x.toggleAttribute('aria-current', n === i); x.classList.toggle('past', n < i); });
      host.querySelectorAll('.bar i b').forEach((x, n) => { x.className = n < i ? 'done' : n === i ? 'now' : ''; });
    }
    at(n) { return this.lines.filter(l => l.from <= n + 1 && (!l.to || l.to > n)); }
    go(n) {
      if (n < 0 || n >= this.steps.length) return;
      clearTimeout(this.wait); clearTimeout(this.key);
      const now = this.at(n), was = new Set(n ? this.at(n - 1) : []), html = paintLines(now.map(l => l.text).join('\n'));
      Object.assign(this, { i: n, done: false, started: Date.now() });
      this.pre.innerHTML = now.map((l, k) => `<span class="ln${was.has(l) ? '' : ' new soon'}"><span class="tx">${guide(html[k])}\n</span></span>`).join('');
      this.host.querySelector('.foot').innerHTML = '';
      this.fresh = [...this.pre.querySelectorAll('.soon')];
      this.letters = this.fresh.reduce((s, x) => s + x.textContent.trim().length, 0) || 1;
      this.count();
      this.buttons();
      this.playing ? this.type(0) : this.finish(true);
    }
    count() { this.host.querySelector('.where').textContent = `Step ${this.i + 1} of ${this.steps.length}, ${this.pre.querySelectorAll('.ln:not(.soon)').length} lines`; }
    type(k) {
      const line = this.fresh[k];
      if (!this.host.offsetParent) { this.key = setTimeout(() => this.type(k), 500); return; }   // the tab is hidden: wait
      if (!line) return this.finish();
      const n = line.textContent.trimEnd().length, ms = Math.max(40, n * Math.min(22, 7000 / this.letters)) / this.speed;
      line.classList.remove('soon'); line.classList.add('now');
      line.style.setProperty('--t', ms + 'ms');
      line.firstChild.style.animationTimingFunction = `steps(${Math.max(1, n)})`;
      this.follow(line); this.count();
      this.key = setTimeout(() => { line.classList.remove('now'); this.type(k + 1); }, ms);
    }
    // Keep the line that is being written in sight, without moving the page
    follow(line) { const p = this.pre, y = line.offsetTop - p.offsetTop; if (y + 70 > p.scrollTop + p.clientHeight || y < p.scrollTop) p.scrollTop = Math.max(0, y - p.clientHeight * .55); }
    // jumped: nobody watched the typing, so show where the new part begins
    finish(jumped) {
      clearTimeout(this.key);
      this.fresh.forEach(x => x.classList.remove('soon', 'now'));
      this.done = true;
      const last = this.i === this.steps.length - 1;
      if (last) this.host.querySelector('.foot').innerHTML = terminal(this.out, 'npx tsx ' + this.file);
      const p = this.pre, first = this.fresh.find(x => x.textContent.trim());
      if (last) p.scrollTop = p.scrollHeight;
      else if (jumped && first) p.scrollTop = Math.max(0, first.offsetTop - p.offsetTop - 50);
      else if (this.fresh[0]) this.follow(this.fresh.at(-1));
      this.count();
      if (last) this.playing = false;
      this.buttons();
      if (this.playing) this.later(Math.max(1600, this.steps[this.i][1].length * 55 - (Date.now() - this.started)));
    }
    later(ms) { clearTimeout(this.wait); this.wait = setTimeout(() => this.host.offsetParent ? this.go(this.i + 1) : this.later(500), ms / this.speed); }
  }
  Object.assign(window, { paint, sample, LiveCode });
}
