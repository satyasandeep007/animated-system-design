lesson({
  id: 'bridge', title: 'Bridge', line: 'Split two things that change on their own into two class trees',
  idea: 'When a class changes along two lines, such as what is sent and how it is sent, give each line its own classes and join them with a field.',
  stage: sketch({
    label: 'Messages that hold a channel instead of one class for every pair',
    map: ['alert . email', 'app msg .', 'receipt . sms'],
    tall: ['alert receipt', 'app msg', 'email sms'],
    boxes: { app: 'client:App', msg: ['service:Message', 'Knows what to say. Holds a channel.'], alert: ['state:Alert', 'Short and urgent.'], receipt: ['state:Receipt', 'Long, with the amounts.'], email: ['edge:Email', 'Knows how to deliver.'], sms: ['edge:SMS', 'Knows how to deliver.'] },
    wires: 'app-msg msg-alert msg-receipt msg-email msg-sms',
    flows: [
      { name: 'With a bridge', steps: [
        ['Pick what to send', 'A receipt, with the amount and the time.', 'app>msg>receipt=receipt', 'receipt ok text ready'],
        ['Pick how to send', 'The message holds a channel object.', 'msg>email=deliver', 'email ok sent'],
        ['Same message, other channel', 'Swap the channel. The receipt class stays.', 'msg>sms=deliver', 'sms ok sent'],
        ['Add push later', 'One new channel class works with every message.', 'msg>sms=+ push', 'msg ok 2 + 3 classes'],
      ] },
      { name: 'Without it', steps: [
        ['A class for every pair', 'AlertEmail, AlertSms, ReceiptEmail, ReceiptSms.', '~app>msg=4 classes', 'msg wait 2 x 2'],
        ['Add push and a reminder', 'Now 3 x 3 = 9 classes, mostly copied.', '!msg>alert=9 classes', 'msg bad grows fast'],
      ] },
    ],
  }),
  points: [
    ['Two directions of change', 'What it is, and how it is done.'],
    ['Joined by a field', 'The message has a channel, it does not extend one.'],
    ['Sum, not product', '3 messages and 3 channels are 6 classes, not 9.'],
    ['Decided early', 'Bridge is a design choice made up front. Adapter fixes a mismatch later.'],
  ],
  use: ['Classes that multiply as pairs, such as shape and colour or report and format', 'Code that must run on several platforms or drivers', 'Both sides need to grow without touching each other'],
  avoid: ['Only one direction really changes', 'Two small cases where an if is clearer'],
  say: 'A notification has a type and a channel, and both keep growing. So the type holds a channel object. Adding WhatsApp is one channel class, and every notification type can use it at once.',
  code: { title: 'A message that holds a channel', text: `//@ ts
// How a text is delivered.
interface Channel {
  deliver(to: string, text: string): string;
}

//@ all
// Delivers by email.
class Email implements Channel {
  // Sends one email.
  deliver(to: string, text: string) {
    return \`email to \${to}: \${text}\`;
  }
}

// Delivers by SMS, cut to fit.
class Sms implements Channel {
  // Sends one short text.
  deliver(to: string, text: string) {
    return \`sms to \${to}: \${text.slice(0, 19)}\`;
  }
}

// What to say. It does not care how it is sent.
class Receipt {
  private channel: Channel;

  constructor(channel: Channel) {
    this.channel = channel;
  }

  // Builds the words, then hands them to the channel.
  send(to: string, amount: number) {
    return this.channel.deliver(to, \`You paid \${amount}. Thank you for shopping.\`);
  }
}

console.log(new Receipt(new Email()).send("asha", 499));
console.log(new Receipt(new Sms()).send("asha", 499));`, out: `email to asha: You paid 499. Thank you for shopping.
sms to asha: You paid 499. Thank` },
  story: [
    ['📺', 'A TV and its remote', 'Any remote can work any TV that follows the same signals.'],
    ['🔁', 'Change one side', 'A new remote with a voice button works with your old TV.'],
    ['🆕', 'Or the other', 'A new TV works with the remote you already have.'],
  ],
  link: 'The remote is the message side and the TV is the channel side. The signal they share is the bridge between them.',
  why: 'Inheritance only grows in one direction. When a class must vary in two ways at once, every new option on one side multiplies the classes on the other. Bridge cuts the class into two trees that hold each other, so each side grows by adding, not multiplying.',
  how: [
    ['Find the two directions', 'What it does (receipt, alert) and how it does it (email, SMS).'],
    ['Make the "how" an interface', 'Channel with deliver(to, text).'],
    ['Give the "what" a field', 'Receipt has a channel and calls it.'],
    ['Grow each side alone', 'New channels and new messages never touch each other.'],
    ['Wire them outside', 'A factory or the caller picks the pair.'],
  ],
  example: ['Counting classes', ['4 message types and 4 channels.', 'One class per pair: 4 x 4 = 16 classes.', 'With a bridge: 4 + 4 = 8 classes.', 'Add a fifth channel: 4 more classes without it, 1 with it.', 'The gap grows with every option.']],
  real: [
    ['Database drivers', 'Your data code talks to a driver interface, and each database ships a driver.'],
    ['Graphics', 'A shape draws through a renderer, which may be a screen or a printer.'],
    ['Logging', 'A logger formats lines and hands them to a writer: file, console or network.'],
  ],
  words: [
    ['Abstraction', 'The side your code uses, such as Receipt.'],
    ['Implementor', 'The side that does the low level work, such as Channel.'],
    ['Class explosion', 'Classes multiplying as pairs of options.'],
  ],
  oops: [
    ['Calling it a bridge with one side', 'If only the channel changes, this is just strategy.'],
    ['Leaking channel details upward', 'If Receipt checks "is this SMS?", the split is broken.'],
  ],
  quiz: [
    ['What sign tells you to use a bridge?', ['Classes named as pairs, like ReceiptSms', 'A slow database', 'A single long method'], 'Pair names show two directions of change.'],
    ['How is it different from adapter?', ['Bridge is planned up front, adapter fixes a mismatch later', 'Adapter is faster', 'They are the same'], 'Adapter makes an old class fit. Bridge keeps two new ones apart.'],
    ['How many classes for 3 messages and 3 channels?', ['6', '9', '3'], 'Each side has its own 3 classes.'],
  ],
  remember: ['Two directions, two trees.', 'Join them with a field.', 'Options add, they do not multiply.'],
  questions: [
    ['Bridge or strategy?', 'They look alike in code. Strategy swaps one algorithm. Bridge is for a whole class that varies in two directions, and both sides have their own subclasses.'],
    ['Where have you seen it?', 'A notification system where the type and the channel are separate, or a report that can be written as PDF or CSV.'],
  ],
  more: ['adapter', 'strategy', 'composition', 'abstract-factory'],
});
