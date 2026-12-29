lesson({
  id: 'dependency-inversion', title: 'Dependency inversion', line: 'The D in SOLID: depend on a promise, not on a product',
  idea: 'Your business rules should not know which database or email company you use. They say what they need, and it is handed in from outside.',
  stage: sketch({
    label: 'A signup service that receives its email sender from outside',
    map: ['main signup mailer', '. . ses', '. . fake'],
    tall: ['main . signup', '. mailer .', 'ses . fake'],
    boxes: { main: ['client:Start-up code', 'The one place that creates objects and connects them.'], signup: ['service:SignupService', 'The business rule: create the user, then welcome them.'], mailer: ['state:Mailer', 'An interface owned by the signup side: send(to, text).'], ses: 'edge:SES mailer', fake: 'edge:Fake mailer' },
    wires: 'main-signup signup-mailer ?mailer-ses ?mailer-fake ?signup-ses ?main-ses ?main-fake',
    flows: [
      { name: 'Tied together', steps: [
        ['Signup creates its own mailer', 'new SesMailer() is written inside the class.', '~signup>ses=new SesMailer()', 'signup wait knows SES'],
        ['Now test it', 'Every test run sends real emails.', '!signup>ses=test@test', 'ses bad 400 emails sent'],
        ['Now change the provider', 'You must edit and re-test the signup rules, which have nothing to do with email.', '!signup>ses=replace', 'signup bad must change'],
      ] },
      { name: 'Handed in', steps: [
        ['Signup says what it needs', 'Something that can send().', 'signup>mailer=send()', 'signup ok knows no brand; mailer ok'],
        ['The start-up code picks one', 'It creates the real mailer and passes it in.', 'main>ses | main>signup=here it is', 'ses ok; main ok'],
        ['A test passes in a fake', 'It only remembers what it was told to send. Fast and quiet.', 'main>fake | main>signup=here it is', 'fake ok 1 saved'],
      ] },
    ],
  }),
  points: [
    ['Dependency inversion', 'The principle: both sides depend on an interface, and the interface belongs to the business side.'],
    ['Dependency injection', 'The technique: give an object its parts, usually in the constructor.'],
    ['Composition root', 'One place, near the start of the program, where everything is connected.'],
    ['A framework is optional', 'NestJS or Spring can do the wiring. Plain constructors work too.'],
  ],
  use: ['Databases, email, payments, clocks and random numbers', 'Anything you want to replace in a test', 'Outside companies that you may change'],
  avoid: ['An interface for every class', 'Passing ten dependencies. That class does too much', 'A global object where anyone can fetch anything'],
  say: 'The service gets its repository, mailer and clock through the constructor as interfaces. In production I pass the real ones and in tests small fakes, so the rules are tested in milliseconds with no database.',
  code: { title: 'The same rule, two mailers', text: `//@ ts
// The rule needs "something that can send". Nothing more.
interface Mailer {
  send(to: string, text: string): void;
}

//@ js
// A mailer is anything with send(to, text). The rule needs nothing more.

//@ all
// The business rule. It does not know who sends the mail.
class SignupService {
  private mailer: Mailer;

  constructor(mailer: Mailer) {
    this.mailer = mailer;
  }

  // Say welcome, whoever delivers it.
  signup(email: string) {
    this.mailer.send(email, "Welcome!");
  }
}

// For trying things out: print the mail.
class ConsoleMailer implements Mailer {
  // A real one would talk to a mail server here.
  send(to: string, text: string) {
    console.log(\`to \${to}: \${text}\`);
  }
}

// For tests: only remember who got a mail.
class FakeMailer implements Mailer {
  sent: string[];

  constructor() {
    this.sent = [];
  }

  // Nothing leaves the computer.
  send(to: string) {
    this.sent.push(to);
  }
}

const service = new SignupService(new ConsoleMailer());
service.signup("asha@example.com");

const fakeMailer = new FakeMailer();
const testService = new SignupService(fakeMailer);
testService.signup("test@example.com");
console.log("test passed:", fakeMailer.sent.length === 1);`, out: `to asha@example.com: Welcome!
test passed: true` },
  story: [
    ['💡🔩', 'A lamp screwed to the wall', 'Your lamp is wired into the wall. For another lamp you need an electrician.'],
    ['🔌', 'A plug and a socket', 'Now lamp and wall only agree on the shape of the plug. Neither knows the other.'],
    ['🧪', 'Test it on a battery', 'To try the lamp you plug it into a small battery box. No house needed.'],
  ],
  link: 'The wall is a real database or mail company, the plug shape is your interface, and the battery box is the fake you use in tests.',
  why: 'Your business rules are the most valuable part. If they call new SendGrid() inside, you cannot test them without sending mail, and you cannot change the company without editing them. Turn it around: the rules say what they need, and the details follow.',
  how: [
    ['The rules own the interface', 'SignupService needs Mailer { send(to, text) }. It is written in the words of the business, not of the mail company.'],
    ['The detail fits itself to it', 'class SesMailer implements Mailer. It knows the keys and the strange errors.'],
    ['Hand it in from outside', 'new SignupService(new SesMailer()). This is dependency injection.'],
    ['Wire everything in one place', 'At the start of the program, main() builds all objects and puts them together.'],
    ['In tests hand in a fake', 'A FakeMailer keeps the mails in a list, and the test looks at the list.'],
  ],
  example: ['A test for the sign-up', ['Before: the test needs the internet and a key, takes 2 seconds, and sends real mail.', 'After: const mail = new FakeMailer(); new SignupService(mail).signup("a@x.dev").', 'Check: mail.sent.length === 1.', 'It takes less than a millisecond and works on a train.', 'Changing the mail company: one new class and one line in main().']],
  real: [
    ['Spring, NestJS, Angular', 'Build and hand in objects for you.'],
    ['Time and chance', 'Hand in a clock and a dice, and tests always give the same result.'],
    ['Ports and adapters', 'The same idea for the whole program: rules inside, details outside.'],
  ],
  words: [
    ['Dependency', 'Something your class needs to do its job.'],
    ['Dependency injection', 'You get what you need from outside and do not make it yourself.'],
    ['Composition root', 'The one place where all objects are built and joined.'],
  ],
  oops: [
    ['"Inversion and injection are the same"', 'Inversion is the idea: both depend on an interface owned by the rules. Injection is one way to do it.'],
    ['An interface with sendViaSesV2()', 'Then the detail has leaked in. Name what the business needs: send().'],
  ],
  quiz: [
    ['Which line makes a class hard to test?', ['this.db = new PostgresClient()', 'constructor(private db: Orders) {}', 'return price * amount'], 'It builds the real database itself, so a test cannot put in a fake one.'],
    ['Who should own the Mailer interface?', ['The business code that uses it', 'The mail company', 'The database team'], 'That is the inversion: the detail follows the rules.'],
    ['Do you need a framework for this?', ['No, a constructor argument is enough', 'Yes, always', 'Only in TypeScript'], 'Frameworks help when there are hundreds of objects.'],
  ],
  remember: ['Rules say what they need, details follow.', 'Hand things in, do not build them inside.', 'If it is easy to fake, it is easy to test.'],
  questions: [
    ['Why "inversion"?', 'Normally the rules would point at the database code. With an interface owned by the rules, the database code points at them.'],
    ['Why inject a clock?', 'So a test can say "it is 31 December" instead of waiting for it.'],
  ],
  more: ['adapter', 'factory', 'interface-segregation', 'strategy'],
});
