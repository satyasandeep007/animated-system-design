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
  code: { title: 'The same rule, two mailers', text: `interface Mailer { send(to: string, text: string): void; }

class SignupService {
  constructor(private mailer: Mailer) {}
  signup(email: string) { this.mailer.send(email, 'Welcome!'); }
}

class ConsoleMailer implements Mailer {
  send(to: string, text: string) { console.log('to', to + ':', text); }
}
class FakeMailer implements Mailer {
  sent: string[] = [];
  send(to: string) { this.sent.push(to); }
}

new SignupService(new ConsoleMailer()).signup('asha@example.com');

const fake = new FakeMailer();
new SignupService(fake).signup('test@example.com');
console.log('test passed:', fake.sent.length === 1);`, out: `to asha@example.com: Welcome!
test passed: true` },
  questions: [
    ['Why "inversion"?', 'Normally the rules would point at the database code. With an interface owned by the rules, the database code points at them.'],
    ['Why inject a clock?', 'So a test can say "it is 31 December" instead of waiting for it.'],
  ],
  more: ['adapter', 'factory', 'interface-segregation', 'strategy'],
});
