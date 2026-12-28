lesson({
  id: 'singleton', title: 'Singleton', line: 'Exactly one object, and why to be careful',
  idea: 'Sometimes one shared object is right. The trouble starts when everyone can reach it from everywhere.',
  stage: sketch({
    label: 'Two services using one shared connection pool',
    map: ['orders . .', '. pool db', 'users . .'],
    tall: ['orders . users', '. pool .', '. db .'],
    boxes: { orders: 'service:Orders', users: 'service:Users', pool: ['state:Pool', 'Holds ten open connections and lends them out.'], db: ['store:Database', 'Accepts a limited number of connections.'] },
    wires: 'orders-pool users-pool pool-db ?orders-db ?users-db',
    flows: [
      { name: 'Why one', steps: [
        ['Everyone opens connections', 'Each part creates its own pool.', '!orders>db=10 more | !users>db=10 more', 'db bad too many'],
        ['Share one pool', 'Both get the same object.', 'orders>pool=get() | users>pool=get()', 'pool ok 10 total'],
        ['The database is calm', 'Connections are reused.', 'pool>db=10', 'db ok'],
      ] },
      { name: 'The trouble', steps: [
        ['Test 1 changes the shared object', 'It sets the pool to "always fail".', '~orders>pool=fail please', 'pool wait changed'],
        ['Test 2 breaks', 'It did nothing wrong. It just got the same object.', '!users>pool=get()', 'users bad fails sometimes'],
        ['Better: create one, pass it in', 'Still one object, but each class shows that it needs it, and a test can pass its own.', 'pool>orders=given | pool>users=given', 'users ok; orders ok; pool ok'],
      ] },
    ],
  }),
  points: [
    ['The classic form', 'A private constructor and a static get() that creates it once.'],
    ['Hidden dependency', 'A class that calls Pool.get() inside does not show it in its constructor.'],
    ['In JavaScript', 'A module runs once, so an exported object is already a singleton in that process.'],
    ['Per process only', 'Ten servers have ten of them. For one across all servers you need a lease.'],
  ],
  use: ['Connection pools, settings that never change, a logger', 'Best created once at start-up and passed in'],
  avoid: ['Shared state that many parts change', 'A global as a shortcut for passing arguments', 'Assuming it is one across all servers'],
  say: 'I want one pool per process, so I create it at start-up and inject it. I avoid a static getInstance, because it hides the dependency and makes tests affect each other.',
  code: { title: 'The classic form, and the better one', text: `class Pool {
  private static one?: Pool;
  private constructor(readonly size: number) {}
  static get() { return this.one ??= new Pool(10); }
}
console.log('same object:', Pool.get() === Pool.get());

// Better: one object, made in one place, and handed in
class Orders { constructor(private pool: { size: number }) {} info() { return 'pool of ' + this.pool.size; } }
console.log(new Orders(Pool.get()).info());
console.log(new Orders({ size: 1 }).info(), 'in a test');`, out: `same object: true
pool of 10
pool of 1 in a test` },
  questions: [
    ['How do you make it safe with threads?', 'Create it at class loading, or lock while creating it. In Java an enum or a holder class does this for you.'],
    ['Is it an anti-pattern?', 'One object is fine. Global access to changing state is the problem.'],
  ],
  more: ['dependency-inversion', 'mutex', 'leader-election'],
});
