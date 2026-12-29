// The big whiteboard of a design problem: everything you would draw in the interview, on one canvas.
// layBoard() works out where every box, line and label goes. It uses no browser code, so check.mjs runs it too.
{
  const W = globalThis.window ?? globalThis;
  const G = 14, COLS = 21, ROWS = 13, BW = 14, BH = 8, EDGE = 3, TOP = 4; // in grid steps: one cell of the map, one box, the border
  const ASYNC = { '~': 'read', '.': 'later' };
  const wrap = (text, most) => { const out = ['']; for (const w of text.split(' ')) { const s = out[out.length - 1]; if (s && s.length + w.length + 1 > most) out.push(w); else out[out.length - 1] = s ? s + ' ' + w : w; } return out; };

  W.layBoard = b => {
    const bad = [], cells = b.map.map(r => r.trim().split(/\s+/)), cols = Math.max(...cells.map(r => r.length)), boxes = {};
    cells.forEach((r, y) => r.forEach((id, x) => { if (id === '.') return; const o = boxes[id] ||= { x0: x, y0: y, x1: x, y1: y, n: 0 }; o.x0 = Math.min(o.x0, x); o.x1 = Math.max(o.x1, x); o.y1 = Math.max(o.y1, y); o.n++; }));
    for (const [id, o] of Object.entries(boxes)) {
      const v = b.boxes[id] || b.notes?.[id];
      if (!v) { bad.push(`the map uses the unknown box "${id}"`); continue; }
      if (o.n !== (o.x1 - o.x0 + 1) * (o.y1 - o.y0 + 1)) bad.push(`"${id}" does not fill a rectangle in the map`);
      Object.assign(o, { x: EDGE + o.x0 * COLS + 3, y: TOP + o.y0 * ROWS, w: (o.x1 - o.x0) * COLS + BW, h: (o.y1 - o.y0) * ROWS + BH });
      if (b.boxes[id]) { const [, kind, name] = v[0].match(/^(\w+):(.*)$/); Object.assign(o, { kind, name, tech: v[1] || '', about: v[2] || '' }); } else Object.assign(o, { kind: 'note', name: v[0], tech: '', about: v[1] });
      const letters = Math.floor(o.w * G / 7.4), lines = o.kind === 'note' ? 5 + (o.y1 - o.y0) * 9 : 2 + (o.y1 - o.y0) * 8;
      o.lines = wrap(o.about, letters);
      if (o.name.length > o.w * G / 9.3) bad.push(`the name "${o.name}" is too long for its box`);
      if (o.tech.length > letters) bad.push(`"${o.tech}" is too long for its box`);
      if (o.lines.length > lines) bad.push(`the text of "${id}" has ${o.lines.length} lines, ${lines} fit`);
    }
    for (const id of [...Object.keys(b.boxes), ...Object.keys(b.notes || {})]) if (!boxes[id]) bad.push(`"${id}" is not in the map`);
    const nx = EDGE * 2 + cols * COLS - 1, ny = TOP + cells.length * ROWS - 2, list = Object.entries(boxes);

    const zones = Object.entries(b.zones || {}).map(([name, [colour, ids]]) => {
      const m = ids.split(' ').map(id => boxes[id]).filter(Boolean);
      if (m.length !== ids.split(' ').length) bad.push(`the zone "${name}" uses an unknown box`);
      const x = Math.min(...m.map(o => o.x)) * G - 21, y = Math.min(...m.map(o => o.y)) * G - 24, r = Math.max(...m.map(o => o.x + o.w)) * G + 21, d = Math.max(...m.map(o => o.y + o.h)) * G + 17;
      for (const [id, o] of list) if (!ids.split(' ').includes(id) && o.x * G < r && (o.x + o.w) * G > x && o.y * G < d && (o.y + o.h) * G > y) bad.push(`"${id}" stands inside the zone "${name}"`);
      return { name, colour, ids: ids.split(' '), x, y, w: r - x, h: d - y, tag: { x: x + 12, y: y - 13, w: name.length * 8.4 + 24, h: 26 } };
    });

    // Lines run on the grid, around the boxes, with as few turns, crossings and shared stretches as possible
    const at = (x, y) => y * nx + x, wall = new Uint8Array(nx * ny), slow = new Float32Array(nx * ny);
    for (const [, o] of list) for (let y = o.y - 1; y <= o.y + o.h + 1; y++) for (let x = o.x - 1; x <= o.x + o.w + 1; x++) { if (x < 0 || y < 0 || x >= nx || y >= ny) continue; if (x >= o.x && x <= o.x + o.w && y >= o.y && y <= o.y + o.h) wall[at(x, y)] = 1; else slow[at(x, y)] += 1.5; }
    for (const { tag: t } of zones) for (let y = Math.ceil(t.y / G); y * G <= t.y + t.h; y++) for (let x = Math.ceil(t.x / G); x * G <= t.x + t.w; x++) if (x >= 0 && y >= 0) slow[at(x, y)] += 14;
    const lines = b.lines.map(s => { const m = s.match(/^([~.]?)(\w+)>(\w+)(?:=(.*))?$/); if (!m || !boxes[m[2]] || !boxes[m[3]]) { bad.push(`the line "${s}" uses an unknown box`); return null; } return { kind: ASYNC[m[1]] || 'write', a: m[2], b: m[3], label: m[4] || '' }; }).filter(Boolean);
    const DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]];
    const ports = o => { const out = []; for (let k = 2; k <= o.w - 2; k++) { const c = Math.abs(k - o.w / 2) * .35 + (k % 2 !== (o.w / 2) % 2 ? 2 : 0); out.push([o.x + k, o.y - 1, 3, c], [o.x + k, o.y + o.h + 1, 1, c]); } for (let k = 2; k <= o.h - 2; k++) { const c = Math.abs(k - o.h / 2) * (o.h > BH ? .1 : .35) + (k % 2 !== (o.h / 2) % 2 ? 2 : 0); out.push([o.x - 1, o.y + k, 2, c], [o.x + o.w + 1, o.y + k, 0, c]); } return out.filter(([x, y]) => x >= 0 && y >= 0 && x < nx && y < ny); };
    const hor = new Uint8Array(nx * ny), ver = new Uint8Array(nx * ny), knee = new Uint8Array(nx * ny);
    const mark = (l, by) => { const p = l.cells; if (!p) return; for (let i = 0; i < p.length; i++) { const [x, y, d] = p[i], n = p[i + 1]; (d % 2 ? ver : hor)[at(x, y)] += by; if (n && n[2] !== d) { knee[at(x, y)] += by; (n[2] % 2 ? ver : hor)[at(x, y)] += by; } } };
    const cost = new Float32Array(nx * ny * 4), from = new Int32Array(nx * ny * 4);
    const route = l => {
      cost.fill(1e9); from.fill(-1);
      const goal = new Map(), heap = [], A = boxes[l.a], B = boxes[l.b];
      const push = (f, s) => { let i = heap.length; heap.push([f, s]); while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= f) break; heap[i] = heap[p]; i = p; } heap[i] = [f, s]; };
      const pop = () => { const top = heap[0], e = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= e[0]) break; heap[i] = heap[c]; i = c; } heap[i] = e; } return top; };
      const enter = (x, y, d) => { const i = at(x, y); return (d % 2 ? ver : hor)[i] * 40 + (d % 2 ? hor : ver)[i] * 5 + knee[i] * 12 + slow[i] + ((d % 2 ? ver : hor)[i - (d % 2 ? 1 : nx)] || 0) * 6 + ((d % 2 ? ver : hor)[i + (d % 2 ? 1 : nx)] || 0) * 6; };
      for (const [x, y, d, c] of ports(B)) if (!wall[at(x, y)]) goal.set(at(x, y) * 4 + (d + 2) % 4, c);
      const guess = (x, y) => Math.max(B.x - x, 0, x - B.x - B.w) + Math.max(B.y - y, 0, y - B.y - B.h);
      for (const [x, y, d, c] of ports(A)) { if (wall[at(x, y)]) continue; const s = at(x, y) * 4 + d, v = c + enter(x, y, d); if (v < cost[s]) { cost[s] = v; push(v + guess(x, y), s); } }
      let best = 1e9, end = -1;
      while (heap.length) {
        const [f, s] = pop();
        if (f >= best) break;
        const d = s % 4, i = s >> 2, x = i % nx, y = (i - x) / nx;
        if (f > cost[s] + guess(x, y) + 1e-3) continue;
        if (goal.has(s) && cost[s] + goal.get(s) < best) { best = cost[s] + goal.get(s); end = s; }
        for (const t of [d, (d + 1) % 4, (d + 3) % 4]) {
          const X = x + DIR[t][0], Y = y + DIR[t][1];
          if (X < 0 || Y < 0 || X >= nx || Y >= ny || wall[at(X, Y)]) continue;
          const n = at(X, Y) * 4 + t, v = cost[s] + 1 + (t === d ? 0 : 7 + (hor[i] + ver[i]) * 8) + enter(X, Y, t);
          if (v < cost[n] - 1e-4) { cost[n] = v; from[n] = s; push(v + guess(X, Y), n); }
        }
      }
      if (end < 0) return null;
      const path = []; for (let s = end; s >= 0; s = from[s]) { const i = s >> 2, x = i % nx; path.unshift([x, (i - x) / nx, s % 4]); }
      return path;
    };
    const far = l => { const A = boxes[l.a], B = boxes[l.b]; return Math.abs(A.x + A.w / 2 - B.x - B.w / 2) + Math.abs(A.y + A.h / 2 - B.y - B.h / 2); };
    const turn = [...lines].sort((p, q) => far(p) - far(q));
    for (let round = 0; round < 4; round++) for (const l of turn) { mark(l, -1); l.cells = null; l.cells = route(l); mark(l, 1); }
    for (const l of lines) {
      if (!l.cells) { bad.push(`there is no way from "${l.a}" to "${l.b}"`); l.points = []; continue; }
      const p = l.cells, [fx, fy, fd] = p[0], [ex, ey, ed] = p[p.length - 1];
      const pts = [[fx - DIR[fd][0], fy - DIR[fd][1]], ...p.filter((c, i) => p[i + 1] && p[i + 1][2] !== c[2]), [ex + DIR[ed][0], ey + DIR[ed][1]]];
      l.points = pts.map(([x, y]) => [x * G, y * G]);
      l.shared = p.filter(([x, y, d]) => (d % 2 ? ver : hor)[at(x, y)] > 1 && !knee[at(x, y)]).length;
      if (l.shared > 1) bad.push(`the line from "${l.a}" to "${l.b}" runs on top of another one`);
    }
    // Labels sit on their line, away from boxes and from each other
    const taken = [...list.map(([, o]) => ({ x: o.x * G - 3, y: o.y * G - 3, w: o.w * G + 6, h: o.h * G + 6 })), ...zones.map(z => z.tag)];
    const hits = (p, q) => p.x < q.x + q.w && p.x + p.w > q.x && p.y < q.y + q.h && p.y + p.h > q.y;
    const spots = l => { const out = [], w = l.label.length * 6.9 + 14, h = 21; l.points.slice(1).forEach(([x2, y2], i) => { const [x1, y1] = l.points[i], len = Math.abs(x2 - x1) + Math.abs(y2 - y1); for (let t = 7; t <= len - 7; t += 7) { const cx = x1 + (x2 - x1) * t / len, cy = y1 + (y2 - y1) * t / len, r = { x: cx - w / 2, y: cy - h / 2, w, h }; if (r.x < 2 || r.x + w > (nx - 1) * G - 2 || r.y < 2) continue; let c = Math.abs(t - len / 2) / 40 - Math.min(len, 200) / 60 + (y1 === y2 ? (len < w + 16 ? 6 : 0) : 1); for (let gy = Math.ceil(r.y / G); gy * G <= r.y + h; gy++) for (let gx = Math.ceil(r.x / G); gx * G <= r.x + w; gx++) if (gx >= 0 && gx < nx && gy < ny) c += (hor[at(gx, gy)] + ver[at(gx, gy)] - (l.own.has(at(gx, gy)) ? 1 : 0)) * 4; if (!taken.some(q => hits(r, q))) out.push([c, r]); } }); return out.sort((p, q) => p[0] - q[0]); };
    const named = lines.filter(l => l.label && l.points.length);
    named.forEach(l => { l.own = new Set(l.cells.map(([x, y]) => at(x, y))); });
    named.sort((p, q) => spots(p).length - spots(q).length).forEach(l => { const s = spots(l)[0]; if (!s) return bad.push(`there is no room for "${l.label}" on the line from "${l.a}" to "${l.b}"`); l.spot = { ...s[1], hides: s[0] }; const { x, y, w, h } = s[1]; taken.push({ x: x - 3, y: y - 3, w: w + 6, h: h + 6 }); });
    const drawn = new Set(b.draw.flatMap(d => d[2].split(' ')));
    for (const id of Object.keys(boxes)) if (!drawn.has(id)) bad.push(`"${id}" is in no "draw" step`);
    for (const id of drawn) if (!boxes[id]) bad.push(`a "draw" step uses the unknown box "${id}"`);
    return { w: (nx - 1) * G, h: ny * G, boxes, zones, lines, draw: b.draw, bad };
  };
}
