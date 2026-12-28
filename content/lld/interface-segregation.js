lesson({
  id: 'interface-segregation', title: 'Interface segregation', line: 'The I in SOLID: small promises instead of one big one',
  idea: 'Nobody should be forced to implement, or depend on, methods they do not use.',
  stage: sketch({
    label: 'Office machines behind one big interface and behind small ones',
    map: ['app big office', '. prints home', '. scans .'],
    tall: ['app big .', 'prints . scans', 'office . home'],
    boxes: { app: 'client:App', big: ['state:Machine', 'print(), scan() and fax() in one interface.'], prints: ['state:Printer', 'Only print().'], scans: ['state:Scanner', 'Only scan().'], office: 'service:OfficeMachine', home: 'service:HomePrinter' },
    wires: '?app-big ?big-office ?big-home ?app-prints ?app-scans ?prints-office ?prints-home ?scans-office',
    flows: [
      { name: 'One big interface', steps: [
        ['Machine: print, scan, fax', 'The office machine does all three.', 'app>big>office=print, scan, fax', 'office ok all 3'],
        ['The home printer only prints', 'But it must still have scan() and fax().', '!big>home=scan, fax?', 'home bad fake methods'],
        ['The app calls scan()', 'It compiled fine and fails when a user presses the button.', '!app>big>home=scan()', 'app down error'],
      ] },
      { name: 'Small ones', steps: [
        ['Split by what callers need', 'Printer and Scanner are separate promises.', '', 'prints ok; scans ok; big - gone'],
        ['The home printer signs one', 'Nothing to fake.', 'prints>home', 'home ok prints'],
        ['The office machine signs both', 'A class may implement many interfaces.', 'prints>office | scans>office', 'office ok prints, scans'],
        ['The app asks for a Scanner', 'Passing a home printer here is now a compile error, long before a user sees it.', 'app>scans>office=scan()', 'app ok safe'],
      ] },
    ],
  }),
  points: [
    ['Design from the caller', 'Ask what this caller needs, not what the object can do.'],
    ['Less to break', 'A change in fax() no longer touches people who only print.'],
    ['Easier tests', 'A fake with one method takes one line.'],
    ['Can be combined', 'A type that needs both can ask for Printer & Scanner.'],
  ],
  use: ['Methods that throw "not supported"', 'Large service interfaces where each caller uses two methods', 'Read and write sides with different users'],
  avoid: ['One interface per method as a habit', 'Splitting things that are always used together'],
  say: 'The report page only reads, so it depends on a small OrderReader and not on the full repository. It cannot delete by mistake, and the test needs a fake with one method.',
  code: { title: 'Ask only for what you need', text: `interface Printer { print(text: string): string; }
interface Scanner { scan(): string; }

class HomePrinter implements Printer {
  print(text: string) { return 'printed ' + text; }
}
class OfficeMachine implements Printer, Scanner {
  print(text: string) { return 'printed ' + text; }
  scan() { return 'page 1'; }
}

const copy = (m: Printer & Scanner) => m.print(m.scan());
const hello = (p: Printer) => p.print('hello');

console.log(hello(new HomePrinter()));
console.log(copy(new OfficeMachine()));
// copy(new HomePrinter()) does not compile: scan is missing`, out: `printed hello
printed page 1` },
  questions: [
    ['How is this different from single responsibility?', 'Single responsibility is about why a class changes. This one is about what callers are made to depend on.'],
    ['Does it matter in TypeScript, where types are matched by shape?', 'Yes. You can ask for just the methods you use, and any object that has them fits.'],
  ],
  more: ['liskov', 'dependency-inversion', 'adapter'],
});
