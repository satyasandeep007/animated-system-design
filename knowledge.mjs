// Prints every lesson as plain text, one entry for each tab, so the voice assistant can look things up.
// Run: node knowledge.mjs > lessons.json
import { all, load } from './build.mjs';
import { site, tracks } from './course.mjs';
import { textJs } from './javascript.mjs';

const list = rows => rows.map(r => `- ${r}`).join('\n');
const pairs = rows => list(rows.map(([a, ...b]) => `${a}: ${b.join('. ')}`));
const fence = text => '```\n' + text + '\n```';
const flows = fs => fs.map(f => `${f.name ? `${f.name}:\n` : ''}${f.steps.map((s, i) => `Step ${i + 1}. ${s.title}: ${s.say}`).join('\n')}`).join('\n\n');

// How each kind of block reads as text. The names are the block types in shared/page.js.
const text = {
  plain: b => b.text, pitch: b => b.text,
  stage: b => [b.nodes && list(Object.values(b.nodes).filter(n => n.about).map(n => `${n.name}: ${n.about}`)), flows(b.flows || [])].filter(Boolean).join('\n\n'),
  story: b => pairs(b.items.map(([, t, x]) => [t, x])) + (b.link ? `\n\nIn system design: ${b.link}` : ''),
  how: b => b.items.map(([t, x], i) => `${i + 1}. ${t}: ${x}`).join('\n'),
  sum: b => list(b.items), keep: b => list(b.items),
  words: b => pairs(b.items), questions: b => b.items.map(([q, a]) => `Question: ${q}\nAnswer: ${a}`).join('\n\n'),
  facts: b => pairs(b.items), clock: b => pairs(b.items.map(([m, t, d]) => [`${t} (${m} minutes)`, d])),
  oops: b => list(b.items.map(([no, yes]) => `Mistake: ${no}. Better: ${yes}`)),
  test: b => b.items.map(([q, [right, ...wrong], because]) => `Quiz question: ${q}\nRight answer: ${right}. ${because}\nWrong answers: ${wrong.join('; ')}`).join('\n\n'),
  cards: b => pairs(b.items.map(i => Array.isArray(i) ? i : [[i.tag, i.title].filter(Boolean).join(', '), i.text])),
  lists: b => b.items.map(([t, items]) => `${t}:\n${list(items)}`).join('\n\n'),
  table: b => list(b.rows.map((r, n) => r.map((c, k) => `${b.head[k]}: ${c}`).join('. ') + (b.pick === n ? '. (Our pick)' : ''))),
  code: b => fence(b.text) + (b.out ? `\n\nIt prints:\n\n${fence(b.out)}` : ''),
  classes: b => b.items.map(([name, kind, fields, methods, note]) => `${name} (${kind}). Fields: ${fields.join('; ') || 'none'}. Methods: ${methods.join('; ') || 'none'}. ${note || ''}`).join('\n\n'),
  api: b => b.items.map(a => `${a.verb} ${a.path}, ${a.title}. ${a.why || ''}\n${list(a.rules || [])}`).join('\n\n'),
  schema: b => b.tables.map(t => `Table ${t.name}: ${t.cols.map(([n, type, k]) => `${n} ${type}${k === 'PK' ? ' (key)' : k ? ` (points to ${k})` : ''}`).join(', ')}. ${t.note || ''}`).join('\n\n'),
  live: b => b.data.steps.map(([t, say], i) => `Step ${i + 1}. ${t}: ${say}`).join('\n'),
};
// Blocks that only repeat or link to something else
const SKIP = new Set(['hero', 'contents', 'links', 'board', 'calc']);

// Which tab shows which part of a lesson. The tab ids must match the layouts in shared/page.js.
const quiz = L => ['quiz', 'Quiz', [['test', 'Quiz', { items: L.quiz }], ['keep', 'Remember this', { items: L.remember }]]];
// Readers see JavaScript first, so the tutor gets that too
const shown = c => ({ text: c.lines ? textJs(c.lines) : c.text, out: c.out });
const sample = L => L.code && ['code', 'Example in code', shown(L.code)];
const terms = L => L.words && ['words', 'Words to use', { items: L.words }];
const hardball = L => L.pushback && ['questions', 'Pushback: the senior follow-ups', { items: L.pushback }];
const live = L => L.live && ['live', 'Live coding', [['live', 'Writing it step by step', { data: L.live }]]];
const concept = L => [
  ['start', 'Start here', [['story', 'Think of it like this', { items: L.story, link: L.link }], ['plain', 'Why do we need it?', { text: L.why }], ['stage', 'Watch it work', L.stage], ['words', 'New words', { items: L.words }]]],
  ['how', 'How it works', [['how', 'Step by step', { items: L.how }], ['sum', L.example[0], { items: L.example[1] }], sample(L), ['cards', 'Good to know', { items: L.points }]]],
  ['use', 'When to use it', [['cards', 'Where you meet it', { items: L.real }], ['lists', 'Should I use it?', { items: [['Use it when', L.use], ['Watch out for', L.avoid]] }]]],
  ['interview', 'Interview', [['pitch', 'Say it like this', { text: L.say }], ['oops', 'Common mistakes', { items: L.oops }], ['questions', 'Follow-up questions', { items: L.questions }]]],
  quiz(L)];
