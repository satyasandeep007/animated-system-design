lesson({
  id: 'factory', title: 'Factory', line: 'One place that decides which object to create',
  idea: 'Callers say what they want. The factory knows which class that is and how to build it.',
  stage: sketch({
    label: 'A factory creating different notification senders',
    map: ['. . email', 'order factory sms', '. . push'],
    boxes: { order: 'client:Order code', factory: ['service:SenderFactory', 'A map from a name to a way of making it.'], email: 'edge:EmailSender', sms: 'edge:SmsSender', push: 'edge:PushSender' },
    wires: 'order-factory factory-email factory-sms factory-push ?order-email ?order-sms',
    flows: [
      { name: 'With a factory', steps: [
        ['I need "sms"', 'The caller has a word from the settings of the user.', 'order>factory=sms', 'factory wait sms?'],
        ['Make it properly', 'It needs a key, a sender number and a timeout. Only the factory knows that.', 'factory>sms=new, with key', 'sms ok ready'],
        ['Hand it back as a Sender', 'The caller does not learn which class it got.', 'factory>order=a Sender', 'order ok send()'],
        ['Add push next year', 'One line in the map. All callers stay as they are.', 'factory>push=new line', 'push ok added'],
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
  say: 'The channel comes from the settings of the user, so a factory maps the name to a sender. An unknown name fails right there with a clear message, and a new channel is one entry in the map.',
  code: { title: 'A map is enough', text: `interface Sender { send(text: string): string; }
class EmailSender implements Sender { send(t: string) { return 'email: ' + t; } }
class SmsSender implements Sender { send(t: string) { return 'sms: ' + t.slice(0, 160); } }

const makers: Record<string, () => Sender> = {
  email: () => new EmailSender(),
  sms: () => new SmsSender(),
};
function makeSender(channel: string): Sender {
  const make = makers[channel];
  if (!make) throw new Error('Unknown channel: ' + channel);
  return make();
}

console.log(makeSender('sms').send('Your order is here'));
try { makeSender('pigeon'); } catch (e) { console.log((e as Error).message); }`, out: `sms: Your order is here
Unknown channel: pigeon` },
  questions: [
    ['Factory or dependency injection?', 'Injection hands you an object decided at start-up. A factory decides while the program runs. You often inject a factory.'],
    ['Factory or builder?', 'A factory chooses which kind. A builder puts together one complicated thing step by step.'],
  ],
  more: ['builder', 'strategy', 'open-closed', 'parking-lot'],
});
