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
  code: { title: 'Protect and load late', text: `interface Report { read(user: string): string; }

class BigReport implements Report {
  constructor() { console.log('loading for 5 seconds...'); }
  read() { return 'sales are up'; }
}
class ReportProxy implements Report {
  private real?: BigReport;
  read(user: string) {
    if (user !== 'admin') return 'not allowed';
    this.real ??= new BigReport();
    return this.real.read();
  }
}

const report: Report = new ReportProxy();
console.log(report.read('guest'));
console.log(report.read('admin'));
console.log(report.read('admin'));`, out: `not allowed
loading for 5 seconds...
sales are up
sales are up` },
  questions: [
    ['Proxy or decorator?', 'The code can look the same. A decorator adds behaviour and is stacked by the caller. A proxy controls access and often creates the real object itself.'],
    ['What about a proxy server?', 'The same idea on the network. A reverse proxy such as nginx stands in for your servers.'],
  ],
  more: ['decorator', 'adapter', 'caching'],
});