const layouts = {
  concepts: concept, lld: concept,
  guides: L => [['', '', [...L.blocks.map(b => [b.type, b.title, b]), L.questions && ['questions', 'Check yourself', { items: L.questions }]]]],
  code: L => [
    ['problem', 'Problem', [['stage', 'Watch it work', L.stage], ['lists', 'What it must do', { items: [['Requirements', L.needs], ['Ask the interviewer', L.ask]] }]]],
    ['think', 'Think it through', [['how', 'From the question to a design', { items: L.how }]]],
    ['classes', 'Classes', [['classes', 'The classes', { items: L.classes }], ['cards', 'Why this shape', { items: L.why }]]],
    live(L),
    ['code', 'Code', [['code', 'The full solution', shown(L.code)], L.also && ['code', L.also.title, shown(L.also)]]],
    ['interview', 'Interview', [terms(L), ['oops', 'Common mistakes', { items: L.oops }], ['questions', 'Follow-up questions', { items: L.questions }]]],
    quiz(L)],
  design: L => L.tabs ? [...L.tabs.map(t => [t.id, t.name, [...t.blocks.map(b => [b.type, b.title, b]), t.id === 'interview' && hardball(L), t.id === 'interview' && terms(L), t.id === 'interview' && L.oops && ['oops', 'Common mistakes', { items: L.oops }]]]), ['build', 'Build it up', [['how', 'Start small, then fix what breaks', { items: L.how }]]], quiz(L)] : [
    ['overview', 'Overview', [['plain', 'The hard part', { text: L.problem }], ['facts', 'Key numbers', { items: L.facts }]]],
    ['scope', 'Scope', [['cards', 'What we are building', { items: L.needs }], ['table', 'What "good" means here', { head: ['Quality', 'Target', 'Why'], rows: L.targets }],
      ['plain', 'How big it gets', { text: `${L.size.write}: ${L.size.writeSays} ${L.size.read}: ${L.size.readSays}${L.board?.load ? ` ${L.board.load}` : ''}` }]]],
    ['build', 'Build it up', [['how', 'Start small, then fix what breaks', { items: L.how }]]],
    ['architecture', 'Architecture', [['stage', 'Follow a request', L.system], ['cards', 'The ideas behind it', { items: L.ideas }]]],
    ['hard', 'Hard part', [['stage', L.problem, L.hard], ['table', 'Which one to pick', { head: ['Option', 'Good at', 'Costs you', 'Use it when'], rows: L.options, pick: L.pick ?? 0 }]]],
    ['apis', 'APIs', [['api', 'The contract', { items: L.apis }]]],
    ['data', 'Data', [['schema', 'The tables', { tables: L.tables }], ['table', 'Which store and why', { head: ['Store', 'Holds', 'Why this one'], rows: L.stores }]]],
    ['failures', 'Failures', [['stage', 'Break something', { flows: L.system.faults }]]],
    ['interview', 'Interview', [['pitch', 'The 30-second pitch', { text: L.pitch }], ['table', 'The tradeoffs to say out loud', { head: ['We chose', 'Instead of', 'And we accept'], rows: L.tradeoffs }], ['questions', 'Questions you will get', { items: L.questions }], hardball(L), terms(L), ['oops', 'Common mistakes', { items: L.oops }]]],
    quiz(L)],
};

// Parts of a lesson that hold no text of their own
const NOT_TEXT = ['id', 'more', 'board', 'foot'];
const holes = s => s.match(/\bundefined\b|\bNaN\b|\[object Object\]/g)?.length || 0;
const pages = all.flatMap(({ track, id }) => {
  const raw = load(track, id), used = new Set(NOT_TEXT);
  const L = new Proxy(raw, { get: (o, k) => (used.add(k), o[k]) });
  const out = layouts[track](L).filter(Boolean).map(([tab, name, blocks], n) => {
    const body = blocks.filter(b => b && !SKIP.has(b[0])).map(([type, title, b]) => {
      if (!text[type]) throw new Error(`${track}/${id}: knowledge.mjs does not know the block type "${type}"`);
      return `## ${title || name || L.title}\n\n${text[type](b)}`;
    });
    const intro = n ? '' : `${L.title} (${tracks[track].name}). ${L.line.replace(/\.$/, '')}. ${L.idea}\n\n`;
    return { url: `${site}${track}/${id}/${tab ? `#${tab}` : ''}`, title: name ? `${L.title}: ${name}` : L.title, text: intro + body.join('\n\n') };
  });
  // A missing part prints as "undefined". The lesson itself may use that word, so only extra ones are a mistake.
  if (holes(out.map(p => p.text).join()) > holes(JSON.stringify(raw).replaceAll('\\n', ' '))) throw new Error(`${track}/${id}: something is missing in its text, see knowledge.mjs`);
  const unread = Object.keys(raw).filter(k => !used.has(k));
  if (unread.length) throw new Error(`${track}/${id}: knowledge.mjs does not read "${unread.join('", "')}"`);
  return out;
});
process.stdout.write(JSON.stringify(pages));
