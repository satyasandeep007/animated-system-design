// Builds one lesson page from window.LESSON. Each track has its own layout below; they all end up as tabs of blocks.
{
  const L = window.LESSON, COURSE = window.COURSE, me = COURSE.items[L.id], order = COURSE.order, here = order.indexOf(L.id);
  const el = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const url = id => `../../${COURSE.items[id].track}/${id}/index.html`;
  const head = b => b.title ? `<div><h2>${esc(b.title)}</h2>${b.lead ? `<p class="lead">${esc(b.lead)}</p>` : ''}</div>` : '';
  const code = (title, text, out, js) => `<div class="code">${sample(title, text, out, js)}</div>`;
  const JS = window.JS || {}; // the JavaScript versions, made by build.mjs
  const stages = {};
  const mix = list => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  const blocks = {
    story: b => `<ol class="story">${b.items.map(([pic, t, x], n) => `<li style="--n:${n}"><i aria-hidden="true"><span>${pic}</span></i><div><h3>${esc(t)}</h3><p>${esc(x)}</p></div></li>`).join('')}</ol>${b.link ? `<p class="link"><b>In system design:</b> ${esc(b.link)}</p>` : ''}`,
    plain: b => `<p class="plain">${esc(b.text)}</p>`,
    how: b => `<ol class="how">${b.items.map(([t, x]) => `<li><h3>${esc(t)}</h3><p>${esc(x)}</p></li>`).join('')}</ol>`,
    sum: b => `<div class="sum"><ol>${b.items.map(x => `<li>${esc(x)}</li>`).join('')}</ol></div>`,
    words: b => `<dl class="words">${b.items.map(([t, x]) => `<div><dt>${esc(t)}</dt><dd>${esc(x)}</dd></div>`).join('')}</dl>`,
    oops: b => `<div class="oops">${b.items.map(([no, yes]) => `<div><p class="no">${esc(no)}</p><p class="yes">${esc(yes)}</p></div>`).join('')}</div>`,
    keep: b => `<div class="keep"><h2>${esc(b.name)}</h2><ul>${b.items.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`,
    test: b => `<div class="test">${b.items.map(([q, , because], n) => `<section class="ask" data-n="${n}"><h3>${esc(q)}</h3><div></div><p hidden></p></section>`).join('')}<div class="score" aria-live="polite"></div></div>`,
    hero: b => `<div class="hero"><img src="${b.src}" alt="${esc(b.alt)}" width="1200" height="500"></div>`,
    facts: b => `<div class="facts">${b.items.map(([n, t]) => `<div><b>${esc(n)}</b><span>${esc(t)}</span></div>`).join('')}</div>`,
    contents: () => `<div class="cards">${tabs.slice(1).map(t => `<a class="card" href="#${t.id}"><h3>${esc(t.name)}</h3><p>${esc(t.line)}</p></a>`).join('')}</div>`,
    cards: b => `<div class="cards">${b.items.map(i => Array.isArray(i) ? (i.length > 2 ? { tag: i[0], title: i[1], text: i[2] } : { title: i[0], text: i[1] }) : i).map(i => `<div class="card">${i.tag ? `<span class="tag">${esc(i.tag)}</span>` : ''}<h3>${esc(i.title)}</h3><p>${esc(i.text)}</p></div>`).join('')}</div>`,
    lists: b => `<div class="two">${b.items.map(([t, list, mood]) => `<div class="list ${mood || ''}"><h3>${esc(t)}</h3><ul>${list.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`).join('')}</div>`,
    table: b => `<div class="scroll"><table class="stack"><thead><tr>${b.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${b.rows.map((r, n) => `<tr${b.pick === n ? ' class="pickme"' : ''}>${r.map((c, k) => `<td data-l="${esc(b.head[k])}">${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
    stage: () => '<div class="mount"></div>',
    board: () => '<div class="wb-mount"></div>',
    calc: () => '<div class="calc"></div>',
    code: b => code(b.name, b.text, b.out, b.js),
    live: () => '<div class="live-mount"></div>',
    classes: b => `<div class="schema">${b.items.map(([name, kind, fields, methods, note]) => `<section><h3>${esc(name)} <small>${esc(kind)}</small></h3><ul>${fields.map(f => `<li>${esc(f)}</li>`).join('')}${methods.map(m => `<li class="fn">${esc(m)}</li>`).join('')}</ul>${note ? `<p>${esc(note)}</p>` : ''}</section>`).join('')}</div>`,
    api: () => '<div class="api"><nav aria-label="Endpoints"></nav><div class="detail" aria-live="polite"></div></div>',
    schema: b => `<div class="schema">${b.tables.map(t => `<section data-table="${t.name}"><h3>${t.name}</h3><ul>${t.cols.map(([n, type, k]) => `<li>${n}<span>${k === 'PK' ? '<b>key</b> ' : k ? `<button type="button" data-to="${k}">${k}</button> ` : ''}${type}</span></li>`).join('')}</ul>${t.note ? `<p>${esc(t.note)}</p>` : ''}</section>`).join('')}</div>`,
    questions: b => `<div>${b.items.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div>`,
    clock: b => `<div class="clock">${b.items.map(([m, t, d]) => `<div style="--m:${m}"><b>${esc(t)}</b><span>${m} min. ${esc(d)}</span></div>`).join('')}</div>`,
    pitch: b => `<blockquote>${esc(b.text)}</blockquote><button type="button" class="copy" data-text="${esc(b.text)}">Copy</button>`,
    links: b => `<div class="cards">${b.ids.map(id => COURSE.items[id]).map(i => `<a class="card" href="${url(i.id)}"><h3>${esc(i.title)}</h3><p>${esc(i.line)}</p></a>`).join('')}</div>`,
  };

  // Blocks that need script once they are on the page
  const wake = {
    test(box, b) {
      const score = box.querySelector('.score'), asks = [...box.querySelectorAll('.ask')], got = new Map();
      const say = (mood, html) => { score.innerHTML = puff(mood) + html; };
      const fill = () => {
        got.clear();
        asks.forEach((s, n) => { s.querySelector('div').innerHTML = mix(b.items[n][1].map((t, k) => [t, k])).map(([t, k]) => `<button type="button" data-k="${k}">${esc(t)}</button>`).join(''); s.querySelector('p').hidden = true; });
        say('hi', `<p>${asks.length} questions. You can try as often as you like.</p>`);
      };
      box.addEventListener('click', e => {
        if (e.target.closest('[data-again]')) { fill(); box.scrollIntoView({ block: 'start' }); return; }
        const x = e.target.closest('.ask button');
        if (!x) return;
        const s = x.closest('.ask'), n = +s.dataset.n, ok = x.dataset.k === '0', p = s.querySelector('p');
        s.querySelectorAll('button').forEach(y => { y.disabled = true; if (y.dataset.k === '0') y.classList.add('right'); });
        if (!ok) { x.classList.add('wrong'); progress.miss(L.id); }
        p.hidden = false; p.className = ok ? '' : 'no'; p.innerHTML = `<b>${ok ? 'Right.' : 'Not quite.'}</b> ${esc(b.items[n][2])}`;
        got.set(n, ok);
        if (got.size < asks.length) return say(ok ? 'happy' : 'oops', `<p>${got.size} of ${asks.length} answered</p>`);
        const right = [...got.values()].filter(Boolean).length, all = right === asks.length;
        say(all ? 'happy' : 'think', `<p>${right} of ${asks.length} right. ${all ? 'This lesson is marked as done.' : 'Read "How it works" once more, then try again.'}</p><button type="button" class="btn" data-again>Try again</button>`);
        if (all) { party(); progress.pass(L.id); if (!progress.done(L.id)) { progress.toggle(L.id); mark(); } }
      });
      fill();
    },
    stage(box, b, tab) { box.querySelector('.mount').stage = b; (stages[tab] ||= []).push(box.querySelector('.mount')); },
    live(box, b, tab) { const m = box.querySelector('.live-mount'); m.live = b.data; (stages[tab] ||= []).push(m); },
    board(box, b, tab) { box.querySelector('.wb-mount').data = b.data; (stages[tab] ||= []).push(box.querySelector('.wb-mount')); },
    calc(box, b) {
      const root = box.querySelector('.calc'), v = Object.fromEntries(b.inputs.map(i => [i.id, i.value]));
      root.innerHTML = `<div>${b.inputs.map(i => `<label for="in-${i.id}">${esc(i.name)}<output id="out-${i.id}"></output><input type="range" id="in-${i.id}" min="${i.min}" max="${i.max}" step="${i.step}" value="${i.value}"></label>`).join('')}</div><div class="block"><div class="dots"></div><div class="facts"></div></div>`;
      const run = () => {
        b.inputs.forEach(i => { v[i.id] = +root.querySelector(`#in-${i.id}`).value; root.querySelector(`#out-${i.id}`).textContent = i.show(v[i.id]); });
        const r = b.work(v), n = Math.min(599, Math.round(r.ratio)), across = 40, rows = Math.ceil((n + 1) / across), hit = Math.floor(n / 2);
        root.querySelector('.dots').innerHTML = `<svg viewBox="0 0 ${across * 14} ${rows * 14}" role="img" aria-label="${esc(r.caption)}">${Array.from({ length: n + 1 }, (_, k) => `<circle${k === hit ? ' class="hit"' : ''} cx="${(k % across) * 14 + 7}" cy="${Math.floor(k / across) * 14 + 7}" r="${k === hit ? 6 : 3.4}" style="animation-delay:-${(k * 7 % 30) / 10}s"/>`).join('')}</svg><p>${esc(r.caption)}</p>`;
        root.querySelector('.facts').innerHTML = r.facts.map(([x, t]) => `<div><b>${esc(x)}</b><span>${esc(t)}</span></div>`).join('');
      };
      root.addEventListener('input', run); run();
    },
    api(box, b) {
      const nav = box.querySelector('nav'), out = box.querySelector('.detail');
      nav.innerHTML = b.items.map((e, n) => `<button type="button" data-n="${n}"><b class="${e.verb}">${e.verb}</b>${esc(e.path)}</button>`).join('');
      const open = n => {
        const e = b.items[n];
        nav.querySelectorAll('button').forEach((x, k) => x.setAttribute('aria-pressed', k === n));
        out.innerHTML = `<div><h3>${esc(e.title)}</h3><p class="lead">${esc(e.why)}</p></div><ol class="chain">${e.via.map(s => `<li>${esc(s)}</li>`).join('')}</ol><div class="two">${code('Request', e.ask)}${code('Response', e.get)}</div><ul class="rules">${e.rules.map(r => `<li>${esc(r)}</li>`).join('')}</ul>`;
      };
      nav.addEventListener('click', ev => { const x = ev.target.closest('button'); if (x) open(+x.dataset.n); });
      open(b.first || 0);
    },
    schema(box) {
      box.addEventListener('click', e => {
        const to = e.target.closest('[data-to]');
        if (!to) return;
        box.querySelectorAll('[data-table]').forEach(s => s.classList.toggle('lit', s.dataset.table === to.dataset.to));
        box.querySelector(`[data-table="${to.dataset.to}"]`).scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      });
    },
  };

  const asCode = c => c ? [{ type: 'code', name: c.title, text: c.text, out: c.out, js: JS.code }] : [];
  const more = ids => ids?.length ? [{ type: 'links', title: 'Goes well with', ids }] : [];
  const short = n => n >= 1e12 ? +(n / 1e12).toFixed(1) + ' trillion' : n >= 1e9 ? +(n / 1e9).toFixed(1) + ' billion' : n >= 1e6 ? +(n / 1e6).toFixed(1) + ' million' : n >= 10 ? Math.round(n).toLocaleString('en-US') : String(+n.toFixed(1));
  const bytes = b => b >= 1e15 ? +(b / 1e15).toFixed(1) + ' PB' : b >= 1e12 ? +(b / 1e12).toFixed(1) + ' TB' : b >= 1e9 ? +(b / 1e9).toFixed(1) + ' GB' : Math.round(b / 1e6) + ' MB';
  // The sliders on the Scope tab of a design problem
  const sizing = s => ({ type: 'calc', title: 'How big is it?', lead: 'Move the sliders. The starting values are assumptions for practice, not real company figures.', inputs: [
    { id: 'users', name: 'People using it per day', min: 1, max: 500, step: 1, value: s.users, show: v => v + ' million' },
    { id: 'writes', name: `${s.write} per person per day`, min: s.writes / 10, max: s.writes * 10, step: s.writes / 10, value: s.writes, show: v => String(+v.toFixed(3)) },
    { id: 'reads', name: `${s.read} for each of those`, min: 1, max: 500, step: 1, value: s.reads, show: v => String(v) },
    { id: 'size', name: `Size of one (${s.unit})`, min: s.size / 10, max: s.size * 10, step: s.size / 10, value: s.size, show: v => `${+v.toFixed(2)} ${s.unit}` },
    { id: 'peak', name: 'Busiest time compared to average', min: 1, max: 10, step: 1, value: 3, show: v => v + 'x' },
  ], work: v => {
    const w = v.users * 1e6 * v.writes, unit = { bytes: 1, KB: 1e3, MB: 1e6 }[s.unit];
    return { ratio: v.reads, caption: `The gold dot is one write (${s.write.toLowerCase()}). Every other dot is a read (${s.read.toLowerCase()}).`, facts: [
      [short(w / 86400 * v.peak) + ' / s', `writes at the busiest time. ${s.writeSays}`], [short(w * v.reads / 86400 * v.peak) + ' / s', `reads at the busiest time. ${s.readSays}`],
      [bytes(w * v.size * unit * 365), 'of new data in a year, before copies'], [bytes(w * v.reads * v.size * unit / 86400 * v.peak) + ' / s', 'going out at the busiest time'],
    ] };
  } });
  // Everything the whiteboard shows, from the parts a lesson already has
  const onBoard = l => {
    const find = type => l.tabs.flatMap(t => t.blocks).filter(b => b.type === type);
    return { ...l, ...(l.tabs ? {
      problem: find('stage')[1].title, hard: find('stage')[1], faults: find('stage').at(-1).flows, facts: find('facts')[0].items, apis: find('api')[0].items.slice(0, 6), tables: find('schema')[0].tables, pitch: find('pitch')[0].text,
      needs: find('cards')[0].items.map(i => [i.tag, i.title, i.text]), targets: find('table')[0].rows, options: find('table').find(t => t.pick != null).rows, tradeoffs: find('table').at(-1).rows,
    } : { faults: l.system.faults }) };
  };
  const wall = l => l.board ? [DONE('whiteboard', 'Whiteboard', 'The whole design on one board, as you would draw it', [{ type: 'board', title: 'The whole design on one board', lead: 'This is what you draw in the interview. Press "Draw it step by step" to see in which order, and what to say.', data: onBoard(l) }])] : [];
  const DONE = (id, name, line, list) => ({ id, name, line, blocks: list });

  const last = l => l.quiz ? [DONE('quiz', 'Quiz', 'Check that it stuck', [{ type: 'test', title: 'Quick quiz', items: l.quiz }, { type: 'keep', name: 'Remember this', items: l.remember }, ...more(l.more)])] : [];
  const grow = l => DONE('build', 'Build it up', 'Start with one server and add only what is needed', [{ type: 'how', title: 'Start small, then fix what breaks', lead: 'This is also a good order for the interview. Each step answers a problem in the step before.', items: l.how }]);
  const slips = l => l.oops ? [{ type: 'oops', title: 'Common mistakes', lead: 'What people often do, and what is better.', items: l.oops }] : [];
  const terms = l => l.words ? [{ type: 'words', title: 'Words to use', lead: 'These are the names interviewers know. Use them when you explain your design.', items: l.words }] : [];
  const layouts = {
    concepts: l => [DONE('start', 'Start here', '', [
      { type: 'story', title: 'Think of it like this', items: l.story, link: l.link },
      { type: 'plain', title: 'Why do we need it?', text: l.why },
      { type: 'stage', title: 'Watch it work', lead: 'It plays by itself. Press any box to read what it does.', ...l.stage },
      { type: 'words', title: 'New words', items: l.words }]),
      DONE('how', 'How it works', 'Step by step, with an example', [
      { type: 'how', title: 'Step by step', items: l.how },
      { type: 'sum', title: l.example[0], items: l.example[1] },
      ...asCode(l.code),
      { type: 'cards', title: 'Good to know', items: l.points }]),
      DONE('use', 'When to use it', '', [
      { type: 'cards', title: 'Where you meet it', items: l.real },
      { type: 'lists', title: 'Should I use it?', items: [['Use it when', l.use, 'good'], ['Watch out for', l.avoid, 'careful']] }]),
      DONE('interview', 'Interview', '', [
      { type: 'pitch', title: 'Say it like this', text: l.say },
      { type: 'oops', title: 'Common mistakes', lead: 'What people often say, and what is better.', items: l.oops },
      { type: 'questions', title: 'Follow-up questions', lead: 'Answer out loud before you open one.', items: l.questions }]),
      ...last(l)],
    lld: l => layouts.concepts(l),
    guides: l => [DONE('overview', l.title, '', [...l.blocks, ...(l.questions ? [{ type: 'questions', title: 'Check yourself', items: l.questions }] : []), ...more(l.more)])],
    code: l => [
      DONE('problem', 'Problem', '', [{ type: 'stage', title: 'Watch it work', lead: 'Press any box to read what it does.', ...l.stage }, { type: 'lists', title: 'What it must do', items: [['Requirements', l.needs, 'good'], ['Ask the interviewer', l.ask, 'careful']] }]),
      DONE('think', 'Think it through', '', [{ type: 'how', title: 'From the question to a design', items: l.how }]),
      DONE('classes', 'Classes', '', [{ type: 'classes', title: 'The classes', items: l.classes }, { type: 'cards', title: 'Why this shape', items: l.why }]),
      DONE('live', 'Live coding', '', [{ type: 'live', title: 'Let us write it together', lead: 'This is how it goes in an interview: say what you think, write a small piece, then the next one.', data: { ...l.live, js: JS.live, file: l.id + '.ts', out: l.code.out } }]),
      DONE('code', 'Code', '', [{ type: 'code', title: 'The full solution', lead: 'Read it in JavaScript or TypeScript. Both do the same and print the same.', name: l.id + '.ts', text: l.code.text, out: l.code.out, js: JS.code }, ...(l.also ? [{ type: 'code', title: l.also.title, lead: l.also.lead, name: l.also.name + '.ts', text: l.also.text, out: l.also.out, js: JS.also }] : [])]),
      DONE('interview', 'Interview', '', [...terms(l), ...slips(l), { type: 'questions', title: 'Follow-up questions', lead: 'Answer out loud before you open one.', items: l.questions }]),
      ...last(l)],
    design: l => l.tabs ? l.tabs.flatMap(t => t.id === 'overview' ? [t, ...wall(l)] : t.id === 'architecture' ? [grow(l), t] : t.id === 'interview' ? [{ ...t, blocks: [...t.blocks, ...terms(l), ...slips(l)] }] : [t]).concat(last(l)) : [
      DONE('overview', 'Overview', '', [{ type: 'stage', title: 'The hard part', lead: l.problem, ...l.hard, flows: l.hard.flows.slice(0, 1) }, { type: 'facts', items: l.facts }, { type: 'contents', title: 'What is in each tab' }]),
      ...wall(l),
      DONE('scope', 'Scope', 'What we build, the targets, and how big it gets', [{ type: 'cards', title: 'What we are building', items: l.needs }, { type: 'table', title: 'What "good" means here', head: ['Quality', 'Target', 'Why'], rows: l.targets }, sizing(l.size)]),
      grow(l),
      DONE('architecture', 'Architecture', 'Watch requests move through the system', [{ type: 'stage', traffic: true, title: 'Follow a request', lead: 'Requests keep coming, all at once. Pick one kind to follow it, or press a box to read what it does and why it is there.', ...l.system }, { type: 'cards', title: 'The ideas behind it', items: l.ideas }]),
      DONE('hard', 'Hard part', l.problem, [{ type: 'stage', title: l.problem, lead: 'Start with the problem, then see how each fix changes the ending.', ...l.hard }, { type: 'table', title: 'Which one to pick', head: ['Option', 'Good at', 'Costs you', 'Use it when'], rows: l.options, pick: l.pick ?? 0 }]),
      DONE('apis', 'APIs', 'Endpoints with requests, responses and rules', [{ type: 'api', title: 'The contract', items: l.apis }]),
      DONE('data', 'Data', 'Tables, and why each store was chosen', [{ type: 'schema', title: 'The tables', tables: l.tables }, { type: 'table', title: 'Which store and why', head: ['Store', 'Holds', 'Why this one'], rows: l.stores }]),
      DONE('failures', 'Failures', 'Break a part and see what people notice', [{ type: 'stage', title: 'Break something', ...l.system, flows: l.system.faults }]),
      DONE('interview', 'Interview', 'The pitch, the tradeoffs and follow-up questions', [{ type: 'pitch', title: 'The 30-second pitch', text: l.pitch }, { type: 'table', title: 'The tradeoffs to say out loud', head: ['We chose', 'Instead of', 'And we accept'], rows: l.tradeoffs }, { type: 'questions', title: 'Questions you will get', items: l.questions }, ...terms(l), ...slips(l)]),
      ...last(l)],
  };
  const tabs = layouts[me.track](L), many = tabs.length > 1;

  const planned = progress.left().find(j => j.id !== L.id); // what Puff has for today after this lesson
  const step = (id, word) => id ? `<a href="${url(id)}">${word}: ${esc(COURSE.items[id].title)}</a>` : '';
  document.body.append(
    siteBar('../../index.html', `<a href="../../index.html#${me.track}">${esc(COURSE.tracks[me.track].name)}</a>`, '<button type="button" id="done"></button>'),
    el(`<header class="top"><h1>${esc(L.title)}</h1><div class="talk">${puff()}<p class="bubble">${esc(L.idea)}</p></div></header>`));
  document.body.classList.add('c-' + me.track);
  if (many) document.body.append(el(`<nav class="tabs" role="tablist" aria-label="Sections">${tabs.map(t => `<a href="#${t.id}" role="tab" id="t-${t.id}" data-tab="${t.id}" aria-controls="tab-${t.id}">${esc(t.name)}</a>`).join('')}</nav>`));
  document.body.append(el('<main class="wrap"></main>'),
    ...(planned ? [el(`<p class="wrap then">Next in your plan for today: <a href="${url(planned.id)}${planned.kind === 'review' ? '#quiz' : ''}">${esc(COURSE.items[planned.id].title)}</a></p>`)] : []),
    el(`<nav class="around wrap" aria-label="Lessons">${step(order[here - 1], 'Before')}${step(order[here + 1], 'Next')}</nav>`),
    el(`<footer>Study material with example numbers. Not affiliated with any company named here, and not a description of their real systems. <a href="${COURSE.repo}/blob/main/content/${me.track}/${L.id}.js">Improve this page</a></footer>`));
  const main = document.querySelector('main');
  tabs.forEach((t, n) => {
    const panel = el(`<section id="tab-${t.id}" ${many ? `role="tabpanel" aria-labelledby="t-${t.id}" hidden` : ''} class="panel"></section>`), next = tabs[n + 1];
    t.blocks.forEach(b => {
      const box = el(`<div class="block">${head(b)}${blocks[b.type](b)}</div>`);
      panel.append(box);
      wake[b.type]?.(box, b, t.id);
    });
    if (next) panel.append(el(`<a class="btn main next" href="#${next.id}">Next: ${esc(next.name)} →</a>`));
    main.append(panel);
  });

  const done = document.getElementById('done');
  const mark = () => { const on = progress.done(L.id); done.textContent = on ? '✓ Done' : 'Mark as done'; done.setAttribute('aria-pressed', on); };
  done.addEventListener('click', () => { progress.toggle(L.id); mark(); });
  mark(); progress.open(L.id);

  document.addEventListener('click', async e => {
    const b = e.target.closest('.copy');
    if (!b) return;
    const word = b.textContent;
    try { await navigator.clipboard.writeText(b.dataset.text || [...b.closest('.code').querySelectorAll('pre')].find(p => p.offsetParent).textContent); b.textContent = 'Copied'; } catch { b.textContent = 'Select and copy'; }
    setTimeout(() => { b.textContent = word; }, 1500);
  });

  // A stage measures itself, so it is only built once its tab is on screen
  const wakeStages = (id, on) => on && (stages[id] || []).forEach(m => { m.player ||= m.live ? new LiveCode(m, m.live) : m.data ? new Whiteboard(m, m.data) : m.stage.traffic ? new Traffic(m, m.stage) : new Stage(m, m.stage); });
  if (!many) wakeStages(tabs[0].id, true);
  else {
    const links = [...document.querySelectorAll('[role="tab"]')], bar = document.querySelector('.tabs');
    const show = (name, scroll) => {
      if (!links.some(t => t.dataset.tab === name)) name = links[0].dataset.tab;
      links.forEach(t => {
        const on = t.dataset.tab === name;
        t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1;
        document.getElementById('tab-' + t.dataset.tab).hidden = !on;
        if (on && (t.offsetLeft < bar.scrollLeft || t.offsetLeft + t.offsetWidth > bar.scrollLeft + bar.clientWidth)) bar.scrollLeft = t.offsetLeft - 16;
        wakeStages(t.dataset.tab, on);
      });
      if (scroll) scrollTo(0, 0);
    };
    addEventListener('hashchange', () => show(location.hash.slice(1), true));
    bar.addEventListener('keydown', e => {
      const i = links.findIndex(t => t.getAttribute('aria-selected') === 'true');
      const j = e.key === 'ArrowRight' ? (i + 1) % links.length : e.key === 'ArrowLeft' ? (i - 1 + links.length) % links.length : -1;
      if (j < 0) return;
      e.preventDefault(); location.hash = links[j].dataset.tab; links[j].focus();
    });
    show(location.hash.slice(1), false);
  }
}
