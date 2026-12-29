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
  code: { title: 'Two wrappers', text: `//@ ts
// All three classes below look the same from outside.
interface UserSource {
  get(id: number): string;
}

//@ js
// All three classes below look the same from outside: each one has get(id).

//@ all
// The real thing, and it is slow.
class UserApi implements UserSource {
  // Pretend to call another server.
  get(id: number) {
    console.log("  slow call for", id);
    return \`user \${id}\`;
  }
}

// A wrapper that remembers answers.
class Caching implements UserSource {
  private inner: UserSource;
  private cache: Map<number, string>;

  constructor(inner: UserSource) {
    this.inner = inner;
    this.cache = new Map();
  }

  // Ask the inner one only the first time.
  get(id: number) {
    if (!this.cache.has(id)) {
      this.cache.set(id, this.inner.get(id));
    }
    return this.cache.get(id)!;
  }
}

// A wrapper that writes down each call.
class Logging implements UserSource {
  private inner: UserSource;

  constructor(inner: UserSource) {
    this.inner = inner;
  }

  // Write a line, then pass the call on.
  get(id: number) {
    console.log("get", id);
    return this.inner.get(id);
  }
}

const users = new Logging(new Caching(new UserApi()));
users.get(7);
users.get(7);`, out: `get 7
  slow call for 7
get 7` },
  story: [
    ['🎁', 'Wrap a present', 'You have a box. You put paper around it. Then a ribbon. Then a card.'],
    ['📦', 'It is still a present', 'You can hand it over like any other. And each layer added something.'],
    ['🔀', 'Any mix', 'Only paper? Paper and card? You choose the layers each time.'],
  ],
  link: 'The box is the real object and each layer is a decorator. From outside it always looks the same, because every layer has the same interface.',
  why: 'You want to add a log, a cache and retries to a class, but not always all three. With child classes you need one for each mix: LoggedCachedMailer, CachedRetryMailer and so on. With layers you write three small classes and stack them as you like.',
  how: [
    ['One interface for all', 'Fetcher { get(url) }. The real one and every layer have it.'],
    ['A layer holds the next one', 'class Cached implements Fetcher has a field inner: Fetcher.'],
    ['Do something, then pass on', 'get(url): is it in the cache? Return it. If not, ask inner.get(url) and keep the answer.'],
    ['Stack them', 'new Logged(new Cached(new Retry(new HttpFetcher()))).'],
    ['The order matters', 'With the log outside you see every call. With the log inside the cache you see only the misses.'],
  ],
  example: ['Three extras for a fetcher', ['Child classes: each extra is on or off, so 2 x 2 x 2 = 8 classes.', 'Layers: 3 small classes, stacked when needed.', 'A fourth extra: 16 classes, or 1 more layer.', '100 calls for the same page: Logged writes 100 lines, Cached lets 1 through, Retry repeats only that one.']],
  real: [
    ['Java streams', 'new BufferedReader(new InputStreamReader(file)).'],
    ['Web middleware', 'Log, login check and compression are put around the handler.'],
    ['Python @', '@lru_cache puts a cache around a function.'],
  ],
  words: [
    ['Wrapper', 'An object that has another one inside and passes calls on.'],
    ['Component', 'The shared interface of the real object and all layers.'],
    ['Stack', 'The layers in their order, from outside to inside.'],
  ],
  oops: [
    ['A layer that adds new public methods', 'The next layer around it hides them. Keep the interface the same.'],
    ['"Order does not matter"', 'Retry outside a cache and cache outside a retry behave differently. Say which you want and why.'],
  ],
  quiz: [
    ['What do a decorator and the object inside have in common?', ['The same interface', 'The same fields', 'The same parent class with code'], 'That is why the caller cannot tell them apart.'],
    ['You want to count only real network calls. Where does the counter go?', ['Inside the cache, next to the network', 'Outside all layers', 'It does not matter'], 'Outside it would count hits in the cache as well.'],
    ['How is it different from a proxy?', ['A decorator adds abilities, a proxy controls access', 'A decorator is slower', 'A proxy has another interface'], 'They look alike in code. The purpose is different.'],
  ],
  remember: ['Same shape outside, one extra inside.', 'Stack small layers instead of making many child classes.', 'Think about the order.'],
  questions: [
    ['Why not a subclass?', 'CachingLoggingUserApi, CachingUserApi, LoggingUserApi... and the choice is fixed when you write the code.'],
    ['Is it the same as @decorators in TypeScript?', 'Related. That syntax wraps a class or a method when it is defined. The pattern wraps an object while the program runs.'],
  ],
  more: ['proxy', 'adapter', 'chain', 'composition'],
});
