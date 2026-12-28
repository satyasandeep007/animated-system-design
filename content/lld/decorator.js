lesson({
  id: 'decorator', title: 'Decorator', line: 'Wrap an object to add something',
  idea: 'Each wrapper has the same shape as the thing inside, so you can stack as many as you like.',
  stage: sketch({
    label: 'A call passing through logging and caching wrappers',
    map: ['code log cache real'],
    tall: ['code log', 'real cache'],
    boxes: { code: ['client:Page', 'Has a UserSource and calls get(7).'], log: ['state:Logging', 'Is a UserSource and has a UserSource.'], cache: ['state:Caching', 'Also is one and has one.'], real: ['service:UserApi', 'The real work, 200 ms away.'] },
    wires: 'code-log log-cache cache-real',
    flows: [
      { name: 'First call', steps: [
        ['Call get(7)', 'The page does not know that it talks to a wrapper.', 'code>log=get(7)', 'log wait start timer'],
        ['Logging passes it on', 'It adds its own bit and calls the thing inside.', 'log>cache=get(7)', 'cache wait not saved'],
        ['Caching asks the real one', 'A miss.', 'cache>real=get(7)', 'real ok Asha'],
        ['Back through the layers', 'Caching keeps a copy. Logging writes "get(7), 200 ms".', 'real>cache>log>code=Asha', 'cache ok saved; log ok 200 ms; code ok Asha'],
      ] },
      { name: 'Second call', steps: [
        ['Call get(7) again', 'The same path.', 'code>log>cache=get(7)', 'log wait start timer; cache ok saved'],
        ['Caching answers', 'The real one is never called.', 'cache>log>code=Asha', 'log ok 1 ms; code ok Asha; real - resting'],
      ] },
      { name: 'Order matters', steps: [
        ['Log outside the cache', 'You see every call, also the cached ones.', 'code>log>cache', 'log ok sees all'],
        ['Log inside the cache', 'You would only see the calls that really went out. Both are useful, so choose on purpose.', 'code>log>cache>real', 'log wait sees misses'],
      ] },
    ],
  }),
  points: [
    ['Same interface', 'A wrapper can stand wherever the real object can.'],
    ['One job per wrapper', 'Logging, caching, retries and permission checks stay separate.'],
    ['No explosion of classes', 'Three wrappers give eight combinations without a single subclass.'],
    ['Middleware', 'Express and Koa middleware are the same idea for requests.'],
  ],
  use: ['Extra behaviour around a call', 'Behaviour that you switch on for some objects only', 'Code you cannot edit'],
  avoid: ['Ten layers, where nobody can follow a call', 'Wrappers that only work in one order without saying so'],
  say: 'The repository stays simple. Caching, timing and retries are decorators with the same interface, added where the objects are created. I can switch caching off in a test by not adding it.',
  code: { title: 'Two wrappers', text: `interface UserSource { get(id: number): string; }

class UserApi implements UserSource {
  get(id: number) { console.log('  slow call for', id); return 'user ' + id; }
}
class Caching implements UserSource {
  private saved = new Map<number, string>();
  constructor(private inner: UserSource) {}
  get(id: number) {
    if (!this.saved.has(id)) this.saved.set(id, this.inner.get(id));
    return this.saved.get(id)!;
  }
}
class Logging implements UserSource {
  constructor(private inner: UserSource) {}
  get(id: number) { console.log('get', id); return this.inner.get(id); }
}

const users: UserSource = new Logging(new Caching(new UserApi()));
users.get(7);
users.get(7);`, out: `get 7
  slow call for 7
get 7` },
  questions: [
    ['Why not a subclass?', 'CachingLoggingUserApi, CachingUserApi, LoggingUserApi... and the choice is fixed when you write the code.'],
    ['Is it the same as @decorators in TypeScript?', 'Related. That syntax wraps a class or a method when it is defined. The pattern wraps an object while the program runs.'],
  ],
  more: ['proxy', 'adapter', 'chain', 'composition'],
});
