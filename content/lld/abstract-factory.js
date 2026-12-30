lesson({
  id: 'abstract-factory', title: 'Abstract factory', line: 'Make a whole set of parts that belong together',
  idea: 'One factory object makes every part of one family, so a caller can never mix parts from two families.',
  stage: sketch({
    label: 'A checkout getting a matching charger and refunder for one way to pay',
    map: ['. card', 'app factory', '. upi'],
    boxes: { app: 'client:Checkout', factory: ['service:Kit picker', 'Turns a word like "upi" into one kit.'], card: ['state:Card kit', 'Makes a card charger and a card refunder.'], upi: ['state:UPI kit', 'Makes a UPI charger and a UPI refunder.'] },
    wires: 'app-factory factory-card factory-upi ?app-card',
    flows: [
      { name: 'One kit', steps: [
        ['The customer picks UPI', 'Checkout only knows the word from the screen.', 'app>factory=upi', 'factory wait which kit?'],
        ['Get the whole family', 'The UPI kit makes both parts, and both speak UPI.', 'factory>upi=make both', 'upi ok charge + refund'],
        ['Use the pair', 'Charge now, refund next week, with parts that fit.', 'app>factory>upi=charge 500', 'upi ok paid'],
        ['A new way to pay', 'Add one kit class. Checkout does not change.', 'factory>card=new kit later', 'card ok same shape'],
      ] },
      { name: 'Without it', steps: [
        ['Parts made one by one', 'Someone builds a card refunder for a UPI payment.', '!app>card=refund UPI pay', 'card bad wrong family'],
        ['Found in production', 'The refund goes to a card that was never charged.', '!app>card=error', 'app bad support call'],
      ] },
    ],
  }),
  points: [
    ['A family of parts', 'Charger and refunder, or button and menu: parts that only work with their own kind.'],
    ['One object per family', 'CardKit and UpiKit both have the same methods.'],
    ['Chosen once', 'Pick the kit at the start, then every part comes from it.'],
    ['Factory method inside', 'Each method of the kit is a small factory method.'],
  ],
  use: ['Parts that must match, such as one provider, one theme or one database', 'Swapping a whole family in tests, with a fake kit', 'Many places that create several related parts'],
  avoid: ['Only one product to make, where a simple factory is enough', 'Families that keep gaining new kinds of part, since every kit must change'],
  say: 'Each payment method gives a kit with a charger, a refunder and a status checker. Checkout picks the kit once from the method on the order, so a UPI payment can never be refunded by the card code.',
  code: { title: 'One kit per way to pay', text: `//@ ts
// Takes money.
interface Charger {
  charge(amount: number): string;
}

// Gives money back.
interface Refunder {
  refund(id: string): string;
}

// Makes a matching pair for one way to pay.
interface PaymentKit {
  charger(): Charger;
  refunder(): Refunder;
}

//@ all
// Everything for card payments.
class CardKit implements PaymentKit {
  // Charges a card.
  charger(): Charger {
    return { charge: (amount: number) => \`card charged \${amount}\` };
  }

  // Refunds to the same card.
  refunder(): Refunder {
    return { refund: (id: string) => \`card refund \${id}\` };
  }
}

// Everything for UPI payments.
class UpiKit implements PaymentKit {
  // Asks the bank app to approve.
  charger(): Charger {
    return { charge: (amount: number) => \`upi collect \${amount}\` };
  }

  // Sends the money back to the same account.
  refunder(): Refunder {
    return { refund: (id: string) => \`upi refund \${id}\` };
  }
}

// Picks the whole family from one word.
function kitFor(method: string): PaymentKit {
  if (method === "card") return new CardKit();
  if (method === "upi") return new UpiKit();
  throw new Error("unknown method " + method);
}

const kit = kitFor("upi");
console.log(kit.charger().charge(500));
console.log(kit.refunder().refund("u-1"));
console.log(kitFor("card").charger().charge(200));`, out: `upi collect 500
upi refund u-1
card charged 200` },
  story: [
    ['🪑', 'Buying a dining set', 'You pick "oak" once, and the table and all six chairs come in oak.'],
    ['🚫', 'No odd chairs', 'Nobody hands you one plastic chair with an oak table.'],
    ['🆕', 'A new style next year', 'The shop adds "walnut". You still say one word.'],
  ],
  link: 'The style is the kit, and the table and chairs are the parts. Picking the style once keeps every part in the same family.',
  why: 'Some objects only work with their own kind. A refund must go through the same provider as the charge, and a dark button needs a dark menu. If each part is built in a different file, sooner or later someone mixes two families. An abstract factory makes mixing impossible, because all parts come from one object.',
  how: [
    ['List the parts', 'Charger, Refunder, StatusChecker.'],
    ['Write the kit interface', 'One method for each part: charger(), refunder(), status().'],
    ['One kit class per family', 'CardKit, UpiKit, and a FakeKit for tests.'],
    ['Pick the kit once', 'A small simple factory turns "upi" into new UpiKit().'],
    ['Pass the kit around', 'Code asks the kit for parts, never calls new on a part.'],
  ],
  example: ['Adding net banking', ['Today there are 2 kits with 3 parts each, so 6 small classes.', 'Net banking adds 1 kit with 3 parts.', 'Checkout, refunds and reports do not change at all.', 'But adding a fourth part, such as "cancel", means 3 kits change.', 'So it suits many families with a fixed set of parts.']],
  real: [
    ['UI toolkits', 'A theme gives buttons, menus and dialogs that look alike.'],
    ['Database drivers', 'A driver gives a connection, a command and a reader that work together.'],
    ['Cloud tools', 'One provider object gives storage, queue and secret clients for the same account.'],
  ],
  words: [
    ['Abstract factory', 'An object that makes several related parts.'],
    ['Product family', 'Parts that are made to work together.'],
    ['Concrete factory', 'One real kit, such as CardKit.'],
  ],
  oops: [
    ['Calling new on a part anyway', 'Then the guarantee is gone. Parts must come from the kit.'],
    ['A kit for a single product', 'That is just a factory. Use the simpler name and code.'],
  ],
  quiz: [
    ['What problem does it solve?', ['Mixing parts from two families', 'Slow object creation', 'Too many threads'], 'All parts come from one kit, so they always match.'],
    ['What is costly to add?', ['A new kind of part', 'A new family', 'A new caller'], 'Every kit must learn the new part.'],
    ['How do tests use it?', ['They pass a fake kit', 'They change the database', 'They skip the factory'], 'One fake kit replaces the whole family at once.'],
  ],
  remember: ['A kit makes a set of parts that match.', 'Pick the kit once.', 'New family is cheap, new part is not.'],
  questions: [
    ['Factory method or abstract factory?', 'A factory method makes one product. An abstract factory groups several factory methods so the products match.'],
    ['Where would you use it in a payment system?', 'One kit per provider, with charge, refund and status parts, so refunds always use the provider that took the money.'],
  ],
  more: ['factory', 'builder', 'dependency-inversion', 'bridge'],
});
