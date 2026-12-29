// Finds mistakes before readers do: broken diagrams, text that will not fit, missing lessons,
// dead links between lessons, and code samples that do not print what the page says.
// Run: node check.mjs            One track or lesson: node check.mjs code/parking-lot
import { readdirSync, readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { runInNewContext, Script } from 'node:vm';
import { all, load, stagesOf } from './build.mjs';
import { liveJs, textJs } from './javascript.mjs';
import './shared/board.js';
import { paths, study, tracks } from './course.mjs';

const only = process.argv[2] || '';
const KINDS = ['client', 'edgebox', 'service', 'store', 'cache', 'queue', 'state', 'cells'], TONES = ['', 'ok', 'wait', 'bad', 'down', 'off'];
const TEACH = ['story', 'link', 'why', 'how', 'example', 'real', 'words', 'oops', 'quiz', 'remember'];
const NEED = {
  concepts: ['stage', 'points', 'use', 'avoid', 'say', 'questions', ...TEACH], lld: ['stage', 'points', 'use', 'avoid', 'say', 'code', 'questions', ...TEACH], guides: ['blocks'],
  code: ['stage', 'needs', 'ask', 'classes', 'why', 'code', 'questions', 'how', 'oops', 'quiz', 'remember'],
  design: ['problem', 'facts', 'needs', 'targets', 'size', 'system', 'ideas', 'hard', 'options', 'apis', 'tables', 'stores', 'pitch', 'tradeoffs', 'questions', 'how', 'oops', 'quiz', 'remember'],
};
const problems = [], known = new Set(all.map(x => x.id));
let steps = 0, ran = 0;

function checkStage(where, s) {
  const bad = text => problems.push(`${where}: ${text}`);
  const ids = Object.keys(s.nodes), wired = (a, b) => s.edges.some(e => (e.a === a && e.b === b) || (e.a === b && e.b === a));
  if (!s.label) bad('the diagram needs a label');
  for (const e of s.edges) for (const id of [e.a, e.b]) if (!ids.includes(id)) bad(`a wire uses the unknown box "${id}"`);
  for (const [id, n] of Object.entries(s.nodes)) {
    if (!n.draw && !KINDS.includes(n.kind)) bad(`box "${id}" has the unknown kind "${n.kind}"`);
    if (!n.draw && (!n.size || n.kind === 'cells') && n.name.length > 15) bad(`the name "${n.name}" is too long for its box (15 letters at most)`);
    [n.at, n.tall].forEach((p, k) => {
      const [W, H] = s.size[k], [w, h] = n.size?.[k] || [[126, 48], [108, 42]][k];
      if (!p || p.some(Number.isNaN)) return bad(`box "${id}" has no ${k ? 'phone' : 'wide'} position`);
      if (p[0] - w / 2 < 0 || p[0] + w / 2 > W || p[1] - h / 2 < 0 || p[1] + h / 2 > H) bad(`box "${id}" is outside the ${k ? 'phone' : 'wide'} picture`);
    });
  }
  const tiles = (id, text) => { if (text.split(/\s+/).filter(Boolean).length > 8) bad(`"${id}" shows more than 8 tiles`); };
  for (const [id, n] of Object.entries(s.nodes)) if (n.start?.cells) tiles(id, n.start.cells);
  // Live traffic: [after this step, go to that step, for this share of the requests, note on the box]
  for (const f of s.flows) for (const [from, to, share, note] of f.skip || []) if (!(from >= 1 && to > from + 1 && to <= f.steps.length && share > 0 && share < 1 && note?.length <= 19)) bad(`"${f.name}" has a skip that does not fit its steps`);
  for (const f of s.flows) f.steps.forEach((step, i) => {
    steps++;
    const at = `"${f.name || 'flow'}" step ${i + 1}`;
    if (!step.title || !step.say) bad(`${at} needs a title and a say`);
    if (s.flows.length > 1 && !f.name) bad(`${at} belongs to a flow with no name`);
    if (!TONES.includes(step.tone || '')) bad(`${at} has the unknown tone "${step.tone}"`);
    for (const m of step.moves || (step.path ? [step] : [])) {
      if (m.path.length < 2) bad(`${at} has a path with fewer than two boxes`);
      if (m.label?.length > 28) bad(`${at} has a label over 28 letters: "${m.label}"`);
      m.path.forEach((id, k) => {
        if (!ids.includes(id)) bad(`${at} moves through the unknown box "${id}"`);
        else if (k && !wired(m.path[k - 1], id)) bad(`${at} moves from "${m.path[k - 1]}" to "${id}" but there is no wire`);
      });
    }
    for (const [id, v] of Object.entries(step.set || {})) {
      if (!ids.includes(id)) { bad(`${at} changes the unknown box "${id}"`); continue; }
      if (!TONES.includes(v.tone || '')) bad(`${at} gives "${id}" the unknown tone "${v.tone}"`);
      if (v.cells != null) tiles(id, v.cells);
      if (!s.nodes[id].draw && v.note?.length > 19) bad(`${at} has a note over 19 letters: "${v.note}"`);
      if (s.nodes[id].kind === 'cells' && v.note) bad(`${at} gives a note to "${id}", but tiles cannot show one`);
    }
  });
}
// Every class and function needs a line that says what it is for: above it, or at its end
const FUNCTION = [/^\s*(abstract )?(class|interface|enum) \w/, /^\s*(async )?function\*? \w/, /^(const|let) \w+(: [^=]+)? = (async )?(\([^=]*?\)|\w+)(: [^=]+?)? =>/, /^ {2}(?!if|for|while|switch|return|catch|constructor)((private|public|protected|static|async|abstract) )*\*?\w+(<[^>]*>)?\([^;]*\)(: [^{]+)? \{/];
function silent(text) {
  const lines = text.split('\n'), fine = [], out = [];
  lines.forEach((l, i) => {
    if (!FUNCTION.some(r => r.test(l))) return;
    const above = (lines[i - 1] || '').trim();
    // Short ones right below each other can share one comment
    if (l.includes('// ') || above.startsWith('//') || fine[i - 1] && /[};]$/.test(above)) fine[i] = true;
    else out.push(l.trim().slice(0, 50));
  });
  return out;
}
// Both versions must run and print the same. TypeScript goes through Node's own converter, JavaScript through ours
async function runCode(where, c) {
  if (c?.out == null) return;
  for (const [name, make] of [['TypeScript', () => stripTypeScriptTypes(c.text, { mode: 'strip' })], ['JavaScript', () => textJs(c.lines)]]) await runOne(`${where}: ${name}`, c, make);
  ran++;
}
async function runOne(where, c, make) {
  const lines = [];
  try {
    const js = make();
    runInNewContext(js, { console: { log: (...a) => lines.push(a.map(x => typeof x === 'object' ? JSON.stringify(x) : String(x)).join(' ')) }, setTimeout }, { timeout: 2000 });
    if (/\bawait\b/.test(c.text)) await new Promise(r => setTimeout(r, 120));
  } catch (e) { return problems.push(`${where}: the code does not run: ${e.message}${/parameter property|enum/.test(e.message) ? '. Set the fields in the constructor, and use a plain object instead of an enum' : ''}`); }
  if (lines.join('\n') !== c.out.trim()) problems.push(`${where}: the code prints\n${lines.join('\n')}\nbut the page says\n${c.out.trim()}`);
}

process.removeAllListeners('warning').on('warning', () => {});
for (const { track, id } of all) {
  const where = `${track}/${id}`;
  if (!where.startsWith(only)) continue;
  let L;
  try { L = load(track, id); } catch (e) { problems.push(`${where}: ${e.message}`); continue; }
  if (L.id !== id) problems.push(`${where}: its id says "${L.id}"`);
  for (const k of ['title', 'line', 'idea', ...(L.tabs ? [] : NEED[track])]) if (!L[k]) problems.push(`${where}: "${k}" is missing`);
  if (L.line?.length > 90) problems.push(`${where}: "line" is over 90 letters`);
  for (const m of [...(L.more || []), ...(L.blocks || []).flatMap(b => b.ids || [])]) if (!known.has(m)) problems.push(`${where}: links to the unknown lesson "${m}"`);
  const rows = (name, n, least) => { if (L[name] && (L[name].length < least || L[name].some(r => r.length !== n || r.some(x => !x?.length)))) problems.push(`${where}: "${name}" needs at least ${least} rows with ${n} parts each`); };
  rows('story', 3, 3); rows('how', 2, 3); rows('real', 2, 2); rows('words', 2, 2); rows('oops', 2, 2); rows('quiz', 3, 3);
  for (const [q, options] of L.quiz || []) if (!Array.isArray(options) || options.length < 3 || new Set(options).size !== options.length) problems.push(`${where}: the quiz question "${q}" needs at least 3 different answers, the right one first`);
  stagesOf(L).forEach(s => checkStage(where, s));
  if (track !== 'guides' && !L.words) problems.push(`${where}: needs "words", the usual names for its ideas`);
  if (track === 'design' && !L.board?.load) problems.push(`${where}: needs a "board" with a "load" line`);
  if (L.board) for (const b of layBoard(L.board).bad) problems.push(`${where}: whiteboard: ${b}`);
  if (track === 'code' && !L.live) problems.push(`${where}: "code" needs "steps" for the live coding tab`);
  for (const [n, [title, say]] of (L.live?.steps || []).entries()) {
    const shown = L.live.lines.filter(l => l.from <= n + 1 && (!l.to || l.to > n) && l.only !== 'js');
    if (!shown.some(l => l.from === n + 1)) problems.push(`${where}: live coding step ${n + 1} "${title}" writes nothing`);
    if (!say || say.length > 220) problems.push(`${where}: live coding step ${n + 1} needs a thought of at most 220 letters`);
    try { stripTypeScriptTypes(shown.map(l => l.text).join('\n'), { mode: 'transform' }); } catch (e) { problems.push(`${where}: the code after step ${n + 1} is not valid: ${e.message}`); }
  }
  let js = null;
  try { js = L.live && liveJs(L.live); } catch (e) { problems.push(`${where}: no JavaScript for the live coding: ${e.message}`); }
  if (js) {
    for (const [n, [title]] of L.live.steps.entries()) {
      const shown = js.filter(([from, to]) => from <= n + 1 && (!to || to > n));
      if (!shown.some(([from, , t]) => from === n + 1 && t.trim())) problems.push(`${where}: live coding step ${n + 1} "${title}" writes nothing in JavaScript. Add a line under "//@ ${n + 1} js"`);
      try { new Script(shown.map(l => l[2]).join('\n')); } catch (e) { problems.push(`${where}: the JavaScript after step ${n + 1} is not valid: ${e.message}`); }
    }
  }
  if (L.live?.lines.some(l => l.from > L.live.steps.length)) problems.push(`${where}: some code belongs to a step that does not exist`);
  if (L.code?.out != null) for (const s of silent(L.code.text)) problems.push(`${where}: no comment for "${s}"`);
  await runCode(where, L.code);
  await runCode(where, L.also);
  const text = readFileSync(`content/${track}/${id}.js`, 'utf8');
  for (const [what, found] of [['an email address', /[\w.+-]+@(?!example\.|x\.dev)[\w-]+\.[a-z]{2,}/i], ['a path on your computer', /\/(Users|home)\/[a-z]\w*\/(?=\w+\/)/], ['a key', /AKIA[0-9A-Z]{16}|gh[pousr]_\w{20,}|sk-\w{16,}|PRIVATE KEY-----/], ['a link to a private tool', /figma\.com|getpostman\.com|notion\.so|docs\.google\.com|atlassian\.net|slack\.com/]]) if (found.test(text)) problems.push(`${where}: has ${what}. This repository is public`);
  if (/[—–]/.test(text)) problems.push(`${where}: has a long dash. Use a comma or a new sentence`);
}
if (!only) {
  if (known.size !== all.length) problems.push('course.mjs lists a lesson twice');
  for (const track of Object.keys(tracks)) for (const f of readdirSync(`content/${track}`)) if (f.endsWith('.js') && !known.has(f.slice(0, -3))) problems.push(`content/${track}/${f} is not listed in course.mjs`);
  const planned = [...study.hld, ...study.lld].map(([id]) => id);
  for (const id of [...planned, ...study.basics, ...study.last]) if (!known.has(id)) problems.push(`the study list uses the unknown lesson "${id}"`);
  for (const id of known) if (!planned.includes(id) && id !== 'study-plan') problems.push(`"${id}" is missing from the study list in course.mjs, so Puff never plans it`);
  for (const p of paths) for (const id of p.ids) if (!known.has(id)) problems.push(`the path "${p.name}" uses the unknown lesson "${id}"`);
}
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
console.log(`${only || all.length + ' lessons'}: ${steps} animation steps and ${ran} code samples, no problems.`);
