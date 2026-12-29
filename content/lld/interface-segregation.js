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
  code: { title: 'Ask only for what you need', text: `//@ ts
// Two small promises in place of one big one.
interface Printer {
  print(text: string): string;
}

// The second one stands alone.
interface Scanner {
  scan(): string;
}

//@ js
// JavaScript has no interfaces, but the idea is the same: two small promises.
// A printer has print(text). A scanner has scan(). Nobody must have both.

//@ all
// It can only print, and it promises only that.
class HomePrinter implements Printer {
  // It has no scan() that would throw an error.
  print(text: string) {
    return \`printed \${text}\`;
  }
}

// It can do both.
class OfficeMachine implements Printer, Scanner {
  // The first promise.
  print(text: string) {
    return \`printed \${text}\`;
  }

  // The second promise.
  scan() {
    return "page 1";
  }
}

// Asks for a machine that can do both.
const copy = (machine: Printer & Scanner) => machine.print(machine.scan());

// Asks only for a printer.
const hello = (printer: Printer) => printer.print("hello");

console.log(hello(new HomePrinter()));
console.log(copy(new OfficeMachine()));
//@ ts
// copy(new HomePrinter()) does not compile: scan is missing
//@ js
// copy(new HomePrinter()) would fail while it runs: scan is missing
// In TypeScript the editor tells you before that`, out: `printed hello
printed page 1` },
  story: [
    ['📺🎛️', 'A remote with 70 buttons', 'Grandpa wants to change the channel. He is afraid of the other 69 buttons.'],
    ['🔘🔘', 'A small remote', 'On, off, louder, quieter, next. He is happy, and nothing can go wrong.'],
    ['🎮', 'Another one for you', 'You get one for games. Both talk to the same TV.'],
  ],
  link: 'The big remote is one fat interface. The small ones are small interfaces, made for the person who uses them.',
  why: 'If an interface has ten methods and a class can do three, it must fake seven. And code that needs one method depends on all ten, so a change in the others can still force it to change. Small interfaces keep both sides free.',
  how: [
    ['Look at who uses it', 'The office prints and scans. The home only prints.'],
    ['One interface per need', 'Printer with print(), Scanner with scan(), Fax with fax().'],
    ['A class can have several', 'class OfficeMachine implements Printer, Scanner. class HomePrinter implements Printer.'],
    ['Ask for as little as you can', 'function printReport(p: Printer). Now it works with both and a test needs only one fake method.'],
  ],
  example: ['Testing a report', ['Before: Machine has 8 methods, and the test writes a fake with 8 methods, 7 of them empty.', 'Somebody adds staple() to Machine: 5 fakes and 3 classes must be edited.', 'After: printReport needs Printer, and the fake is one line.', 'staple() goes into its own interface, and nobody else changes.']],
  real: [
    ['Readers and writers', 'Many languages split streams into Reader and Writer. Go even has them with one method each.'],
    ['Repositories', 'A report only needs find(). Do not hand it delete().'],
    ['Listening to events', 'Subscribe only to those you need.'],
  ],
  words: [
    ['Fat interface', 'One with many methods that few users need all of.'],
    ['Role interface', 'A small one that describes what one user needs.'],
    ['Stub', 'A tiny fake used in a test.'],
  ],
  oops: [
    ['One interface for each method, always', 'Group methods that are always used together, such as open() and close().'],
    ['Shaping the interface after the class', 'Shape it after the caller: what does this function need?'],
  ],
  quiz: [
    ['A class has to write five empty methods to fit an interface. What does that tell you?', ['The interface is too big', 'The class is too small', 'This is normal'], 'Split it so that nobody promises what they cannot do.'],
    ['A report only reads orders. What should it receive?', ['Something with find()', 'The whole database object', 'An admin account'], 'With less power it can do less harm, and it is easier to test.'],
    ['Who decides the shape of a good interface?', ['The code that calls it', 'The class that implements it', 'The database'], 'It describes what the caller needs.'],
  ],
  remember: ['Do not force anyone to have methods they do not need.', 'Shape interfaces after the caller.', 'Group what is used together.'],
  questions: [
    ['How is this different from single responsibility?', 'Single responsibility is about why a class changes. This one is about what callers are made to depend on.'],
    ['Does it matter in TypeScript, where types are matched by shape?', 'Yes. You can ask for just the methods you use, and any object that has them fits.'],
  ],
  more: ['liskov', 'dependency-inversion', 'adapter'],
});
