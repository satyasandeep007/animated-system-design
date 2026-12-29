// The home page: the whole course at a glance, a tab for each track, a question bank and search.
{
  const { items, tracks, paths, order, repo, asked } = window.COURSE;
  const el = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const url = id => `${items[id].track}/${id}/index.html`;
  const idsOf = t => Object.values(tracks[t].groups).flat();
  const doneIn = ids => ids.filter(progress.done).length;
  const tick = id => progress.done(id) ? '<i class="tick" role="img" aria-label="Done">✓</i>' : '';
  const link = id => `<a href="${url(id)}">${esc(items[id].title)}${tick(id)}</a>`;
  const card = id => `<a class="card lesson c-${items[id].track}" href="${url(id)}">${items[id].mini ? thumb(items[id].mini) : ''}<h3>${esc(items[id].title)}${tick(id)}</h3><p>${esc(items[id].line)}</p></a>`;
  const bar = ids => `<div class="meter"><i style="--done:${doneIn(ids) / ids.length}"></i><span>${doneIn(ids)} of ${ids.length} done</span></div>`;

  const next = () => { const last = progress.last; return items[last] ? (progress.done(last) ? order.slice(order.indexOf(last)).find(id => !progress.done(id)) || order.find(id => !progress.done(id)) || last : last) : 'scaling'; };

  const path = p => {
    const at = p.ids.find(id => !progress.done(id));
    return `<section class="path"><h3>${esc(p.name)}</h3><p>${esc(p.line)}</p><ol>${p.ids.map((id, n) => `<li class="${progress.done(id) ? 'did' : id === at ? 'now' : ''}"><a href="${url(id)}" title="${esc(items[id].title)}" aria-label="${n + 1}: ${esc(items[id].title)}">${progress.done(id) ? '✓' : n + 1}</a></li>`).join('')}</ol>${at ? `<a class="btn" href="${url(at)}">${at === p.ids[0] ? 'Start' : 'Next'}: ${esc(items[at].title)}</a>` : '<strong>All done. Well done!</strong>'}</section>`;
  };
  const overview = () => `
    <div class="block"><div><h2>Pick a path</h2><p class="lead">Each number is one lesson. Go from left to right, and stop whenever you like.</p></div><div class="paths">${paths.map(path).join('')}</div></div>
    <div class="block"><div><h2>Or explore everything</h2></div><div class="syllabus">${Object.entries(tracks).map(([t, v]) => `<section class="t-${t} c-${t}"><div><h2><a href="#${t}">${esc(v.name)}</a></h2><p>${esc(v.line)}</p>${bar(idsOf(t))}</div><div class="groups">${Object.entries(v.groups).map(([g, ids]) => `<div><h3>${esc(g)}</h3>${ids.map(link).join('')}</div>`).join('')}</div></section>`).join('')}</div></div>
    <p><button type="button" class="copy" id="reset">Clear my progress and plan</button></p>`;
  const track = t => `<div class="c-${t}"><h2>${esc(tracks[t].name)}</h2><p class="lead">${esc(tracks[t].line)}</p>${bar(idsOf(t))}</div>${Object.entries(tracks[t].groups).map(([g, ids]) => `<div class="block"><h3 class="group">${esc(g)}</h3><div class="lessons">${ids.map(card).join('')}</div></div>`).join('')}`;

  const row = ([id, q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)} <a href="${url(id)}">${esc(items[id].title)}</a></p></details>`;
  let from = 'all', now = null;
  const pool = () => QUESTIONS.filter(([id]) => from === 'all' || items[id].track === from);
  const quiz = () => `
    <div><h2>Question bank</h2><p class="lead">Answer out loud first, then check. Questions you knew come up less often.</p></div>
    <div class="picks" role="group" aria-label="Which questions">${[['all', 'All'], ...Object.entries(tracks).map(([t, v]) => [t, v.name])].filter(([t]) => t === 'all' || QUESTIONS.some(([id]) => items[id].track === t)).map(([t, n]) => `<button type="button" data-from="${t}" aria-pressed="${from === t}">${esc(n)}</button>`).join('')}</div>
    <div class="quiz" aria-live="polite"></div>
    <div class="block"><h3 class="group">All ${pool().length} questions</h3><div>${pool().map(row).join('')}</div></div>`;
  const ask = () => {
    const all = pool(), fresh = all.filter(q => !progress.knew(q[1]) && q !== now), list = fresh.length ? fresh : all;
    now = list[Math.floor(Math.random() * list.length)];
    document.querySelector('.quiz').innerHTML = `<span>${esc(items[now[0]].title)}</span><h3>${esc(now[1])}</h3><p hidden>${esc(now[2])}</p><div><button type="button" class="go" data-quiz="show">Show answer</button></div><small>${all.filter(q => progress.knew(q[1])).length} of ${all.length} known</small>`;
  };

  const words = () => `<div><h2>Dictionary</h2><p class="lead">${WORDS.length} words from the course in plain language. Each one links to the lesson that explains it.</p></div><dl class="words">${WORDS.map(([id, w, m]) => `<div class="c-${items[id].track}"><dt>${esc(w)}</dt><dd>${esc(m)} <a href="${url(id)}">${esc(items[id].title)}</a></dd></div>`).join('')}</dl>`;

  const views = { overview: ['Everything', overview], plan: ['My plan', studyPlan.view], ...Object.fromEntries(Object.keys(tracks).map(t => [t, [tracks[t].name, () => track(t)]])), questions: ['Questions', quiz], words: ['Dictionary', words] };
  const start = next(), first = !items[progress.last];
  const finished = doneIn(order);
  const hello = () => studyPlan.hello() || `<div class="hello c-${items[start].track}"><div class="talk">${puff()}<p class="bubble">${first ? 'Hi! I am Puff. New here? Let us start with this one.' : finished ? `Welcome back! ${finished} of ${order.length} lessons done.` : 'Welcome back! Shall we go on?'}</p></div><a class="card lesson resume" href="${url(start)}">${items[start].mini ? thumb(items[start].mini) : ''}<strong>${first ? 'Start with' : 'Continue with'} ${esc(items[start].title)}</strong></a><a class="btn" href="#plan">Plan my study with Puff</a></div>`;
  document.body.append(siteBar('index.html', ''),
    el(`<header class="top home"><div><h1>Learn system design by watching it work</h1><p>${order.length} short lessons on high level and low level design. Each one starts with an everyday story, shows the idea in motion, and ends with a quiz. Free and open source.</p><label class="find"><span class="hide">Search</span><input type="search" placeholder="Search lessons and questions" autocomplete="off"></label></div>
      ${hello()}</header>`),
    el(`<nav class="tabs" role="tablist" aria-label="Course">${Object.entries(views).map(([k, [n]]) => `<a href="#${k}" role="tab" id="t-${k}" data-tab="${k}" aria-controls="view">${esc(n)}</a>`).join('')}</nav>`),
    el('<main class="wrap panel" id="view" role="tabpanel"></main>'),
    el(`<footer>Study material with example numbers. Not affiliated with any company named here. Made by <a href="https://www.satyasandeep.in">Satya Sandeep</a>. <a href="${repo}">Source on GitHub</a>. <a href="${repo}/blob/main/CONTRIBUTING.md">Add a lesson</a></footer>`));

  const view = document.getElementById('view'), find = document.querySelector('.find input'), links = [...document.querySelectorAll('[role="tab"]')], tabbar = document.querySelector('.tabs');
  const show = scroll => {
    document.body.classList.remove('finding');
    let name = location.hash.slice(1);
    if (!views[name]) name = 'overview';
    links.forEach(t => {
      const on = t.dataset.tab === name;
      t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1;
      if (on && (t.offsetLeft < tabbar.scrollLeft || t.offsetLeft + t.offsetWidth > tabbar.scrollLeft + tabbar.clientWidth)) tabbar.scrollLeft = t.offsetLeft - 16;
    });
    view.setAttribute('aria-labelledby', 't-' + name);
    view.innerHTML = views[name][1]();
    if (name === 'questions') ask();
    watchThumbs(view);
    if (scroll && scrollY > tabbar.offsetTop) scrollTo(0, tabbar.offsetTop);
  };
  const search = () => {
    const words = find.value.toLowerCase().split(/\s+/).filter(Boolean);
    document.body.classList.toggle('finding', words.length > 0);
    if (!words.length) return show(false);
    const fits = text => words.every(w => text.toLowerCase().includes(w));
    const lessons = order.filter(id => fits(`${items[id].title} ${items[id].line} ${items[id].group} ${tracks[items[id].track].name}`)), asks = QUESTIONS.filter(([id, q, a]) => fits(`${q} ${a} ${items[id].title}`)), terms = WORDS.filter(([, w]) => fits(w));
    view.innerHTML = (lessons.length ? `<div class="block"><h2>${lessons.length} ${lessons.length === 1 ? 'lesson' : 'lessons'}</h2><div class="lessons">${lessons.map(card).join('')}</div></div>` : '') +
      (terms.length ? `<div class="block"><h2>In the dictionary</h2><dl class="words">${terms.slice(0, 8).map(([id, w, m]) => `<div class="c-${items[id].track}"><dt>${esc(w)}</dt><dd>${esc(m)}</dd></div>`).join('')}</dl></div>` : '') +
      (asks.length ? `<div class="block"><h2>${asks.length} ${asks.length === 1 ? 'question' : 'questions'}</h2><div>${asks.slice(0, 40).map(row).join('')}</div></div>` : '') || '<p class="lead">Nothing found. Try a shorter word, such as "cache" or "lock".</p>';
    watchThumbs(view);
  };
  find.addEventListener('input', search);
  addEventListener('hashchange', () => { find.value = ''; show(true); });
  tabbar.addEventListener('click', e => { if (e.target.closest(`a[href="${location.hash || '#overview'}"]`) && find.value) { find.value = ''; show(true); } });
  tabbar.addEventListener('keydown', e => {
    const i = links.findIndex(t => t.getAttribute('aria-selected') === 'true'), j = e.key === 'ArrowRight' ? (i + 1) % links.length : e.key === 'ArrowLeft' ? (i - 1 + links.length) % links.length : -1;
    if (j < 0) return;
    e.preventDefault(); location.hash = links[j].dataset.tab; links[j].focus();
  });
  // Puff's questions and plan are drawn again after each answer. The button that was pressed keeps the focus
  let typed = '', wait = 0;
  const replan = (what, value) => {
    clearTimeout(wait);
    if (typed && value === undefined) studyPlan.press('date', typed); // a button was pressed right after a date
    typed = '';
    const saved = studyPlan.press(what, value);
    show(saved);
    const more = view.querySelector('.asks section:last-of-type');
    if (saved) { document.querySelector('.hello').replaceWith(el(hello())); watchThumbs(document.querySelector('.hello')); view.querySelector('h2').focus({ preventScroll: true }); scrollTo(0, tabbar.offsetTop); }
    else { view.querySelector(value === undefined ? `[data-plan="${what}"]` : '#day')?.focus({ preventScroll: true }); more?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
  };
  // While a date is typed the browser reports years such as 0002, so wait until the typing is over
  view.addEventListener('input', e => {
    if (e.target.id !== 'day') return;
    clearTimeout(wait);
    typed = e.target.value > '2000' ? e.target.value : '';
    if (typed) wait = setTimeout(() => replan('date', typed), 900);
  });
  document.querySelector('header.home').addEventListener('click', e => { if (e.target.closest('a[href="#plan"]')) setTimeout(() => tabbar.scrollIntoView({ behavior: 'smooth' })); });
  view.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.plan) return replan(b.dataset.plan);
    if (b.dataset.from) { from = b.dataset.from; show(false); }
    if (b.dataset.quiz === 'show') { const box = b.closest('.quiz'); box.querySelector('p').hidden = false; b.parentElement.innerHTML = '<button type="button" class="go" data-quiz="yes">I knew it</button><button type="button" data-quiz="no">Not yet</button>'; box.querySelector('button').focus(); }
    if (b.dataset.quiz === 'yes' || b.dataset.quiz === 'no') { progress.know(now[1], b.dataset.quiz === 'yes'); ask(); document.querySelector('.quiz button').focus({ preventScroll: true }); }
    if (b.id === 'reset') { if (b.dataset.sure) { progress.reset(); location.reload(); } else { b.dataset.sure = 1; b.textContent = 'Press again to clear it'; } }
  });
  // Coming back from a lesson with the browser's back button must show the new ticks
  addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
  watchThumbs(document.querySelector('header'));
  show(false);
}
