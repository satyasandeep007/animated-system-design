// Puff's study plan: a few questions, the plan day by day, and today's list on the home page. The rules are in planner.js.
{
  const { items } = window.COURSE, { add, sum, build, current, wanted } = window.planner;
  const now = progress.now(), state = () => ({ now, done: progress.done, weak: progress.weak });
  const day = date => new Date(date + 'T12:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
  const time = mins => mins < 60 ? `${mins} min` : `${Math.floor(mins / 60)} h${mins % 60 ? ` ${mins % 60} min` : ''}`;
  const url = j => `${items[j.id].track}/${j.id}/index.html${j.kind === 'review' ? '#quiz' : ''}`;

  const ASK = [
    ['goal', 'What are you preparing for?', [['hld', 'HLD interview'], ['lld', 'LLD interview'], ['both', 'Both']]],
    ['date', 'When is your interview?', [[add(now, 3), 'In 3 days'], [add(now, 7), 'In a week'], [add(now, 14), 'In 2 weeks'], [add(now, 30), 'In 30 days'], ['', 'No date yet']]],
    ['level', 'How well do you know this already?', [['new', 'It is new to me'], ['some', 'I know some of it'], ['strong', 'I only need to refresh']]],
    ['minutes', 'How much time do you have on a study day?', [[30, '30 minutes'], [60, '1 hour'], [120, '2 hours'], [180, '3 hours']]],
    ['days', 'On which days?', [['all', 'Every day'], ['week', 'Monday to Friday'], ['weekend', 'Weekends']]],
  ];
  let draft = null, wrong = ''; // the answers while they are being given, and what is wrong with the date
  const past = () => progress.plan?.date && progress.plan.date < now;

  const questions = () => {
    const answers = draft || {}, open = ASK.findIndex(([k]) => answers[k] === undefined), ready = open < 0;
    const trial = ready && build(answers, window.COURSE, state()), learn = ready && trial.days.flatMap(d => d.jobs).filter(j => j.kind === 'learn').length;
    return `<div class="talk">${puff(ready ? 'happy' : 'hi')}<p class="bubble">${ready ? `That gives us ${count(trial.days.length, 'study day')} for ${count(learn, 'lesson')}.${trial.extra.length ? ' There is no time for everything, so I picked what matters most.' : ''}` : 'Answer five short questions and I will plan each day for you.'}</p></div>
      <div class="asks">${ASK.slice(0, ready ? ASK.length : open + 1).map(([key, text, options]) => `<section><h3 id="q-${key}">${text}</h3>
        <div class="picks" role="group" aria-labelledby="q-${key}">${options.map(([v, name]) => `<button type="button" data-plan="${key}:${v}" aria-pressed="${answers[key] === v}">${name}</button>`).join('')}</div>
        ${key === 'date' ? `<label>Or pick the day <input type="date" id="day" min="${add(now, 1)}" value="${answers.date || ''}" aria-describedby="day-no"></label><p class="no" id="day-no" aria-live="polite" ${wrong ? '' : 'hidden'}>${wrong}</p>` : ''}</section>`).join('')}
        <div class="row">${ready ? '<button type="button" class="btn main" data-plan="save">Make my plan</button>' : ''}${progress.plan && !past() ? '<button type="button" class="btn" data-plan="keep">Keep my old plan</button>' : ''}</div></div>`;
  };

  // The plan as it stands now. Today's list is saved the first time it is made
  const read = () => {
    const p = current(progress.plan, window.COURSE, { ...state(), saved: progress.today });
    if (p.today !== progress.today) progress.today = p.today;
    const open = p.today.jobs.filter(j => !p.finished(j)), more = p.later.flatMap(d => d.jobs)[0];
    return { ...p, open, more, left: p.daysLeft === null ? '' : p.daysLeft === 1 ? 'Your interview is tomorrow.' : `${p.daysLeft} days to go.` };
  };
  const say = p => {
    const all = p.today.jobs.length, did = all - p.open.length;
    if (p.daysLeft === 0) return ['happy', 'Today is the day! Read the cheat sheet once, breathe, and think out loud. You can do this.'];
    if (!p.open.length && !p.more) return ['happy', `You finished the whole plan. Well done! ${p.left}`];
    if (!all) return ['hi', `Today is a free day. We go on ${day(p.later[0].date)}. ${p.left}`];
    if (!p.open.length) return ['happy', `Done for today! ${p.left}${p.daysLeft === 1 ? ' Sleep well.' : ' Rest, or do one more.'}`];
    if (did) return ['hi', `${did} of ${all} done today. Keep going!`];
    if (p.today.missed) return ['hi', `Welcome back! ${count(p.today.missed, 'open lesson')} moved to today, and the rest is planned again. ${p.left}`];
    return ['hi', `${p.left} Here is what we do today.`.trim()];
  };
  const list = (jobs, finished = () => false) => `<ol class="jobs">${jobs.map(j => `<li class="c-${items[j.id].track}${finished(j) ? ' did' : ''}"><a href="${url(j)}"><i aria-hidden="true">${finished(j) ? '✓' : ''}</i><b>${esc(items[j.id].title)}${finished(j) ? '<span class="hide"> done</span>' : ''}${j.kind === 'review' ? '<small>Quiz again, you missed one last time</small>' : ''}</b><span>${time(j.mins)}</span></a></li>`).join('')}</ol>`;
  const talk = p => { const [mood, text] = say(p); return `<div class="talk">${puff(mood)}<p class="bubble">${text}</p></div>`; };
  const go = p => p.daysLeft === 0 ? '<a class="btn main" href="guides/cheat-sheet/index.html">Open the cheat sheet</a>' : p.open[0] ? `<a class="btn main" href="${url(p.open[0])}">${p.open.length < p.today.jobs.length ? 'Next' : 'Start'}: ${esc(items[p.open[0].id].title)}</a>` : p.more ? `<a class="btn" href="${url(p.more)}">${p.today.jobs.length ? 'One more' : 'Start early'}: ${esc(items[p.more.id].title)}</a>` : '<a class="btn main" href="#questions">Practise with the questions</a>';
  const heading = p => `Today, ${day(now)}${p.today.jobs.length ? ` <small>about ${time(sum(p.today.jobs))}</small>` : ''}`;

  const days = list_ => `<ol class="days">${list_.map(d => `<li><h4>${day(d.date)} <small>about ${time(sum(d.jobs))}</small></h4>${list(d.jobs)}</li>`).join('')}</ol>`;
  const plan = () => {
    const p = read(), { goal, date } = progress.plan, ids = wanted(progress.plan, window.COURSE).map(w => w.id), done = ids.filter(progress.done).length;
    const total = done + [...p.open, ...p.later.flatMap(d => d.jobs)].filter(j => j.kind === 'learn').length, soon = p.later.slice(0, 6), rest = p.later.slice(6);
    return `${talk(p)}
      <div class="block"><div><h2 tabindex="-1">${{ hld: 'HLD interview', lld: 'LLD interview', both: 'HLD and LLD interview' }[goal]}${date ? ` on ${day(date)}` : ''}</h2>${total ? `<div class="meter"><i style="--done:${done / total}"></i><span>${done} of ${total} lessons done</span></div>` : ''}</div>
        <div class="row"><button type="button" class="btn" data-plan="change">Change my answers</button></div></div>
      <div class="block"><h2>${heading(p)}</h2>${p.today.jobs.length ? list(p.today.jobs, p.finished) : ''}<div class="row">${go(p)}</div></div>
      ${soon.length ? `<div class="block"><div><h2>Coming up</h2><p class="lead">If you miss a day, I plan the rest again. A lesson with a wrong quiz answer comes back the next day.</p></div>${days(soon)}${rest.length ? `<details><summary>Show the other ${count(rest.length, 'day')}</summary>${days(rest)}</details>` : ''}</div>` : ''}
      ${p.extra.length ? `<div class="block"><details><summary>${count(p.extra.length, 'lesson')} did not fit</summary><p>They matter less for this interview. Open one when you have a free hour.</p>${list(p.extra.map(id => ({ id, kind: 'learn', mins: 0 }))).replace(/<span>0 min<\/span>/g, '')}</details></div>` : ''}`;
  };

  window.studyPlan = {
    view: () => `<div class="plan panel c-concepts" style="padding:0">${draft || !progress.plan || past() ? `${past() && !draft ? '<h2 tabindex="-1">How did it go? Let us plan what comes next.</h2>' : '<h2 tabindex="-1">Your study plan</h2>'}${questions()}` : plan()}</div>`,
    // The box at the top of the home page. Nothing when there is no plan yet
    hello() {
      if (!progress.plan || past()) return '';
      const p = read();
      return `<div class="hello c-concepts">${talk(p)}<div class="card today"><h2>${heading(p)}</h2>${p.today.jobs.length ? list(p.today.jobs, p.finished) : ''}<div class="row">${go(p)}<a href="#plan">See my plan</a></div></div></div>`;
    },
    // A button of the plan was pressed, or a date was picked. Says whether a finished plan is on screen again
    press(what, value) {
      const [key, picked] = what.split(':');
      wrong = '';
      if (key === 'change') draft = { ...progress.plan };
      else if (key === 'keep') draft = null;
      else if (key === 'save') { progress.plan = draft; draft = null; }
      else {
        const answer = value ?? picked;
        if (value !== undefined && !(answer > now)) { wrong = 'Pick a day after today.'; draft = { ...draft }; delete draft.date; } else draft = { ...draft, [key]: key === 'minutes' ? +answer : answer };
      }
      return !draft;
    },
  };
}
