lesson({
  id: 'chain', title: 'Chain of responsibility', line: 'Pass it along until someone handles it',
  idea: 'Small checks in a row. Each one handles the request, stops it, or hands it to the next.',
  stage: sketch({
    label: 'A request going through a row of checks',
    map: ['user login limit valid', '. . . order'],
    tall: ['user login', 'valid limit', 'order .'],
    boxes: { user: 'client:Request', login: ['edge:Logged in?', 'First, because nothing else matters if we do not know who it is.'], limit: ['edge:Too many?', 'Cheap checks go before expensive ones.'], valid: ['edge:Valid order?', 'Is the body complete?'], order: ['service:Save order', 'Only good requests arrive here.'] },
    wires: 'user-login login-limit limit-valid valid-order',
    flows: [
      { name: 'All good', steps: [
        ['Logged in? Yes', 'Pass it on.', 'user>login=order', 'login ok yes'],
        ['Too many? No', 'Pass it on.', 'login>limit', 'limit ok fine'],
        ['Valid? Yes', 'Pass it on.', 'limit>valid', 'valid ok complete'],
        ['Do the work', 'This code has no checks in it at all.', 'valid>order', 'order ok saved'],
      ] },
      { name: 'Stopped early', steps: [
        ['Logged in? Yes', 'Pass it on.', 'user>login=order', 'login ok yes'],
        ['Too many? Yes', 'The chain ends here.', '!login>limit', 'limit bad 429'],
        ['The rest never runs', 'No database work for a request we refuse.', '!limit>login>user=slow down', 'user bad refused; order - not reached'],
      ] },
      { name: 'Add a link', steps: [
        ['Fraud check', 'Put a new link between two others. No other link changes.', 'user>login>limit>valid>order', 'valid ok + fraud check; order ok saved'],
      ] },
    ],
  }),
  points: [
    ['One question per link', 'Easy to test, move and reuse.'],
    ['Order matters', 'Cheap and strict checks first.'],
    ['Two styles', 'All links run until one stops it (middleware), or the first one that can handle it wins (support levels).'],
    ['An end is needed', 'Decide what happens when nobody handled it.'],
  ],
  use: ['Web middleware', 'Approval steps: team lead, manager, director', 'Validation with many rules'],
  avoid: ['Links that secretly depend on an earlier one', 'A chain so long that nobody knows what runs'],
  say: 'Every request goes through a chain: login, rate limit, validation, then the handler. Each link can stop it. A new rule is a new link, and the handler stays free of checks.',
  code: { title: 'A tiny middleware chain', text: `//@ ts
type OrderRequest = { user?: string; count: number; item?: string };
type Handler = (request: OrderRequest, next: () => string) => string;

//@ js
// A handler gets the request and next(). It answers itself, or it calls next().

//@ all
// First: do we know who is asking?
const checkLogin: Handler = (request, next) => {
  if (!request.user) return "401 who are you?";
  return next();
};

// Then: not too many requests?
const checkLimit: Handler = (request, next) => {
  if (request.count > 5) return "429 slow down";
  return next();
};

// Last: is the order complete?
const checkOrder: Handler = (request, next) => {
  if (!request.item) return "400 which item?";
  return next();
};

// Runs the handlers in a row. After the last one comes the real work.
class Pipeline {
  private handlers: Handler[];
  private work: (request: OrderRequest) => string;

  constructor(handlers: Handler[], work: (request: OrderRequest) => string) {
    this.handlers = handlers;
    this.work = work;
  }

  // Start with the first handler.
  handle(request: OrderRequest) {
    return this.run(request, 0);
  }

  // Each handler gets a next() that starts the one after it.
  private run(request: OrderRequest, index: number): string {
    if (index === this.handlers.length) return this.work(request);

    const handler = this.handlers[index];
    return handler(request, () => this.run(request, index + 1));
  }
}

const handlers = [checkLogin, checkLimit, checkOrder];
const pipeline = new Pipeline(handlers, request => \`201 saved \${request.item}\`);

console.log(pipeline.handle({ user: "asha", count: 1, item: "chair" }));
console.log(pipeline.handle({ user: "asha", count: 9, item: "chair" }));
console.log(pipeline.handle({ count: 1 }));`, out: `201 saved chair
429 slow down
401 who are you?` },
  story: [
    ['☎️', 'You call for help', 'The first person can answer easy questions. Yours is harder, so you are passed on.'],
    ['➡️', 'Up the line', 'The technician looks at it. If it is about money, it goes to the manager.'],
    ['✋', 'Someone takes it', 'The first one who can solve it does, and nobody after that is bothered.'],
  ],
  link: 'Each person is a handler, and "pass it on" is the link to the next. You only know the first number.',
  why: 'A request must go through several checks: is the user known, are they allowed, did they ask too often, is the data valid? In one long method these mix together. As a chain, each check is a small class, and the order is a list that you can read and change.',
  how: [
    ['One interface', 'Handler { handle(request, next) }.'],
    ['Each does one thing', 'Login check: no token? Answer 401 and stop.'],
    ['Or passes on', 'All fine? Call next(). The next handler goes on.'],
    ['Build the line in one place', '[log, limit, login, validate, controller].'],
    ['It also works on the way back', 'After next() returns, a handler can still measure the time or press the answer together.'],
  ],
  example: ['A request without a login', ['log: notes the start and calls next.', 'limit: 3 of 100 used, next.', 'login: no token. It answers 401 and does not call next.', 'validate and the controller never run, so no database was touched.', 'log: writes "401, 2 ms" on the way back.']],
  real: [
    ['Express, Koa, Django', 'Middleware is such a chain.'],
    ['Clicks in a browser', 'An event goes from the button up to the page until someone stops it.'],
    ['Approvals', 'Up to 1,000 the team lead, up to 10,000 the manager, above that the director.'],
  ],
  words: [
    ['Handler', 'One link that acts or passes on.'],
    ['Middleware', 'The name for handlers around web requests.'],
    ['Short circuit', 'Stopping early, so the rest does not run.'],
  ],
  oops: [
    ['Nobody handles it', 'Put a last link at the end that always answers, for example with 404.'],
    ['Expensive checks first', 'Cheap ones go first. Do not ask the database before you know the limit is kept.'],
  ],
  quiz: [
    ['A handler does not call next(). What happens?', ['The rest of the chain does not run', 'The chain starts again', 'An error is thrown'], 'That is how a check stops a request.'],
    ['Why should the limit come before heavy work?', ['Refused requests should cost almost nothing', 'It looks nicer', 'Order does not matter'], 'Otherwise an attacker can still wear you out.'],
    ['How is it different from a decorator?', ['A link may stop the request, a decorator normally passes it on', 'A chain has only two parts', 'Decorators cannot be stacked'], 'In code they are close relatives.'],
  ],
  remember: ['Act or pass on.', 'Cheap checks first, and one link that always answers.', 'The order is one readable list.'],
  questions: [
    ['Chain or decorator?', 'A decorator always adds to the call and passes it on. A link in a chain may stop it.'],
    ['How do you find out which link refused?', 'Return a code and a reason from each link, and log the name of the link.'],
  ],
  more: ['decorator', 'api-gateway', 'logger'],
});
