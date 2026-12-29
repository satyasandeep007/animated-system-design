lesson({
  id: 'event-emitter', title: 'Typed event emitter', line: 'on, off, once and emit, with types that catch a wrong event name',
  idea: 'Keep a list of listeners per event name. emit calls a copy of that list, once removes itself before running, and the types tie each event name to its arguments.',
  stage: sketch({
    label: 'An emitter with listeners for the event "paid"',
    map: ['code emitter list', '. calls .'],
    boxes: { code: 'client:Your code', emitter: ['service:Emitter', 'on, off, once, emit.'], list: ['cells:Listeners =', 'For "paid", in the order they were added.'], calls: ['cells:Called =', 'Who ran on the last emit.'] },
    wires: 'code-emitter emitter-list emitter-calls',
    flows: [{ name: 'Use it', steps: [
      ['on("paid", receipt)', 'Added to the list. on gives back a function that removes it again.', 'code>emitter>list=receipt', 'list = receipt'],
      ['once("paid", firstSale)', 'Wrapped, so it removes itself before it runs.', 'code>emitter>list=firstSale', 'list = receipt firstSale'],
      ['emit("paid", "o_1", 500)', 'Both run, in order. firstSale leaves the list.', 'emitter>calls=both', 'calls = receipt firstSale; list = receipt'],
      ['stop receipt, emit again', 'Nobody listens any more.', 'code>emitter=stop()', 'list = ; calls = '],
    ] }],
  }),
  needs: ['on(name, listener) adds a listener and returns a way to remove it', 'off(name, listener) removes it', 'once(name, listener) runs at most one time', 'emit(name, ...args) calls every listener in order'],
  ask: ['Should a listener that throws stop the others?', 'Can listeners be added or removed while emit is running?', 'Do we need async listeners?', 'Should wrong event names fail at compile time?'],
  classes: [
    ['Emitter<Events>', 'class', ['listeners: Map<name, Listener[]>'], ['on(name, fn)', 'off(name, fn)', 'once(name, fn)', 'emit(name, ...args)', 'count(name)'], 'Events maps each name to the list of its argument types.'],
    ['ShopEvents', 'type', ['paid: [orderId, amount]', 'refunded: [orderId]'], [], 'The compiler now refuses emit("paid") without an amount.'],
  ],
  why: [
    ['A list per name', 'Order matters, and the same function may be added twice on purpose.'],
    ['on returns a remove function', 'Callers do not have to keep the exact function around to call off.'],
    ['emit uses a copy', 'A once listener removes itself during emit. Looping over a copy means nobody is skipped.'],
    ['Types per event', 'A typo in an event name or a missing argument fails before the code runs.'],
  ],
  code: {
    steps: [
      ['Write the problem down', 'I restate the four methods and ask what should happen when a listener throws, and when one is removed during emit.'],
      ['The types', 'An Events type maps each event name to its arguments. Then emit("paid", "o_1") without an amount is a compile error.'],
      ['Store the listeners', 'A Map from event name to a list of functions. on adds to the list and returns a function that calls off.'],
      ['off and once', 'off filters the function out. once wraps the listener in a function that removes itself first, then calls it.'],
      ['emit', 'Call every listener with the arguments. I loop over a copy, because once changes the list while we loop.'],
      ['Try it', 'One normal listener, one once listener, then stop the first. I say the expected lines before running.'],
    ],
    text: `//@ 1
// Problem: an event emitter with on, off, once and emit
// Listeners run in the order they were added. once runs at most one time.
// Wrong event names or arguments should fail before the code runs.

//@ 2
// Events maps each event name to the types of its arguments.
//@ 2 js
class Emitter {
//@ 2 ts
class Emitter<Events extends Record<string, unknown[]>> {
//@ 3
  private listeners: Map<keyof Events, ((...args: any[]) => void)[]>;

  constructor() {
    this.listeners = new Map();
  }

  // Add a listener. The returned function removes it again.
  on<K extends keyof Events>(name: K, fn: (...args: Events[K]) => void) {
    const list = this.listeners.get(name) ?? [];
    list.push(fn);
    this.listeners.set(name, list);
    return () => this.off(name, fn);
  }
//@ 4

  // Remove a listener.
  off<K extends keyof Events>(name: K, fn: (...args: Events[K]) => void) {
    const list = this.listeners.get(name) ?? [];
    this.listeners.set(name, list.filter(f => f !== fn));
  }

  // Run a listener at most once: it removes itself before it runs.
  once<K extends keyof Events>(name: K, fn: (...args: Events[K]) => void) {
    const wrapper = (...args: Events[K]) => {
      this.off(name, wrapper);
      fn(...args);
    };
    return this.on(name, wrapper);
  }
//@ 5

  // Call every listener. A copy, because once changes the list while we loop.
  emit<K extends keyof Events>(name: K, ...args: Events[K]) {
    for (const fn of [...(this.listeners.get(name) ?? [])]) fn(...args);
  }

  // Only for looking: how many listeners an event has.
  count(name: keyof Events) {
    return (this.listeners.get(name) ?? []).length;
  }
//@ 2
}
//@ 6 ts

// The events of a shop and their arguments.
type ShopEvents = { paid: [orderId: string, amount: number]; refunded: [orderId: string] };
//@ 6

const shop = new Emitter<ShopEvents>();

const stop = shop.on("paid", (id, amount) => console.log("receipt for", id, amount));
shop.once("paid", id => console.log("first sale ever:", id));

shop.emit("paid", "o_1", 500);
shop.emit("paid", "o_2", 300);
stop();
shop.emit("paid", "o_3", 100);
console.log("listeners left:", shop.count("paid"));`, out: `receipt for o_1 500
first sale ever: o_1
receipt for o_2 300
listeners left: 0` },
  how: [
    ['An object of arrays', 'on pushes, emit loops. It works until a once listener removes itself mid-loop and the next listener is skipped.'],
    ['Loop over a copy', 'Changes during emit then only count from the next emit.'],
    ['Return a remove function', 'Easier than asking callers to keep the function for off.'],
    ['Add types', 'Map event names to argument lists, and let the compiler check every on and emit.'],
    ['Decide about errors', 'Either let a throwing listener stop emit, or catch each one and report it. Say which.'],
  ],
  oops: [
    ['Looping over the live list', 'A listener that removes itself makes the loop skip the next one.'],
    ['once that removes itself after running', 'If the listener emits the same event, it runs again. Remove first.'],
    ['Never removing listeners', 'Each page or request adds one, and memory grows for ever.'],
  ],
  words: [
    ['Observer pattern', 'Objects subscribe to another object and are told when something happens.'],
    ['Listener', 'A function called when an event is emitted.'],
    ['Unsubscribe function', 'The function returned by on that removes the listener.'],
    ['Mapped type', 'A TypeScript type built from the keys of another type.'],
  ],
  quiz: [
    ['Why does emit loop over a copy?', ['A once listener changes the list during the loop', 'Copies are faster', 'To keep the order'], 'Removing from the live list skips the next listener.'],
    ['What should once do first when it runs?', ['Remove itself', 'Call the listener', 'Emit again'], 'If the listener emits the same event, it must not run twice.'],
    ['What do the event types catch?', ['A wrong event name or missing argument', 'Slow listeners', 'Memory leaks'], 'At compile time, before anything runs.'],
  ],
  remember: ['A list per event name, called in order.', 'emit loops over a copy, once removes itself first.', 'on returns its own remove function.'],
  questions: [
    ['How would you support async listeners?', 'Add emitAsync that awaits each listener in order, or all with Promise.allSettled, and returns their errors.'],
    ['What happens if a listener throws?', 'In this version the loop stops. A safer one catches each error, keeps calling the rest, and reports the errors at the end.'],
    ['How is this different from a message broker?', 'Everything is in one process and in memory. Nothing survives a restart, and nobody in another process hears it.'],
    ['How would you add wildcard listeners?', 'Keep a separate list for "*" and call it with the event name as the first argument on every emit.'],
  ],
  more: ['observer', 'message-broker', 'pub-sub'],
});
