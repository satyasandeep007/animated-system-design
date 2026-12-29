// Makes the JavaScript version of a code sample from its TypeScript source, so the two can never tell different stories.
// Node takes the types out and leaves spaces. This closes the gaps, and drops the lines that only held types.
import { stripTypeScriptTypes } from 'node:module';
import './shared/sketch.js'; // for tidy()

const KEEP = /^(break|continue|return|debugger);$/;
// One line in, the same line without its types out. null means: nothing is left of it
function line(from, to) {
  if (!from.trim() || from === to) return from;
  let out = '';
  for (let i = 0; i < from.length;) {
    if (to[i] === from[i] && to[i] !== ' ') { out += to[i++]; continue; }
    let end = i, gone = false;
    while (end < from.length && (to[end] === ' ' || to[end] === undefined)) { if (from[end] !== ' ') gone = true; end++; }
    if (end === i) { out += to[i++]; continue; }
    if (!gone) out += from.slice(i, end);
    else if (!out.trim()) out = from.match(/^ */)[0];
    else if (from[end - 1] === ' ' && !',);]'.includes(to[end]) && !out.endsWith(' ')) out += ' ';
    i = end;
  }
  // "(err as Error).message" needs no brackets without the type
  for (const [, name] of from.matchAll(/(?<!\w)\((\w+) as [\w<>[\], |]+\)/g)) out = out.replace(new RegExp(`(?<!\\w)\\(${name}\\)`), name);
  out = out.trimEnd();
  const code = out.trim().replace(/\s*\/\/.*$/, '');
  // "name;" is a field that only had a type. Its value comes in the constructor
  return !code && !/^\s*\/\//.test(from) || code === ';' || /^(static )?#?\w+;$/.test(code) && !KEEP.test(code) ? null : out;
}

// A list of lines, the same length as the source. A comment right above a dropped line goes with it
export function toJs(lines) {
  const plain = stripTypeScriptTypes(lines.join('\n'), { mode: 'strip' }).split('\n');
  const out = lines.map((l, i) => line(l, plain[i]));
  for (let i = out.length - 2; i >= 0; i--) if (/^\s*\/\//.test(out[i] || '') && out[i + 1] === null) out[i] = null;
  return out;
}

const forJs = l => l.only !== 'ts';
export const textJs = lines => { const use = lines.filter(l => !l.to && forJs(l)); return tidy(toJs(use.map(l => l.text)).filter(l => l !== null)).join('\n'); };
// The live coding lines: [first step, last step or 0, text]
export function liveJs({ steps, lines }) {
  const text = new Map();
  steps.forEach((_, n) => { const use = lines.filter(l => l.from <= n + 1 && (!l.to || l.to > n) && forJs(l)), js = toJs(use.map(l => l.text)); use.forEach((l, i) => text.has(l) || text.set(l, js[i])); });
  return lines.filter(l => text.get(l) != null).map(l => [l.from, l.to, text.get(l)]);
}
// Everything the page needs. SQL and other samples have no JavaScript version
export const scripts = L => {
  const out = {};
  if (L.code?.lines) out.code = textJs(L.code.lines);
  if (L.also?.lines) out.also = textJs(L.also.lines);
  if (L.live) out.live = liveJs(L.live);
  return Object.keys(out).length ? out : null;
};
