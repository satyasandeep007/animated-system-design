// Finds mistakes that would break a case study: unknown boxes, missing wires, boxes outside
// the picture, missing files. Run with: node check.mjs
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const KINDS = ['client', 'edgebox', 'service', 'store', 'cache', 'queue', 'state'], TONES = ['', 'ok', 'wait', 'bad', 'down'];
const problems = [];
let steps = 0;
const cases = readdirSync('.', { withFileTypes: true }).filter(d => d.isDirectory() && existsSync(`${d.name}/case.js`)).map(d => d.name);

function checkStage(where, s) {
  const bad = text => problems.push(`${where}: ${text}`);
  const ids = Object.keys(s.nodes), wired = (a, b) => s.edges.some(e => (e.a === a && e.b === b) || (e.a === b && e.b === a));
  for (const e of s.edges) for (const id of [e.a, e.b]) if (!ids.includes(id)) bad(`a wire uses the unknown box "${id}"`);
  for (const [id, n] of Object.entries(s.nodes)) {
    if (!n.draw && !KINDS.includes(n.kind)) bad(`box "${id}" has the unknown kind "${n.kind}"`);
    [n.at, n.tall].forEach((p, k) => {
      const [W, H] = s.size[k], [w, h] = n.size?.[k] || [[126, 48], [108, 42]][k];
      if (!p) return bad(`box "${id}" has no ${k ? 'phone' : 'wide'} position`);
      if (p[0] - w / 2 < 0 || p[0] + w / 2 > W || p[1] - h / 2 < 0 || p[1] + h / 2 > H) bad(`box "${id}" is outside the ${k ? 'phone' : 'wide'} picture`);
    });
  }
  for (const f of s.flows) f.steps.forEach((step, i) => {
    steps++;
    const at = `"${f.name}" step ${i + 1}`;
    if (!step.title || !step.say) bad(`${at} needs a title and a say`);
    if (!TONES.includes(step.tone || '')) bad(`${at} has the unknown tone "${step.tone}"`);
    for (const m of step.moves || (step.path ? [step] : [])) {
      if (m.path.length < 2) bad(`${at} has a path with fewer than two boxes`);
      m.path.forEach((id, k) => {
        if (!ids.includes(id)) bad(`${at} moves through the unknown box "${id}"`);
        else if (k && !wired(m.path[k - 1], id)) bad(`${at} moves from "${m.path[k - 1]}" to "${id}" but there is no wire`);
      });
    }
    for (const [id, v] of Object.entries(step.set || {})) {
      if (!ids.includes(id)) bad(`${at} changes the unknown box "${id}"`);
      if (!TONES.includes(v.tone || '')) bad(`${at} gives "${id}" the unknown tone "${v.tone}"`);
    }
  });
}

for (const name of cases) {
  const window = {};
  runInNewContext(readFileSync(`${name}/case.js`, 'utf8'), { window });
  const C = window.CASE;
  for (const file of ['index.html', 'hero.svg']) if (!existsSync(`${name}/${file}`)) problems.push(`${name}: ${file} is missing`);
  for (const file of ['index.html', 'README.md']) if (!readFileSync(file, 'utf8').includes(`${name}/`)) problems.push(`${name}: ${file} does not link to it`);
  const ids = C.tabs.map(t => t.id);
  if (new Set(ids).size !== ids.length) problems.push(`${name}: two tabs share an id`);
  for (const t of C.tabs) for (const b of t.blocks) if (b.type === 'stage') checkStage(`${name}, ${t.name} tab`, b);
}

if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
console.log(`${cases.length} case ${cases.length === 1 ? 'study' : 'studies'}, ${steps} steps, no problems.`);
