lesson({
  id: 'proxy', title: 'Proxy', line: 'A stand-in that controls access',
  idea: 'It looks exactly like the real object and decides when, whether and how the real one is used.',
  stage: sketch({
    label: 'Users opening a report through a proxy',
    map: ['admin . .', '. proxy report', 'guest . .'],
    tall: ['admin . guest', '. proxy .', '. report .'],
    boxes: { admin: 'client:Admin', guest: 'client:Guest', proxy: ['state:ReportProxy', 'Same methods as the report.'], report: ['service:Report', 'Takes 5 seconds to load.'] },
    wires: 'admin-proxy guest-proxy proxy-report',
    flows: [
      { name: 'Protect', steps: [
        ['A guest asks', 'The proxy checks first.', '~guest>proxy=read()', 'proxy wait allowed?'],
        ['Not allowed', 'The report never heard about it.', '!proxy>guest=no', 'guest bad refused; report - untouched'],
        ['An admin asks', 'The same call, a different answer.', 'admin>proxy>report=read()', 'report ok; admin ok reads'],
      ] },
      { name: 'Load late', steps: [
        ['Open a page with 50 reports', 'Fifty proxies are made in no time. No report is loaded.', '', 'proxy ok 50 light; report - not loaded'],
        ['The admin opens one', 'Only now is it loaded.', 'admin>proxy>report=read()', 'report wait 5 s'],
        ['Open it again', 'It is already there.', 'admin>proxy=read()', 'report ok loaded; admin ok at once'],
      ] },
    ],
  }),
  points: [
    ['Protection proxy', 'Checks permission before it passes the call on.'],
    ['Virtual proxy', 'Creates the expensive object only when it is needed.'],
    ['Remote proxy', 'Looks like a local object but calls another machine, as gRPC clients do.'],
    ['Built in', 'JavaScript has a Proxy object that can catch every read and write.'],
  ],
  use: ['Access checks around existing objects', 'Things that are slow to create and often not used', 'Making a remote service look local'],
  avoid: ['Hiding network calls so well that people make them in a loop', 'Rules in the proxy that belong in the real object'],
  say: 'The storage client sits behind a proxy that checks the tenant on every call. The rest of the code cannot skip the check, because it never gets the real object.',
  code: { title: 'Protect and load late', text: `//@ ts
// The real report and its stand-in look the same.
interface Report {
  read(user: string): string;
}

//@ js
// The real report and its stand-in look the same: both have read(user).

//@ all
// Slow to load, so we want to do it late and only once.
class BigReport implements Report {
  constructor() {
    console.log("loading for 5 seconds...");
  }

  // Quick, once it is loaded.
  read() {
    return "sales are up";
  }
}

// Stands in front of the real one.
class ReportProxy implements Report {
  private report: BigReport | null;

  constructor() {
    this.report = null; // not loaded yet
  }

  // First check who asks, then load it if nobody has done so yet.
  read(user: string) {
    if (user !== "admin") return "not allowed";

    if (!this.report) {
      this.report = new BigReport();
    }
    return this.report.read();
  }
}

const report = new ReportProxy();
console.log(report.read("guest"));
console.log(report.read("admin"));
console.log(report.read("admin"));`, out: `not allowed
loading for 5 seconds...
sales are up
sales are up` },
  story: [
    ['👩‍💼', 'The assistant of the boss', 'You want to speak to the boss. You reach the assistant, and she speaks for the boss.'],
    ['🛑', 'She checks', '"Do you have an appointment?" Without one you go no further.'],
    ['💬', 'She knows the answer', 'Often she can answer herself, and the boss is never disturbed.'],
  ],
  link: 'The assistant is a proxy. She can be asked the same things as the boss, but decides if and when the boss is really needed.',
  why: 'Sometimes the real object is expensive, far away or must be protected. You do not want each caller to think about that. So you put a stand-in with the same methods in front. The callers do not notice, and the control sits in one place.',
  how: [
    ['Same interface', 'Image { show() } for the real picture and for the proxy.'],
    ['Lazy proxy', 'Loads the big picture only when show() is called for the first time.'],
    ['Protection proxy', 'Checks the role before it calls delete().'],
    ['Caching proxy', 'Remembers answers and asks the real one only when needed.'],
    ['Remote proxy', 'Looks like a local object, but sends the call over the network.'],
  ],
  example: ['A page with 50 large photos', ['Each photo is 4 MB. All at once: 200 MB, and the page takes a minute.', 'With lazy proxies: 50 tiny stand-ins, a few KB.', 'The user looks at 6 photos: 24 MB.', '176 MB were never loaded, and the page code did not change.']],
  real: [
    ['ORMs', 'order.customer is loaded from the database only when you use it.'],
    ['gRPC clients', 'You call a method, and it runs on another machine.'],
    ['Vue', 'Uses the Proxy object of JavaScript to notice when data changes.'],
  ],
  words: [
    ['Real subject', 'The object that does the real work.'],
    ['Lazy loading', 'Doing it only when it is really needed.'],
    ['Stub', 'The local stand-in for something on another machine.'],
  ],
  oops: [
    ['Forgetting that a remote proxy is a network call', 'It looks like a normal method, but it can be slow or fail. In a loop it hurts a lot.'],
    ['"Proxy and decorator are the same"', 'The code looks alike. A decorator adds something you asked for. A proxy decides about access, often without you knowing.'],
  ],
  quiz: [
    ['A stand-in checks the role before it deletes. Which kind is it?', ['Protection proxy', 'Lazy proxy', 'Remote proxy'], 'It guards the way to the real object.'],
    ['A loop over 100 orders reads order.customer each time. What may happen?', ['100 extra database queries', 'Nothing special', 'A compile error'], 'This is the N+1 problem, hidden by lazy proxies. Load the customers together.'],
    ['Must callers know about the proxy?', ['No, it has the same interface', 'Yes, always', 'Only in tests'], 'So you can add or remove it without touching them.'],
  ],
  remember: ['A stand-in with the same methods.', 'Lazy, guard, cache or remote.', 'Decorator adds, proxy controls.'],
  questions: [
    ['Proxy or decorator?', 'The code can look the same. A decorator adds behaviour and is stacked by the caller. A proxy controls access and often creates the real object itself.'],
    ['What about a proxy server?', 'The same idea on the network. A reverse proxy such as nginx stands in for your servers.'],
  ],
  more: ['decorator', 'adapter', 'caching'],
});
