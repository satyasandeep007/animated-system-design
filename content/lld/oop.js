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
  code: { title: 'All four in one place', text: `interface PaymentMethod { pay(amount: number): string; }   // abstraction

class Wallet implements PaymentMethod {
  constructor(private balance: number) {}                  // encapsulation
  pay(amount: number) {
    if (amount > this.balance) return 'not enough money';
    this.balance -= amount;
    return 'paid, ' + this.balance + ' left';
  }
}
class Card implements PaymentMethod {
  pay(amount: number) { return 'charged ' + amount; }
}
class CashbackCard extends Card {                          // inheritance
  pay(amount: number) { return super.pay(amount) + ', ' + amount / 10 + ' back'; }
}

const methods: PaymentMethod[] = [new Wallet(100), new Card(), new CashbackCard()];
for (const m of methods) console.log(m.pay(30));           // polymorphism`, out: `paid, 70 left
charged 30
charged 30, 3 back` },
  questions: [
    ['Abstraction or encapsulation?', 'Abstraction is about the outside: a simple picture of what it does. Encapsulation is about the inside: nobody else can touch the data.'],
    ['Interface or abstract class?', 'An interface only promises methods. An abstract class can also share code and fields. Start with an interface.'],
  ],
  more: ['composition', 'open-closed', 'strategy'],
});
