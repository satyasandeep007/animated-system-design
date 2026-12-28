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
  code: { title: 'A tiny middleware chain', text: `type Req = { user?: string; count: number; item?: string };
type Next = () => string;
type Link = (req: Req, next: Next) => string;

const login: Link = (r, next) => r.user ? next() : '401 who are you?';
const limit: Link = (r, next) => r.count <= 5 ? next() : '429 slow down';
const valid: Link = (r, next) => r.item ? next() : '400 which item?';

const chain = (links: Link[], end: (r: Req) => string) => (r: Req) => {
  const go = (i: number): string => i < links.length ? links[i](r, () => go(i + 1)) : end(r);
  return go(0);
};

const handle = chain([login, limit, valid], r => '201 saved ' + r.item);
console.log(handle({ user: 'asha', count: 1, item: 'chair' }));
console.log(handle({ user: 'asha', count: 9, item: 'chair' }));
console.log(handle({ count: 1 }));`, out: `201 saved chair
429 slow down
401 who are you?` },
  questions: [
    ['Chain or decorator?', 'A decorator always adds to the call and passes it on. A link in a chain may stop it.'],
    ['How do you find out which link refused?', 'Return a code and a reason from each link, and log the name of the link.'],
  ],
  more: ['decorator', 'api-gateway', 'logger'],
});
