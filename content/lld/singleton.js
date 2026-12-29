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
        ['Share one pool', 'Both get the same object.', 'orders>pool=getInstance() | users>pool=getInstance()', 'pool ok 10 total'],
        ['The database is calm', 'Connections are reused.', 'pool>db=10', 'db ok'],
      ] },
      { name: 'The trouble', steps: [
        ['Test 1 changes the shared object', 'It sets the pool to "always fail".', '~orders>pool=fail please', 'pool wait changed'],
        ['Test 2 breaks', 'It did nothing wrong. It just got the same object.', '!users>pool=getInstance()', 'users bad fails sometimes'],
        ['Better: create one, pass it in', 'Still one object, but each class shows that it needs it, and a test can pass its own.', 'pool>orders=given | pool>users=given', 'users ok; orders ok; pool ok'],
      ] },
    ],
  }),
  points: [
    ['The classic form', 'A private constructor and a static getInstance() that creates it once.'],
    ['Hidden dependency', 'A class that calls ConnectionPool.getInstance() inside does not show it in its constructor.'],
    ['In JavaScript', 'A module runs once, so an exported object is already a singleton in that process.'],
    ['Per process only', 'Ten servers have ten of them. For one across all servers you need a lease.'],
  ],
  use: ['Connection pools, settings that never change, a logger', 'Best created once at start-up and passed in'],
  avoid: ['Shared state that many parts change', 'A global as a shortcut for passing arguments', 'Assuming it is one across all servers'],
  say: 'I want one pool per process, so I create it at start-up and inject it. I avoid a static getInstance, because it hides the dependency and makes tests affect each other.',
  code: { title: 'The classic form, and the better one', text: `// A pool of connections. There should be only one.
class ConnectionPool {
  private static instance: ConnectionPool | null = null;
  size: number;

//@ ts
  // Private, so nobody else can make a second one.
  private constructor(size: number) {
    this.size = size;
  }
//@ js
  // JavaScript cannot forbid "new ConnectionPool()", so we agree not to use it.
  constructor(size) {
    this.size = size;
  }
//@ all

  // Make it at the first call, then always give the same one.
  static getInstance() {
    if (!ConnectionPool.instance) {
      ConnectionPool.instance = new ConnectionPool(10);
    }
    return ConnectionPool.instance;
  }
}

const first = ConnectionPool.getInstance();
const second = ConnectionPool.getInstance();
console.log("same object:", first === second);

// Better: make one object in one place, and hand it in.
class Orders {
  private pool: { size: number };

  constructor(pool: { size: number }) {
    this.pool = pool;
  }

  // Works with any pool.
  info() {
    return \`pool of \${this.pool.size}\`;
  }
}

console.log(new Orders(first).info());
console.log(new Orders({ size: 1 }).info(), "in a test");`, out: `same object: true
pool of 10
pool of 1 in a test` },
  story: [
    ['🏛️', 'One town hall', 'A town has exactly one town hall. Two would give out the same house number twice.'],
    ['🗣️', 'Everyone can go there', 'Any person can walk in at any time and change something.'],
    ['🕵️', 'Who was it?', 'Something is wrong in the books, and nobody can tell who changed it. Everybody was there.'],
  ],
  link: 'One town hall is one shared object, which can be right. "Everybody can walk in" is global access, and that is the part that hurts.',
  why: 'Some things should exist once in a program: a pool of database connections, the settings, a cache. If each part made its own pool, the database would run out of connections. The question is not whether there is one, but how others get it.',
  how: [
    ['The classic form', 'The constructor is private. getInstance() makes the object on the first call and returns the same one after that.'],
    ['The hidden cost', 'A class that calls Database.getInstance() deep inside needs a database, but you cannot see it from outside. And a test cannot replace it.'],
    ['A better way', 'Make one object at the start of the program and hand it to whoever needs it. Still only one, but visible and easy to fake.'],
    ['Mind the threads', 'If two threads make the first call together, two objects can appear. Create it at the start, or use what the language offers.'],
  ],
  example: ['A connection pool', ['Postgres allows 100 connections. The app has 12 services.', 'Each makes its own pool of 20: 240. The 101st is refused.', 'One shared pool of 20: all fits.', 'const pool = new Pool(20); new Orders(pool); new Users(pool);', 'One pool, no getInstance(), and a test hands in a fake.']],
  real: [
    ['Modules in JavaScript', 'A module is loaded once, so an exported object is already a singleton.'],
    ['Spring', 'Makes one of each service by default and hands it in.'],
    ['Loggers and settings', 'The cases where most people accept a global one.'],
  ],
  words: [
    ['Global state', 'Data that anyone can read or change from anywhere.'],
    ['Lazy', 'Made only when it is needed for the first time.'],
    ['Hidden dependency', 'Something a class needs but does not tell you.'],
  ],
  oops: [
    ['"There is one instance in the whole system"', 'One per process. With 10 servers there are 10. For one across servers you need a lock or a leader.'],
    ['Using it to avoid passing things around', 'That feels easy today and makes tests and changes hard later.'],
  ],
  quiz: [
    ['What is the main trouble with getInstance() inside a class?', ['You cannot see or replace what it needs', 'It is slow', 'It needs a lot of memory'], 'The dependency is hidden, and tests get the real thing.'],
    ['You need one pool for the whole program. What is the best way?', ['Make it once at the start and hand it in', 'Make one in every class', 'Make a new one for each request'], 'One object does not require global access.'],
    ['Your app runs on 5 servers. How many objects of a singleton exist?', ['5', '1', '0'], 'Each process has its own memory.'],
  ],
  remember: ['One object can be right, global access rarely is.', 'Make it once and hand it in.', 'It is one per process, not one per system.'],
  questions: [
    ['How do you make it safe with threads?', 'Create it at class loading, or lock while creating it. In Java an enum or a holder class does this for you.'],
    ['Is it an anti-pattern?', 'One object is fine. Global access to changing state is the problem.'],
  ],
  more: ['dependency-inversion', 'mutex', 'leader-election'],
});
