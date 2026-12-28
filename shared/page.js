// Builds the whole page from window.CASE: masthead, tabs and every block inside them.
{
  const C = window.CASE, el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const head = b => b.title ? `<div><h2>${esc(b.title)}</h2>${b.lead ? `<p class="lead">${esc(b.lead)}</p>` : ''}</div>` : '';
  const code = (title, text) => `<div class="code"><div><h3>${esc(title)}</h3><button type="button" class="copy">Copy</button></div><pre>${esc(text)}</pre></div>`;
  const stages = {};

  const blocks = {
    hero: b => `<div class="hero"><img src="${b.src}" alt="${esc(b.alt)}" width="1200" height="500"></div>`,
    facts: b => `<div class="facts">${b.items.map(([n, t]) => `<div><b>${esc(n)}</b><span>${esc(t)}</span></div>`).join('')}</div>`,
    contents: () => `<div class="cards">${C.tabs.slice(1).map(t => `<a class="card" href="#${t.id}"><h3>${esc(t.name)}</h3><p>${esc(t.line)}</p></a>`).join('')}</div>`,
    cards: b => `<div class="cards">${b.items.map(i => `<div class="card">${i.tag ? `<span class="tag">${esc(i.tag)}</span>` : ''}<h3>${esc(i.title)}</h3><p>${esc(i.text)}</p></div>`).join('')}</div>`,
    table: b => `<div class="scroll"><table class="stack"><thead><tr>${b.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${b.rows.map((r, n) => `<tr${b.pick === n ? ' class="pickme"' : ''}>${r.map((c, k) => `<td data-l="${esc(b.head[k])}">${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
    stage: () => '<div class="mount"></div>',
    calc: () => '<div class="calc"></div>',
    api: () => '<div class="api"><nav aria-label="Endpoints"></nav><div class="detail" aria-live="polite"></div></div>',
    schema: b => `<div class="schema">${b.tables.map(t => `<section data-table="${t.name}"><h3>${t.name}</h3><ul>${t.cols.map(([n, type, k]) => `<li>${n}<span>${k === 'PK' ? '<b>key</b> ' : k ? `<button type="button" data-to="${k}">${k}</button> ` : ''}${type}</span></li>`).join('')}</ul>${t.note ? `<p>${esc(t.note)}</p>` : ''}</section>`).join('')}</div>`,
    questions: b => `<div>${b.items.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div>`,
    clock: b => `<div class="clock">${b.items.map(([m, t, d]) => `<div style="--m:${m}"><b>${esc(t)}</b><span>${m} min. ${esc(d)}</span></div>`).join('')}</div>`,
    pitch: b => `<blockquote>${esc(b.text)}</blockquote><button type="button" class="copy" style="justify-self:start" data-text="${esc(b.text)}">Copy the pitch</button>`,
  };

  // Blocks that need script once they are on the page
  const wake = {
    stage(box, b, tab) { box.querySelector('.mount').stage = b; (stages[tab] ||= []).push(box.querySelector('.mount')); },
    calc(box, b) {
      const root = box.querySelector('.calc'), v = Object.fromEntries(b.inputs.map(i => [i.id, i.value]));
      root.innerHTML = `<div>${b.inputs.map(i => `<label for="in-${i.id}">${esc(i.name)}<output id="out-${i.id}"></output><input type="range" id="in-${i.id}" min="${i.min}" max="${i.max}" step="${i.step}" value="${i.value}"></label>`).join('')}</div><div class="block"><div class="dots"></div><div class="facts"></div></div>`;
      const run = () => {
        b.inputs.forEach(i => { v[i.id] = +root.querySelector(`#in-${i.id}`).value; root.querySelector(`#out-${i.id}`).textContent = i.show(v[i.id]); });
        const r = b.work(v), n = Math.min(599, r.ratio), across = 40, rows = Math.ceil((n + 1) / across), hit = Math.floor(n / 2);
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

  document.title = C.title;
  document.body.append(
    el(`<header class="top"><a href="${C.home}">System design, animated</a><h1>${esc(C.name)}</h1><p>${esc(C.idea)}</p></header>`),
    el(`<nav class="tabs" role="tablist" aria-label="Sections">${C.tabs.map(t => `<a href="#${t.id}" role="tab" id="t-${t.id}" data-tab="${t.id}" aria-controls="tab-${t.id}">${esc(t.name)}</a>`).join('')}</nav>`),
    el('<main class="wrap"></main>'),
    el(`<footer>${esc(C.foot)} <a href="${C.source}">Source on GitHub</a></footer>`));
  const main = document.querySelector('main');
  C.tabs.forEach((t, n) => {
    const panel = el(`<section id="tab-${t.id}" role="tabpanel" aria-labelledby="t-${t.id}" hidden></section>`), next = C.tabs[n + 1];
    t.blocks.forEach(b => {
      const box = el(`<div class="block">${head(b)}${blocks[b.type](b)}</div>`);
      panel.append(box);
      wake[b.type]?.(box, b, t.id);
    });
    if (next) panel.append(el(`<a class="next" href="#${next.id}">Next: ${esc(next.name)} →</a>`));
    main.append(panel);
  });

  document.addEventListener('click', async e => {
    const b = e.target.closest('.copy');
    if (!b) return;
    const word = b.textContent;
    try { await navigator.clipboard.writeText(b.dataset.text || b.closest('.code').querySelector('pre').textContent); b.textContent = 'Copied'; } catch { b.textContent = 'Select and copy'; }
    setTimeout(() => { b.textContent = word; }, 1500);
  });

  const tabs = [...document.querySelectorAll('[role="tab"]')], bar = document.querySelector('.tabs');
  const show = (name, scroll) => {
    if (!tabs.some(t => t.dataset.tab === name)) name = tabs[0].dataset.tab;
    tabs.forEach(t => {
      const on = t.dataset.tab === name;
      t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1;
      document.getElementById('tab-' + t.dataset.tab).hidden = !on;
      if (on && (t.offsetLeft < bar.scrollLeft || t.offsetLeft + t.offsetWidth > bar.scrollLeft + bar.clientWidth)) bar.scrollLeft = t.offsetLeft - 16;
      // A stage measures itself, so it is only built once its tab is on screen
      (stages[t.dataset.tab] || []).forEach((m, k) => {
        if (!on) return m.player?.hide();
        m.player ||= new Stage(m, m.stage);
        if (k === 0) m.player.show();
      });
    });
    if (scroll) scrollTo(0, 0);
  };
  addEventListener('hashchange', () => show(location.hash.slice(1), true));
  bar.addEventListener('keydown', e => {
    const i = tabs.findIndex(t => t.getAttribute('aria-selected') === 'true');
    const j = e.key === 'ArrowRight' ? (i + 1) % tabs.length : e.key === 'ArrowLeft' ? (i - 1 + tabs.length) % tabs.length : -1;
    if (j < 0) return;
    e.preventDefault(); location.hash = tabs[j].dataset.tab; tabs[j].focus();
  });
  show(location.hash.slice(1), false);
}
