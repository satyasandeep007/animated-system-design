// Writes the lesson pages, the catalogue, the question bank, the sitemap and the README list from content/ and course.mjs.
// Run: node build.mjs            Check that nothing is out of date: node build.mjs --check
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { runInNewContext } from 'node:vm';
import { site, repo, tracks, paths, study } from './course.mjs';
import { scripts } from './javascript.mjs';

const helper = readFileSync('shared/sketch.js', 'utf8');
process.removeAllListeners('warning').on('warning', () => {}); // Node still calls its type stripping experimental
// Lessons are plain browser scripts, so they run here in a small pretend window
export function load(track, id) {
  const window = {};
  window.window = window;
  runInNewContext(helper + '\n' + readFileSync(`content/${track}/${id}.js`, 'utf8'), window, { filename: `content/${track}/${id}.js` });
  return window.LESSON;
}
export const all = Object.entries(tracks).flatMap(([track, t]) => Object.entries(t.groups).flatMap(([group, ids]) => ids.map(id => ({ track, group, id }))));
export const stagesOf = L => [L.stage, L.hard, L.system, L.system && { ...L.system, flows: L.system.faults }, ...(L.tabs || []).flatMap(t => t.blocks), ...(L.blocks || [])].filter(s => s?.nodes && s.flows);

const small = L => {
  const s = stagesOf(L)[0];
  if (!s) return null;
  const ids = Object.keys(s.nodes), moves = s.flows[0].steps.flatMap(x => x.moves || (x.path ? [x] : []));
  const path = (moves.find(m => m.path.length > 2) || moves[0])?.path || [];
  return [...s.size[0], ids.map(i => [...s.nodes[i].at.map(Math.round), s.nodes[i].kind]), s.edges.filter(e => !e.quiet).map(e => [ids.indexOf(e.a), ids.indexOf(e.b)]), path.map(i => ids.indexOf(i))];
};
const safe = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
export const headOf = (title, text, path, up) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${safe(title)}</title>
<meta name="description" content="${safe(text)}">
<meta property="og:type" content="website">
<meta property="og:title" content="${safe(title)}">
<meta property="og:description" content="${safe(text)}">
<meta property="og:url" content="${site}${path}">
<meta property="og:image" content="${site}shared/preview.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="${site}${path}">
<link rel="icon" href="${up}shared/icon.svg">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fredoka:wght@400..700&family=Nunito:wght@400..900&display=swap">
<link rel="stylesheet" href="${up}shared/style.css">
<script>try { document.documentElement.dataset.theme = localStorage.getItem('theme') || 'light' } catch {}</script>
</head>
<body>
<noscript>This course needs JavaScript to draw its diagrams.</noscript>
`;
const tail = (up, files) => files.map(f => `<script src="${up}${f}"></script>\n`).join('') + '</body>\n</html>\n';

if (import.meta.filename === process.argv[1]) {
  const files = {}, items = {}, questions = [], words = [];
  for (const { track, group, id } of all) {
    const L = load(track, id);
    items[id] = { id, track, group, title: L.title, line: L.line, mini: small(L) };
    const asked = [...(L.questions || (L.tabs || []).flatMap(t => t.blocks).filter(b => b.type === 'questions').flatMap(b => b.items)), ...(L.pushback || [])];
    (L.words || []).forEach(([w, m]) => words.push([id, w, m]));
    asked.forEach(([q, a]) => questions.push([id, q, a]));
    const js = scripts(L);
    if (js) files[`${track}/${id}/js.js`] = `// Made by build.mjs from content/${track}/${id}.js. Do not edit.\nwindow.JS = ${JSON.stringify(js).replace(/<\//g, '<\\/')};\n`;
    files[`${track}/${id}/index.html`] = headOf(`${L.title}: ${tracks[track].name}`, L.idea, `${track}/${id}/`, '../../') + tail('../../', ['shared/sketch.js', 'shared/code.js', 'shared/player.js', ...(track === 'design' ? ['shared/traffic.js'] : []), ...(L.board ? ['shared/board.js', 'shared/whiteboard.js'] : []), 'shared/puff.js', 'shared/progress.js', 'content/catalog.js', `content/${track}/${id}.js`, ...(js ? [`${track}/${id}/js.js`] : []), 'shared/page.js']);
  }
  const count = Object.keys(items).length;
  const about = `A free, open source system design course. ${count} animated lessons on HLD and LLD, with ${questions.length} interview questions.`;
  const names = Object.fromEntries(Object.entries(tracks).map(([k, t]) => [k, { name: t.name, line: t.line, groups: t.groups }]));
  files['content/catalog.js'] = `// Made by build.mjs. Do not edit.\nwindow.COURSE = ${JSON.stringify({ repo, order: all.map(x => x.id), tracks: names, paths, study, asked: questions.length, items }).replace(/("(?:[^"\\]|\\.)*":\{"id")/g, '\n$1')};\n`;
  files['content/questions.js'] = `// Made by build.mjs. Do not edit.\nwindow.QUESTIONS = [\n${questions.map(q => JSON.stringify(q)).join(',\n')}\n];\nwindow.WORDS = [\n${words.sort((a, b) => a[1].localeCompare(b[1], 'en')).map(w => JSON.stringify(w)).join(',\n')}\n];\n`;
  files['index.html'] = headOf('System design course', about, '', '') + tail('', ['shared/player.js', 'shared/puff.js', 'shared/progress.js', 'shared/thumb.js', 'content/catalog.js', 'content/questions.js', 'shared/planner.js', 'shared/plan.js', 'shared/dashboard.js']);
  files['sitemap.xml'] = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['', ...all.map(x => `${x.track}/${x.id}/`)].map(p => `<url><loc>${site}${p}</loc></url>`).join('\n')}\n</urlset>\n`;
  const list = Object.entries(tracks).map(([k, t]) => `### ${t.name}\n\n${t.line}.\n\n${Object.entries(t.groups).map(([g, ids]) => `- **${g}:** ${ids.map(id => `[${items[id].title}](${site}${k}/${id}/)`).join(', ')}`).join('\n')}`).join('\n\n');
  files['README.md'] = readFileSync('README.md', 'utf8').replace(/(<!-- lessons -->)[\s\S]*(<!-- end -->)/, (_, a, b) => `${a}\n\n${list}\n\n${b}`);

  const stale = Object.entries(files).filter(([f, text]) => !existsSync(f) || readFileSync(f, 'utf8') !== text).map(([f]) => f);
  const gone = Object.keys(tracks).filter(t => existsSync(t)).flatMap(t => readdirSync(t).map(id => `${t}/${id}`)).filter(d => !files[`${d}/index.html`]);
  if (process.argv.includes('--check')) {
    if (stale.length || gone.length) { console.error(`Run "node build.mjs" and commit the result. Out of date: ${[...stale, ...gone].join(', ')}`); process.exit(1); }
    console.log('Pages are up to date.');
  } else {
    gone.forEach(d => rmSync(d, { recursive: true }));
    stale.forEach(f => { mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, files[f]); });
    console.log(`${count} lessons, ${questions.length} questions. Wrote ${stale.length} files.`);
  }
}
