// What this visitor has finished, got wrong and planned. Kept in their own browser and nowhere else.
{
  const KEY = 'system-design-course';
  const empty = () => ({ done: {}, knew: {}, weak: {}, last: '', plan: null, today: null });
  const now = () => { const d = new Date(), two = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`; };
  let data = empty();
  try { data = { ...data, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { /* storage may be blocked */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* the page still works */ } };
  window.progress = {
    done: id => !!data.done[id],
    toggle(id) { data.done[id] ? delete data.done[id] : (data.done[id] = 1); save(); return !!data.done[id]; },
    knew: q => !!data.knew[q],
    know(q, yes) { yes ? (data.knew[q] = 1) : delete data.knew[q]; save(); },
    get last() { return data.last; },
    open(id) { data.last = id; save(); },
    // A wrong quiz answer is remembered with its day. It is cleared when the quiz goes well on a later day
    get weak() { return data.weak; },
    miss(id) { data.weak[id] = now(); save(); },
    pass(id) { if (data.weak[id] < now()) { delete data.weak[id]; save(); } },
    // The answers Puff plans with, and the list for today. See planner.js
    now,
    get plan() { return data.plan; },
    set plan(setup) { data.plan = setup; data.today = null; save(); },
    get today() { return data.today; },
    set today(list) { data.today = list; save(); },
    left: () => data.today?.date === now() ? data.today.jobs.filter(j => j.kind === 'review' ? data.weak[j.id] < now() : !data.done[j.id]) : [],
    reset() { data = empty(); save(); },
  };
}
