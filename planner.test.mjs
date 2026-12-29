// Tries out Puff's planning rules. Run: node --test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import './shared/planner.js';

const window = {};
runInNewContext(readFileSync('content/catalog.js', 'utf8'), { window });
const course = JSON.parse(JSON.stringify(window.COURSE)), { build, current, add, sum } = globalThis.planner;
const now = '2026-12-29'; // a Tuesday
const setup = { goal: 'hld', date: add(now, 14), level: 'some', minutes: 60, days: 'all' };
const none = () => false, idsOf = plan => plan.days.flatMap(d => d.jobs.map(j => j.id));
const tier = (list, id) => course.study[list].find(x => x[0] === id)[1];

test('every plan fits before the interview, whatever the answers', () => {
  let tried = 0;
  for (const goal of ['hld', 'lld', 'both']) for (const level of ['new', 'some', 'strong']) for (const minutes of [30, 60, 120, 180]) for (const days of ['all', 'week', 'weekend']) for (const n of [1, 2, 3, 7, 14, 30, 90, 0]) {
    const s = { goal, level, minutes, days, date: n ? add(now, n) : '' }, plan = build(s, course, { now, done: none }), ids = idsOf(plan);
    assert.equal(new Set(ids).size, ids.length, 'no lesson twice');
    assert.ok(ids.length, JSON.stringify(s));
    for (const d of plan.days) {
      assert.ok(d.date >= now && (!n || d.date < s.date), 'only days before the interview');
      assert.ok(sum(d.jobs) <= minutes * 1.1 || d.jobs.length <= 3, `${JSON.stringify(s)} ${d.date} has ${sum(d.jobs)} minutes`);
    }
    assert.equal(ids.length + plan.extra.length, new Set((goal === 'both' ? [...course.study.hld, ...course.study.lld] : course.study[goal]).map(x => x[0])).size, 'nothing is lost');
    tried++;
  }
  assert.equal(tried, 864);
});

test('short plans keep the musts and leave out the rest', () => {
  const plan = build(setup, course, { now, done: none });
  const musts = course.study.hld.filter(x => x[1] === 1).map(x => x[0]);
  assert.deepEqual(musts.filter(id => !idsOf(plan).includes(id)), []);
  assert.ok(plan.extra.every(id => tier('hld', id) > 1));
});

test('the day before the interview is a trial run and the cheat sheet', () => {
  const last = build(setup, course, { now, done: none }).days.at(-1);
  assert.equal(last.date, add(setup.date, -1));
  assert.deepEqual(last.jobs.map(j => j.id), ['mock-interview', 'cheat-sheet']);
});

test('even a short plan has a real problem in it', () => {
  for (const [goal, tracks] of [['hld', ['design']], ['lld', ['code']], ['both', ['design', 'code']]]) {
    const ids = idsOf(build({ ...setup, goal, level: 'new', date: add(now, 4) }, course, { now, done: none }));
    for (const t of tracks) assert.ok(ids.some(id => course.items[id].track === t), `${goal} has no ${t}`);
  }
});

test('weekdays only means no weekend, unless that is all there is', () => {
  const days = build({ ...setup, days: 'week' }, course, { now, done: none }).days.map(d => new Date(d.date).getUTCDay());
  assert.ok(days.every(d => d > 0 && d < 6));
  const saturday = '2027-01-02';
  assert.equal(build({ ...setup, days: 'week', date: add(saturday, 2) }, course, { now: saturday, done: none }).days.length, 2);
});

test('beginners get the basics, and people who know them do not', () => {
  const week = { ...setup, date: add(now, 7) };
  assert.ok(idsOf(build({ ...week, level: 'new' }, course, { now, done: none })).includes('web-request'));
  assert.ok(!idsOf(build({ ...week, level: 'strong' }, course, { now, done: none })).includes('web-request'));
});

test('finished lessons are never planned again', () => {
  assert.ok(!idsOf(build(setup, course, { now, done: id => id === 'scaling' })).includes('scaling'));
});

test('without a date everything is planned, at the chosen pace', () => {
  const plan = build({ ...setup, date: '' }, course, { now, done: none });
  assert.equal(idsOf(plan).length, course.study.hld.length);
  assert.equal(idsOf(plan).at(-1), 'cheat-sheet');
});

test('today stays the same while you work through it', () => {
  const a = current(setup, course, { now, done: none }), done = new Set([a.today.jobs[0].id]);
  const b = current(setup, course, { now, done: id => done.has(id), saved: a.today });
  assert.deepEqual(b.today, a.today);
  assert.ok(b.finished(b.today.jobs[0]) && !b.finished(b.today.jobs[1]));
  const later = b.later.flatMap(d => d.jobs.map(j => j.id));
  assert.ok(!a.today.jobs.some(j => later.includes(j.id)), 'nothing from today is planned twice');
});

test('after missed days the open lessons come first and it still fits', () => {
  const a = current(setup, course, { now, done: none }), then = add(now, 5);
  const b = current(setup, course, { now: then, done: none, saved: a.today });
  assert.equal(b.today.jobs[0].id, a.today.jobs[0].id);
  assert.ok(b.today.missed > 0);
  assert.ok(b.later.every(d => d.date < setup.date));
  assert.ok(b.extra.length > a.extra.length);
});

test('a wrong quiz answer brings the lesson back the next day, until it goes well', () => {
  const done = id => id === 'caching', same = current(setup, course, { now, done, weak: { caching: now } });
  assert.ok(!same.today.jobs.some(j => j.id === 'caching'));
  assert.deepEqual(same.later[0].jobs[0], { id: 'caching', kind: 'review', mins: 5 });
  const next = add(now, 1), b = current(setup, course, { now: next, done, weak: { caching: now } });
  assert.equal(b.today.jobs[0].kind, 'review');
  assert.ok(!b.finished(b.today.jobs[0]));
  assert.ok(!b.later.some(d => d.jobs.some(j => j.id === 'caching')), 'not planned twice');
  assert.ok(current(setup, course, { now: next, done, weak: {}, saved: b.today }).finished(b.today.jobs[0]));
});

test('a lesson learned today with a wrong answer is on the list for tomorrow', () => {
  const a = current(setup, course, { now, done: none }), id = a.today.jobs[1].id;
  const b = current(setup, course, { now, done: x => x === id, weak: { [id]: now }, saved: a.today });
  assert.deepEqual(b.later[0].jobs[0], { id, kind: 'review', mins: 5 });
});

test('a rest day has no work, and the interview day has none either', () => {
  const saturday = '2027-01-02', rest = current({ ...setup, days: 'week' }, course, { now: saturday, done: none });
  assert.deepEqual(rest.today.jobs, []);
  assert.equal(rest.later[0].date, '2027-01-04');
  const day = current(setup, course, { now: setup.date, done: none });
  assert.equal(day.daysLeft, 0);
  assert.deepEqual([day.today.jobs, day.later], [[], []]);
});
