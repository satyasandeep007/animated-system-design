// The home page: the whole course at a glance, a tab for each track, a question bank and search.
{
  const { items, tracks, paths, order, repo, asked } = window.COURSE;
  const el = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const url = id => `${items[id].track}/${id}/index.html`;
  const idsOf = t => Object.values(tracks[t].groups).flat();
  const doneIn = ids => ids.filter(progress.done).length;
  const tick = id => progress.done(id) ? '<i class="tick" role="img" aria-label="Done">✓</i>' : '';
  const link = id => `<a href="${url(id)}">${esc(items[id].title)}${tick(id)}</a>`;
  const card = id => `<a class="card lesson" href="${url(id)}">${items[id].mini ? thumb(items[id].mini) : ''}<h3>${esc(items[id].title)}${tick(id)}</h3><p>${esc(items[id].line)}</p></a>`;
  const bar = ids => `<div class="meter"><i style="--done:${doneIn(ids) / ids.length}"></i><span>${doneIn(ids)} of ${ids.length} done</span></div>`;

  const next = () => { const last = progress.last; return items[last] ? (progress.done(last) ? order.slice(order.indexOf(last)).find(id => !progress.done(id)) || order.find(id => !progress.done(id)) || last : last) : 'scaling'; };

  const overview = () => `
    <div class="syllabus">${Object.entries(tracks).map(([t, v]) => `<section class="t-${t}"><div><h2><a href="#${t}">${esc(v.name)}</a></h2><p>${esc(v.line)}</p>${bar(idsOf(t))}</div><div class="groups">${Object.entries(v.groups).map(([g, ids]) => `<div><h3>${esc(g)}</h3>${ids.map(link).join('')}</div>`).join('')}</div></section>`).join('')}</div>
    <div class="block"><div><h2>Not sure where to start?</h2><p class="lead">Pick a path and follow it in order.</p></div><div class="paths">${paths.map(p => `<section><h3>${esc(p.name)}</h3><p>${esc(p.line)}</p>${bar(p.ids)}<ol>${p.ids.map(id => `<li>${link(id)}</li>`).join('')}</ol></section>`).join('')}</div></div>
    <p><button type="button" class="copy" id="reset">Clear my progress</button></p>`;
  const track = t => `<div><h2>${esc(tracks[t].name)}</h2><p class="lead">${esc(tracks[t].line)}</p>${bar(idsOf(t))}</div>${Object.entries(tracks[t].groups).map(([g, ids]) => `<div class="block"><h3 class="group">${esc(g)}</h3><div class="lessons">${ids.map(card).join('')}</div></div>`).join('')}`;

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

  const views = { overview: ['Everything', overview], ...Object.fromEntries(Object.keys(tracks).map(t => [t, [tracks[t].name, () => track(t)]])), questions: ['Questions', quiz] };
  const start = next(), first = !items[progress.last];
  document.body.append(
    el(`<header class="top home"><div><h1>System design course</h1><p>Free and open source. ${order.length} lessons you can watch, from load balancers to class design, with ${asked} interview questions.</p><label class="find"><span>Search</span><input type="search" placeholder="Search lessons and questions" autocomplete="off"></label></div>
      <a class="card lesson resume" href="${url(start)}">${items[start].mini ? thumb(items[start].mini) : ''}<strong>${first ? 'Start with' : 'Continue with'} ${esc(items[start].title)} →</strong></a></header>`),
    el(`<nav class="tabs" role="tablist" aria-label="Course">${Object.entries(views).map(([k, [n]]) => `<a href="#${k}" role="tab" id="t-${k}" data-tab="${k}" aria-controls="view">${esc(n)}</a>`).join('')}</nav>`),
    el('<main class="wrap panel" id="view" role="tabpanel"></main>'),
    el(`<footer>Study material with example numbers. Not affiliated with any company named here. Made by <a href="https://www.satyasandeep.in">Satya Sandeep</a>. <a href="${repo}">Source on GitHub</a>. <a href="${repo}/blob/main/CONTRIBUTING.md">Add a lesson</a></footer>`));

  const view = document.getElementById('view'), find = document.querySelector('.find input'), links = [...document.querySelectorAll('[role="tab"]')], tabbar = document.querySelector('.tabs');
  const show = scroll => {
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
    if (!words.length) return show(false);
    const fits = text => words.every(w => text.toLowerCase().includes(w));
    const lessons = order.filter(id => fits(`${items[id].title} ${items[id].line} ${items[id].group} ${tracks[items[id].track].name}`)), asks = QUESTIONS.filter(([id, q, a]) => fits(`${q} ${a} ${items[id].title}`));
    view.innerHTML = (lessons.length ? `<div class="block"><h2>${lessons.length} ${lessons.length === 1 ? 'lesson' : 'lessons'}</h2><div class="lessons">${lessons.map(card).join('')}</div></div>` : '') +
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
  view.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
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
