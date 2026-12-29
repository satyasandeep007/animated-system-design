lesson({
  id: 'oop', title: 'The four ideas of OOP', line: 'Hide, simplify, share and swap',
  idea: 'Encapsulation, abstraction, inheritance and polymorphism. All four are about changing one part without breaking the rest.',
  stage: sketch({
    label: 'A shop paying through two kinds of payment method',
    map: ['. . card', 'shop method .', '. . wallet'],
    boxes: { shop: ['client:Shop', 'Only knows that a payment method can pay.'], method: ['state:PaymentMethod', 'An interface: a promise about what you can call, with no code inside.'], card: ['service:Card', 'Keeps its number private.'], wallet: ['service:Wallet', 'Keeps its balance private. The only way to lower it is to pay.'] },
    wires: 'shop-method method-card method-wallet',
    flows: [
      { name: 'Hide (encapsulation)', steps: [
        ['Set the balance directly?', 'If any code could do this, a bug anywhere could create money.', '!shop>method>wallet=balance = 999', 'wallet bad private'],
        ['Go through a method', 'pay() checks the rules first. The object is always in a valid state.', 'shop>method>wallet=pay(30)', 'wallet ok 100 to 70'],
      ] },
      { name: 'Simplify (abstraction)', steps: [
        ['The shop calls pay()', 'It does not know about card networks, tokens or retries.', 'shop>method=pay(30)', 'method ok one method'],
        ['The hard part is behind it', 'It can change completely, and the shop will not notice.', 'method>card=lots of steps', 'card ok paid'],
      ] },
      { name: 'Swap (polymorphism)', steps: [
        ['Same call, card', 'The object decides what happens.', 'shop>method>card=pay(30)', 'card ok charged'],
        ['Same call, wallet', 'The shop has no "if card, else if wallet". A new method needs no change here.', 'shop>method>wallet=pay(30)', 'wallet ok 70 left'],
      ] },
    ],
  }),
  points: [
    ['Encapsulation', 'Keep data private and change it through methods that protect the rules.'],
    ['Abstraction', 'Show what it does and hide how.'],
    ['Inheritance', 'A class takes over the code of another. Useful for a real "is a", and easy to overuse.'],
    ['Polymorphism', 'Different objects answer the same call in their own way.'],
  ],
  use: ['Objects that have rules to protect', 'Several versions of the same behaviour', 'Code that many people will change'],
  avoid: ['A getter and setter for every field. That hides nothing', 'Deep family trees of classes', 'Classes for something a small function can do'],
  say: 'I keep state private and change it through methods that check the rules. Callers depend on a small interface, so I can add a new payment method without touching the checkout.',
  code: { title: 'All four in one place', text: `//@ ts
// Abstraction: we only say what a payment method can do.
interface PaymentMethod {
  pay(amount: number): string;
}

//@ js
// Abstraction: every payment method has pay(amount). How it works inside is its own business.

//@ all
// Encapsulation: the balance only changes through pay().
class Wallet implements PaymentMethod {
//@ ts
  private balance: number;

//@ js
  #balance; // the # means: nobody can reach it from outside

//@ all
  constructor(balance: number) {
//@ ts
    this.balance = balance;
//@ js
    this.#balance = balance;
//@ all
  }

  // The only way to take money out, with its check.
  pay(amount: number) {
//@ ts
    if (amount > this.balance) return "not enough money";

    this.balance -= amount;
    return \`paid, \${this.balance} left\`;
//@ js
    if (amount > this.#balance) return "not enough money";

    this.#balance -= amount;
    return \`paid, \${this.#balance} left\`;
//@ all
  }
}

// Another way to pay, used in the same way.
class Card implements PaymentMethod {
  // The card company does the work.
  pay(amount: number) {
    return \`charged \${amount}\`;
  }
}

// Inheritance: everything a card can do, and a bit more.
class CashbackCard extends Card {
  // Use the normal card, then add the cashback.
  pay(amount: number) {
    return \`\${super.pay(amount)}, \${amount / 10} back\`;
  }
}

// Polymorphism: one call, and each object answers in its own way.
const methods: PaymentMethod[] = [new Wallet(100), new Card(), new CashbackCard()];

for (const method of methods) {
  console.log(method.pay(30));
}`, out: `paid, 70 left
charged 30
charged 30, 3 back` },
  story: [
    ['🚗', 'Driving a car', 'You turn the wheel and press the pedal. You do not touch the engine, and it is good that you cannot.'],
    ['📋', 'All cars feel the same', 'Rent any car and you can drive it. Wheel, pedals, done. You never read about its engine.'],
    ['🔋⛽', 'Different inside', 'One burns petrol, one uses a battery. You press the same pedal, and each does it in its own way.'],
  ],
  link: 'The closed bonnet is encapsulation. The simple controls are abstraction. The same pedal with different engines is polymorphism. "A van is a car with more room" is inheritance.',
  why: 'In a small program any code can change any data. In a large one that becomes a nightmare: a wrong balance could come from a hundred places. Objects put data together with the rules for it. Then there is one place to look and one place to change.',
  how: [
    ['Encapsulation: hide and protect', 'The balance is private. The only way to change it is withdraw(), and that checks the rules. So the balance can never be wrong.'],
    ['Abstraction: show only what matters', 'The caller sees pay(amount). How the bank is called, with which retries, stays inside.'],
    ['Inheritance: share what is common', 'SavingsAccount takes everything from Account and adds interest. Use it only if it truly is a kind of account.'],
    ['Polymorphism: one call, many forms', 'A list of shapes, and you call area() on each. The circle and the square each know their own way. No if (type === ...) anywhere.'],
  ],
  example: ['A bank account, without and with rules', ['Without: anyone writes account.balance = -500, and nobody notices.', 'You search 40 files to find who did it.', 'With: balance is private and withdraw(500) throws "not enough money".', 'There is one method to read, one to test and one to fix.', 'Four words, one goal: change one part without breaking the rest.']],
  real: [
    ['Lists in every language', 'push() and length are all you need. How memory grows is hidden.'],
    ['Payment by card, UPI or wallet', 'One interface, several classes. The checkout does not care.'],
    ['Screens and buttons', 'Every button is a kind of view, and each draws itself.'],
  ],
  words: [
    ['Class and object', 'A class is the plan, an object is one thing built from it.'],
    ['Interface', 'A list of methods that a class promises to have.'],
    ['Override', 'A child class gives its own version of a method.'],
  ],
  oops: [
    ['Private fields with a setter for each', 'That is the same as public. Offer actions such as withdraw(), not setBalance().'],
    ['Naming the four words without an example', 'Give one short example for each, best all four from the same system.'],
  ],
  quiz: [
    ['balance is private and only withdraw() can change it. Which idea is this?', ['Encapsulation', 'Inheritance', 'Polymorphism'], 'Data and its rules are kept together, and nobody can go around them.'],
    ['You call send() on a list with email and SMS senders and each does its own thing. What is it?', ['Polymorphism', 'Encapsulation', 'A constructor'], 'The same call takes many forms.'],
    ['When is inheritance right?', ['When the child truly is a kind of the parent', 'When two classes share a few lines', 'Always, to save code'], 'For shared lines, a helper object that both use is better.'],
  ],
  remember: ['Hide data and offer actions.', 'Callers see what, not how.', 'One call, many forms, instead of many ifs.'],
  questions: [
    ['Abstraction or encapsulation?', 'Abstraction is about the outside: a simple picture of what it does. Encapsulation is about the inside: nobody else can touch the data.'],
    ['Interface or abstract class?', 'An interface only promises methods. An abstract class can also share code and fields. Start with an interface.'],
  ],
  more: ['composition', 'open-closed', 'strategy'],
});
