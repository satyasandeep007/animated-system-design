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

class Subject<T> {
  private listeners = new Set<Listener<T>>();
  subscribe(l: Listener<T>) { this.listeners.add(l); return () => { this.listeners.delete(l); }; }
  tell(value: T) {
    for (const l of [...this.listeners]) {
      try { l(value); } catch (e) { console.log('one listener failed'); }
    }
  }
}

const price = new Subject<number>();
const off = price.subscribe(p => console.log('chart', p));
price.subscribe(() => { throw new Error('bug'); });
price.subscribe(p => console.log('alert', p));

price.tell(105);
off();
price.tell(106);`, out: `chart 105
one listener failed
alert 105
one listener failed
alert 106` },
  questions: [
    ['Observer or pub/sub?', 'In observer, the subject holds its listeners directly, in one program. In pub/sub a broker sits between and the two sides never meet.'],
    ['Why copy the list before looping?', 'A listener may unsubscribe itself while the loop runs. The copy keeps this round simple and predictable.'],
  ],
  more: ['pub-sub', 'command', 'message-broker'],
});
