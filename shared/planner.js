// The rules behind Puff's study plan. No page and no storage in here, so planner.test.mjs can try them out.
// Dates are plain text such as "2027-01-09".
{
  const DAY = 864e5, REVIEW = 5, REVIEWS_A_DAY = 3;
  const add = (date, n) => new Date(Date.parse(date) + n * DAY).toISOString().slice(0, 10);
  const between = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);
  const studyDay = { all: () => true, week: d => d > 0 && d < 6, weekend: d => d === 0 || d === 6 };
  const PROBLEM = { new: 60, some: 45, strong: 45 }, IDEA = { new: 25, some: 20, strong: 10 };
  const sum = jobs => jobs.reduce((n, j) => n + j.mins, 0);

  const minutes = (item, level) => item.track === 'guides' ? 15 : item.track === 'design' || item.track === 'code' ? PROBLEM[level] : IDEA[level];

  // Every lesson for this goal in learning order, with how much it matters. For "both", the two lists are woven together
  const wanted = ({ goal, level }, { study, items }) => {
    const lists = goal === 'both' ? [study.hld, study.lld] : [study[goal]], seen = new Set();
    return lists.flatMap(list => list.map(([id, tier], n) => ({ id, tier, at: n / list.length }))).sort((a, b) => a.at - b.at)
      .filter(({ id }) => !seen.has(id) && seen.add(id))
      .map(({ id, tier }) => {
        const basic = study.basics.includes(id), problem = ['design', 'code'].includes(items[id].track);
        return { id, tier: basic && level === 'new' ? 1 : basic && level === 'strong' ? 4 : problem && level === 'strong' ? Math.max(1, tier - 1) : tier };
      });
  };

  const daysUntil = (from, until, days) => {
    const all = Array.from({ length: Math.max(0, between(from, until)) }, (_, n) => add(from, n));
    const free = all.filter(d => studyDay[days](new Date(d).getUTCDay()));
    return free.length ? free : all; // an interview on Monday still needs the weekend
  };

  // Fills one day after the other. A day may go a little over, and a long lesson may have a day of its own.
  // "first" is what a day starts with, and "end" is kept for the last day, which is a lighter one
  const fill = (jobs, dates, budget, first, end = []) => {
    const out = [];
    let left = [...jobs];
    for (let n = 0; dates ? n < dates.length : left.length || first(n).length; n++) {
      const day = [...first(n)], last = dates && n === dates.length - 1 ? end : [], light = last.length && n > 0;
      while (left.length && (!light && !day.some(j => j.kind === 'learn') || sum(day) + sum(last) + left[0].mins <= budget * (light ? .75 : 1.1))) day.push(left.shift());
      out.push([...day, ...last]);
    }
    return { out, left };
  };

  // setup: { goal: hld | lld | both, date or '', level: new | some | strong, minutes, days: all | week | weekend }
  // course: { items, study }, state: { now, done(id), weak: { id: date }, skip: [lessons on today's list], again: [quizzes still open today] }
  const build = (setup, course, { now, done, weak = {}, skip = [], again = [], from = now }) => {
    const job = id => ({ id, kind: 'learn', mins: minutes(course.items[id], setup.level) });
    const open = wanted(setup, course).filter(({ id }) => !done(id) && !skip.includes(id));
    // A lesson with a wrong quiz answer comes back on a later day
    const back = Object.keys(weak).filter(id => course.items[id] && done(id) && weak[id] < from && !again.includes(id)).map(id => ({ id, kind: 'review', mins: REVIEW }));
    const reviews = n => back.slice(n * REVIEWS_A_DAY, (n + 1) * REVIEWS_A_DAY);

    if (!setup.date) {
      const { out } = fill(open.map(o => job(o.id)), null, setup.minutes, reviews), days = [];
      for (let date = from, n = 0; n < out.length; date = add(date, 1)) if (studyDay[setup.days](new Date(date).getUTCDay())) days.push({ date, jobs: out[n++] });
      return { days, extra: [] };
    }

    const dates = daysUntil(from, setup.date, setup.days);
    if (!dates.length) return { days: [], extra: open.map(o => o.id) };
    const end = open.filter(o => course.study.last.includes(o.id)).map(o => job(o.id));
    let chosen = open.filter(o => !course.study.last.includes(o.id));
    const pack = () => fill(chosen.map(o => job(o.id)), dates, setup.minutes, reviews, end);
    // Too much for the days left? Leave out what matters least, the latest in the list first.
    // The first real problem of each kind stays as long as anything else can go
    const track = o => course.items[o.id].track, keep = ['design', 'code'].map(t => dates.length > 1 && chosen.find(o => track(o) === t && o.tier === 1));
    let plan = pack();
    while (plan.left.length) {
      const free = chosen.filter(o => !keep.includes(o)), from = free.length ? free : chosen, least = Math.max(...from.map(o => o.tier)), out = from.findLast(o => o.tier === least);
      chosen = chosen.filter(o => o !== out);
      plan = pack();
    }
    const kept = new Set(plan.out.flat().map(j => j.id));
    return { days: dates.map((date, n) => ({ date, jobs: plan.out[n] })).filter(d => d.jobs.length), extra: open.filter(o => !kept.has(o.id)).map(o => o.id) };
  };

  // Today's list is made once a day and then stays, so finishing a lesson never adds another one.
  // Everything after today is worked out again each time, so missed days sort themselves out.
  const current = (setup, course, { now, done, weak = {}, saved }) => {
    const key = JSON.stringify(setup), state = { now, done, weak };
    const finished = j => j.kind === 'review' ? !weak[j.id] || weak[j.id] >= now : done(j.id);
    let today = saved;
    if (saved?.date !== now || saved.key !== key) {
      const first = build(setup, course, state).days[0], jobs = first?.date === now ? first.jobs : [];
      const missed = saved && saved.date < now && saved.key === key ? saved.jobs.filter(j => j.kind === 'learn' && !done(j.id) && jobs.some(x => x.id === j.id)).length : 0;
      today = { date: now, key, jobs, missed };
    }
    const rest = build(setup, course, { ...state, from: add(now, 1), skip: today.jobs.filter(j => j.kind === 'learn').map(j => j.id), again: today.jobs.filter(j => j.kind === 'review' && !finished(j)).map(j => j.id) });
    return { today, finished, later: rest.days, extra: rest.extra, daysLeft: setup.date ? between(now, setup.date) : null };
  };

  globalThis.planner = { add, between, build, current, sum, wanted };
}
