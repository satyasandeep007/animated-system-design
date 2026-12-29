// Turns the short notation used in content/ into the full data the player needs.
// No browser code here: build.mjs and check.mjs load this file too.
{
  const W = globalThis.window ?? globalThis;
  const TONES = ['ok', 'wait', 'bad', 'down', 'off'];
  const KIND = { edge: 'edgebox' };

  // 'api ok saved; q = 3 2 1; db -'  ->  { api: {tone, note}, q: {cells}, db: {} }
  const changes = text => {
    const out = {};
    for (const part of (text || '').split(';').map(s => s.trim()).filter(Boolean)) {
      const [id, ...rest] = part.split(/\s+/);
      const v = out[id] ||= {};
      if (rest[0] === '=') { v.cells = rest.slice(1).join(' '); continue; }
      if (rest[0] === '-') { v.tone = ''; v.note = rest.slice(1).join(' '); continue; }
      if (TONES.includes(rest[0])) v.tone = rest.shift();
      v.note = rest.join(' ');
    }
    return out;
  };
  // 'app>api>db=save | !db>api=error'  ->  [{ path, label, tone }]
  const moves = text => (text || '').split('|').map(s => s.trim()).filter(Boolean).map(m => {
    const tone = { '!': 'bad', '~': 'wait' }[m[0]];
    const [path, label] = (tone ? m.slice(1) : m).split('=');
    return { path: path.trim().split('>').map(s => s.trim()), label: label?.trim(), tone };
  });

  const grid = rows => {
    const at = {}, cells = rows.map(r => r.trim().split(/\s+/)), cols = Math.max(...cells.map(r => r.length));
    cells.forEach((r, y) => r.forEach((id, x) => { if (id !== '.') at[id] = [x, y]; }));
    return { at, cols, rows: cells.length };
  };
  const turn = rows => { const g = rows.map(r => r.trim().split(/\s+/)), n = Math.max(...g.map(r => r.length)); return Array.from({ length: n }, (_, x) => g.map(r => r[x] || '.').join(' ')); };

  W.sketch = ({ label, map, tall, boxes, wires = '', flows, faults = [] }) => {
    const wide = grid(map), slim = grid(tall || turn(map));
    const cw = Math.max(190, 640 / wide.cols), tw = 390 / slim.cols, nodes = {};
    for (const [id, v] of Object.entries(boxes)) {
      const [spec, about] = Array.isArray(v) ? v : [v], [, kind, rest] = spec.match(/^(\w+):(.*)$/), [name, cells] = rest.split(/ =(?: |$)/);
      const [x, y] = wide.at[id] || [], [tx, ty] = slim.at[id] || [];
      nodes[id] = { name: name.trim(), kind: KIND[kind] || kind, about, at: [x * cw + cw / 2, y * 100 + 58], tall: [tx * tw + tw / 2, ty * 86 + 44] };
      if (kind === 'cells') Object.assign(nodes[id], { size: [[176, 66], [Math.min(122, tw - 6), 60]], start: { cells: cells ?? '' } });
    }
    const edges = wires.split(/\s+/).filter(Boolean).map(w => { const quiet = w[0] === '?', [a, b] = w.replace('?', '').split('-'); return { a, b, quiet }; });
    const read = f => ({ ...f, steps: f.steps.map(([title, say, path, set]) => {
      const m = moves(path);
      for (const { path: p } of m) p.slice(1).forEach((b, k) => { const a = p[k]; if (!edges.some(e => (e.a === a && e.b === b) || (e.a === b && e.b === a))) edges.push({ a, b, quiet: true }); });
      return { title, say, moves: m, set: changes(set), tone: m.some(x => x.tone === 'bad') ? 'bad' : undefined };
    }) });
    const list = flows.map(read), broken = faults.map(read);
    return { label, grid: true, nodes, edges, flows: list, faults: broken, size: [[Math.round(wide.cols * cw), wide.rows * 100 + 20], [390, slim.rows * 86 + 8]] };
  };

  // Marks in the code. "//@ 3" means "written in step 3", and "//@ 1-2" means "only there in steps 1 and 2".
  // "js" or "ts" behind it means "only in this language". What is left after the last step is the finished solution
  const written = text => {
    let from = 1, to = 0, only = '';
    return text.split('\n').flatMap(s => {
      const m = s.match(/^\s*\/\/@(?: (\d+)(?:-(\d+))?)?(?: (js|ts|all))?$/);
      if (!m) return [{ from, to, only, text: s }];
      if (m[1]) { from = +m[1]; to = +(m[2] || 0); }
      only = m[3] === 'all' ? '' : m[3] || '';
      return [];
    });
  };
  // No two empty lines in a row, and none right inside a bracket
  W.tidy = (list, text = l => l) => {
    const out = [];
    list.forEach((l, i) => {
      const before = out.length ? text(out[out.length - 1]) : '', next = list.slice(i + 1).find(x => text(x).trim());
      if (text(l).trim() || before.trim() && !/[{([]$/.test(before) && next !== undefined && !/^\s*[})\]]/.test(text(next))) out.push(l);
    });
    return out;
  };
  W.lesson = L => {
    for (const c of [L.code, L.also]) if (c?.out != null) {
      c.lines = written(c.text);
      c.text = W.tidy(c.lines.filter(l => !l.to && l.only !== 'js').map(l => l.text)).join('\n');
    }
    if (L.code?.steps) L.live = { steps: L.code.steps, lines: L.code.lines };
    W.LESSON = L;
  };
}
