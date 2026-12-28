// What this visitor has finished. Kept in their own browser and nowhere else.
{
  const KEY = 'system-design-course';
  let data = { done: {}, knew: {}, last: '' };
  try { data = { ...data, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { /* storage may be blocked */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* the page still works */ } };
  window.progress = {
    done: id => !!data.done[id],
    toggle(id) { data.done[id] ? delete data.done[id] : (data.done[id] = 1); save(); return !!data.done[id]; },
    knew: q => !!data.knew[q],
    know(q, yes) { yes ? (data.knew[q] = 1) : delete data.knew[q]; save(); },
    get last() { return data.last; },
    open(id) { data.last = id; save(); },
    reset() { data = { done: {}, knew: {}, last: '' }; save(); },
  };
}
