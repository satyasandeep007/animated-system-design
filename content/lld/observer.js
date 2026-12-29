lesson({
  id: 'observer', title: 'Observer', line: 'Tell everyone who asked to know',
  idea: 'The thing that changes keeps a list of listeners. It tells them all and does not care who they are.',
  stage: sketch({
    label: 'A stock price telling its listeners',
    map: ['. . chart', 'feed stock alert', '. . email'],
    boxes: { feed: 'client:Price feed', stock: ['service:Stock', 'Keeps a list of functions to call when the price changes.'], chart: 'state:Chart', alert: 'state:Phone alert', email: 'state:Email' },
    wires: 'feed-stock stock-chart stock-alert stock-email',
    flows: [
      { name: 'Listen', steps: [
        ['The chart subscribes', '"Call me when it changes."', 'chart>stock=subscribe', 'stock ok 1 listener'],
        ['So does the alert', 'The stock only sees another function in its list.', 'alert>stock=subscribe', 'stock ok 2 listeners'],
        ['The price changes', 'One change.', 'feed>stock=105', 'stock wait 105'],
        ['Everyone hears it', 'Each one does its own thing.', 'stock>chart=105 | stock>alert=105', 'chart ok redrawn; alert ok buzz; stock ok'],
        ['Email joins later', 'The stock class was not edited.', 'email>stock=subscribe', 'stock ok 3 listeners; email ok'],
      ] },
      { name: 'What goes wrong', steps: [
        ['The chart is closed', 'But it never unsubscribed.', '', 'chart down closed'],
        ['It is still in the list', 'It is called for ever and cannot be removed from memory. This is a very common leak.', '!stock>chart=106', 'stock bad leak'],
        ['Always give back an "off" switch', 'subscribe() returns a function that removes the listener. Call it on close.', 'chart>stock=off()', 'stock ok 2 listeners; chart -'],
      ] },
    ],
  }),
  points: [
    ['Loose coupling', 'The sender knows that there are listeners, not who they are.'],
    ['Push or pull', 'Send the new value along, or only say "changed" and let them ask.'],
    ['One bad listener', 'An error in one must not stop the others.'],
    ['Bigger version', 'Pub/sub is the same idea between machines, with a broker in the middle.'],
  ],
  use: ['Screens that follow data', 'Several reactions to one event', 'Plugins that hook into your code'],
  avoid: ['Relying on the order of listeners', 'Listeners that change the subject again and start a loop', 'Forgetting to unsubscribe'],
  say: 'When an order is paid, the order publishes an event, and email, stock and statistics listen. Subscribing returns an unsubscribe function, and an error in one listener is caught so the others still run.',
  code: { title: 'Subscribe and unsubscribe', text: `type Listener<T> = (value: T) => void;

// Something others want to hear about.
//@ ts
class Subject<T> {
//@ js
class Subject {
//@ all
  private listeners: Set<Listener<T>>;

  constructor() {
    this.listeners = new Set();
  }

  // Returns a function that ends the subscription.
  subscribe(listener: Listener<T>) {
    this.listeners.add(listener);

    return () => {
      this.listeners.delete(listener);
    };
  }

  // Tell everyone. One broken listener must not stop the others.
  notify(value: T) {
    for (const listener of this.listeners) {
      try {
        listener(value);
      } catch (err) {
        console.log("one listener failed");
      }
    }
  }
}

const price = new Subject<number>();

const unsubscribe = price.subscribe(value => console.log("chart", value));
price.subscribe(() => {
  throw new Error("bug");
});
price.subscribe(value => console.log("alert", value));

price.notify(105);
unsubscribe();
price.notify(106);`, out: `chart 105
one listener failed
alert 105
one listener failed
alert 106` },
  story: [
    ['🔔', 'Follow a channel', 'You press "subscribe". From now on you hear about each new video.'],
    ['📣', 'The channel does not know you', 'It just says "new video" to everyone on the list. It could be 3 people or 3 million.'],
    ['🔕', 'Stop following', 'One click and you are off the list. The channel does not change.'],
  ],
  link: 'The channel is the subject, the list is its observers, and "new video" is the notification.',
  why: 'When something changes, others want to react: the screen, the statistics, an alarm. If the object calls each of them by name, it must know them all and be changed for each new one. Turned around, the others sign up and the object only says "I changed".',
  how: [
    ['Keep a list', 'The subject has subscribe(fn), which adds a listener.'],
    ['Tell everyone', 'On a change it goes through the list and calls each one with the news.'],
    ['Give a way out', 'subscribe returns a function that removes the listener. Without it, listeners stay in memory for ever.'],
    ['One bad listener must not stop the rest', 'Catch errors for each listener.'],
    ['Push or pull', 'Push: send the new value along. Pull: say only "changed" and let them ask.'],
  ],
  example: ['A price changes', ['Before: setPrice() calls chart.draw(), alarm.check() and log.write(). It knows 3 classes.', 'After: setPrice() calls notify(price) and knows none.', 'Add a mail at 100: price.subscribe(p => p > 100 && mail()).', 'The price class was not opened.', 'The window with the chart closes: call its unsubscribe, or it is drawn for ever without being seen.']],
  real: [
    ['addEventListener', 'Every click handler in a browser.'],
    ['State in web apps', 'Screens listen to a store and draw again when it changes.'],
    ['Kafka', 'The same idea between services, with saved messages.'],
  ],
  words: [
    ['Subject', 'The object that others watch.'],
    ['Observer', 'Someone who wants to hear about changes.'],
    ['Memory leak', 'Things that are no longer needed but still held, for example forgotten listeners.'],
  ],
  oops: [
    ['Forgetting to unsubscribe', 'The most common bug here. Always show in the interview how a listener leaves.'],
    ['Depending on the order of listeners', 'Treat them as independent. If B needs A, call them one after the other in a clear way.'],
  ],
  quiz: [
    ['What does the subject know about its observers?', ['Only that they can be called', 'Their classes', 'What they do with the news'], 'That is what keeps it free of them.'],
    ['A page was closed, but its code still runs on each change. Why?', ['It did not unsubscribe', 'The browser is broken', 'The subject is a singleton'], 'It is still on the list.'],
    ['How does pub/sub differ?', ['There is a broker in the middle', 'It has only one listener', 'It is always slower to write'], 'Publisher and subscriber do not even share a program.'],
  ],
  remember: ['Sign up, get told, sign off.', 'The subject does not know who listens.', 'Always offer a way to leave.'],
  questions: [
    ['Observer or pub/sub?', 'In observer, the subject holds its listeners directly, in one program. In pub/sub a broker sits between and the two sides never meet.'],
    ['Why copy the list before looping?', 'A listener may unsubscribe itself while the loop runs. The copy keeps this round simple and predictable.'],
  ],
  more: ['pub-sub', 'command', 'message-broker'],
});
