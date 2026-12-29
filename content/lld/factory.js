lesson({
  id: 'factory', title: 'Factory', line: 'One place that decides which object to create',
  idea: 'Callers say what they want. The factory knows which class that is and how to build it.',
  stage: sketch({
    label: 'A factory creating different notification senders',
    map: ['. . email', 'order factory sms', '. . push'],
    boxes: { order: 'client:Order code', factory: ['service:SenderFactory', 'The only place that knows the classes.'], email: 'edge:EmailSender', sms: 'edge:SmsSender', push: 'edge:PushSender' },
    wires: 'order-factory factory-email factory-sms factory-push ?order-email ?order-sms',
    flows: [
      { name: 'With a factory', steps: [
        ['I need "sms"', 'The caller has a word from the settings of the user.', 'order>factory=sms', 'factory wait sms?'],
        ['Make it properly', 'It needs a key, a sender number and a timeout. Only the factory knows that.', 'factory>sms=new, with key', 'sms ok ready'],
        ['Hand it back as a Sender', 'The caller does not learn which class it got.', 'factory>order=a Sender', 'order ok send()'],
        ['Add push next year', 'One new case in the factory. All callers stay as they are.', 'factory>push=new case', 'push ok added'],
      ] },
      { name: 'Without one', steps: [
        ['new SmsSender(key, from, 3000)', 'Written in the order code.', '~order>sms=new', 'sms wait copy 1'],
        ['And in eleven other files', 'Now the constructor needs one more value.', '!order>email=new', 'email bad 12 files; sms bad 12 files'],
      ] },
    ],
  }),
  points: [
    ['Simple factory', 'A function or map that returns the right object. Enough in most cases.'],
    ['Factory method', 'A base class has a create() step, and subclasses decide what it makes.'],
    ['Abstract factory', 'Makes a whole matching set, such as all parts of a dark theme.'],
    ['Return the interface', 'If callers see the concrete class, they will start to depend on it.'],
  ],
  use: ['The class depends on data or settings', 'Building it takes several steps', 'Many places need the same kind of object'],
  avoid: ['A factory that only calls new with no choice to make', 'Business rules inside the factory'],
  say: 'The channel comes from the settings of the user, so a factory maps the name to a sender. An unknown name fails right there with a clear message, and a new channel is one new case in the factory.',
  code: { title: 'One place that knows the classes', text: `//@ ts
// What every sender can do.
interface Sender {
  send(text: string): string;
}

//@ all
// Sends an email.
class EmailSender implements Sender {
  // An email has room for everything.
  send(text: string) {
    return \`email: \${text}\`;
  }
}

// Sends an SMS.
class SmsSender implements Sender {
  // An SMS has room for 160 letters.
  send(text: string) {
    return \`sms: \${text.slice(0, 160)}\`;
  }
}

// The only place that knows the classes.
class SenderFactory {
  // From a word to the right object.
  static create(channel: string): Sender {
    switch (channel) {
      case "email":
        return new EmailSender();
      case "sms":
        return new SmsSender();
      default:
        throw new Error(\`Unknown channel: \${channel}\`);
    }
  }
}

const sender = SenderFactory.create("sms");
console.log(sender.send("Your order is here"));

try {
  SenderFactory.create("pigeon");
} catch (err) {
  console.log((err as Error).message);
}`, out: `sms: Your order is here
Unknown channel: pigeon` },
  story: [
    ['🍕📞', 'Ordering a pizza', 'You say "a Margherita, please". You do not say how to make the dough.'],
    ['👨‍🍳', 'The kitchen knows', 'It picks the right things, uses the right oven and hands you a pizza.'],
    ['🆕', 'New on the menu', 'A new pizza needs a new recipe in the kitchen. You still order in the same way.'],
  ],
  link: 'Your order is the name you pass in, the kitchen is the factory, and "a pizza" is the interface you get back.',
  why: 'If you write new EmailSender(host, port, key) in twenty places, all twenty know the class and how to build it. When the constructor changes, you edit twenty files. A factory keeps the choice and the building in one place.',
  how: [
    ['Agree on what comes back', 'interface Sender { send(to, text) }. Every sender has it.'],
    ['Choose by a name', 'SenderFactory.create("sms") picks the class with a switch. A map from names to functions works just as well.'],
    ['Build it completely', 'Keys, addresses and defaults are set here. The caller gets something that is ready to use.'],
    ['Unknown name? Say so', 'Throw an error that lists the known names. Do not return null.'],
    ['Three levels', 'Simple factory: one function. Factory method: child classes decide what to make. Abstract factory: makes a matching set, such as button and menu for one theme.'],
  ],
  example: ['Add push messages', ['Without: find 20 places with if (type === "email") and add a branch to each.', 'With: write PushSender and add one line: senders.push = () => new PushSender(key).', 'The 20 places still say createSender(user.channel).', 'One new class, one new line, zero edits elsewhere.']],
  real: [
    ['document.createElement("div")', 'You give a name and get the right kind of element.'],
    ['Loggers', 'getLogger("orders") builds or finds the right one.'],
    ['Database drivers', 'Chosen by the start of the address, such as postgres://.'],
  ],
  words: [
    ['Simple factory', 'A function that picks the class and builds the object.'],
    ['Factory method', 'A method that child classes override to make their own kind.'],
    ['Abstract factory', 'An object that makes several things that fit together.'],
  ],
  oops: [
    ['A factory for a class with one version', 'new Order(items) is fine. Add a factory when there is a choice, or when building is complicated.'],
    ['Returning the concrete type', 'Return the interface, or callers will use details of one class.'],
  ],
  quiz: [
    ['What should the caller know?', ['Only the interface and a name', 'Every class', 'The keys and addresses'], 'The rest is the business of the factory.'],
    ['You need a dark button with a dark menu, and light with light. Which kind?', ['Abstract factory', 'Simple factory', 'Singleton'], 'It makes sets that belong together, so nothing gets mixed.'],
    ['When is a factory too much?', ['There is one class and it is easy to build', 'There are five classes', 'The class is chosen by a setting'], 'Then new is clear and short.'],
  ],
  remember: ['The caller says what, the factory knows how.', 'Return an interface.', 'Use it when there is a choice to make.'],
  questions: [
    ['Factory or dependency injection?', 'Injection hands you an object decided at start-up. A factory decides while the program runs. You often inject a factory.'],
    ['Factory or builder?', 'A factory chooses which kind. A builder puts together one complicated thing step by step.'],
  ],
  more: ['builder', 'strategy', 'open-closed', 'parking-lot'],
});
