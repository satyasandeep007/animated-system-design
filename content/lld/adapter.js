lesson({
  id: 'adapter', title: 'Adapter', line: 'Make a foreign shape fit your own',
  idea: 'Outside libraries have their own names, units and errors. Translate them in one place, at the edge.',
  stage: sketch({
    label: 'A checkout using two payment companies through adapters',
    map: ['. . a1 stripe', 'shop pay . .', '. . a2 razor'],
    tall: ['shop . pay', 'a1 . a2', 'stripe . razor'],
    boxes: { shop: ['service:Checkout', 'Speaks only your own language.'], pay: ['state:Payments', 'Your interface: charge(rupees).'], a1: ['edge:Adapter A', 'Turns rupees into paise and their errors into yours.'], a2: 'edge:Adapter B', stripe: ['client:Company A', 'createCharge({ amount_minor, currency })'], razor: ['client:Company B', 'pay(amountText, callback)'] },
    wires: 'shop-pay pay-a1 a1-stripe pay-a2 a2-razor ?shop-stripe',
    flows: [
      { name: 'Translate at the edge', steps: [
        ['Charge 500 rupees', 'The checkout uses your own words.', 'shop>pay>a1=500 rupees', 'shop ok; a1 wait translate'],
        ['Company A wants paise', 'The adapter multiplies by 100 and uses their field names.', 'a1>stripe=50000 minor', 'stripe ok charged'],
        ['Their reply, in your words', '"card_declined_v2" becomes "Declined".', 'stripe>a1>pay>shop=paid', 'a1 ok; shop ok paid'],
        ['Switch company', 'Write a second adapter. The checkout does not change.', 'shop>pay>a2>razor=500 rupees', 'a2 ok; razor ok charged'],
      ] },
      { name: 'Without it', steps: [
        ['Call the library directly', 'Their names spread through your code.', '~shop>stripe=createCharge', 'shop wait knows A'],
        ['They release version 3', 'Forty files change.', '!shop>stripe=createCharge?', 'shop bad 40 files; stripe - v3'],
      ] },
    ],
  }),
  points: [
    ['Your interface first', 'Write what your code would like to call, then make the library fit.'],
    ['Translate everything', 'Names, units, dates and errors. A half adapter leaks.'],
    ['No business rules', 'It only translates. Rules stay in the core.'],
    ['Also called', 'Wrapper, or a port with its adapter in hexagonal architecture.'],
  ],
  use: ['Payment, SMS, storage and map providers', 'Old code with a strange interface', 'Two systems that must look the same to you'],
  avoid: ['Letting types of the library appear in your interface', 'Wrapping your own well-shaped code'],
  say: 'Each provider sits behind an adapter that implements our own interface. Units, field names and errors are translated there, so changing the provider touches one file.',
  code: { title: 'One interface, one foreign library', text: `//@ ts
// What our own code wants to see.
interface PaymentGateway {
  charge(rupees: number): "paid" | "declined";
}

//@ js
// Our own code wants to see charge(rupees), with the answer "paid" or "declined".

//@ all
// A library we cannot change. It has other names, and it counts in paise.
const companyA = {
  // It answers with words of its own.
  createCharge(request: { amount_minor: number }) {
    const tooMuch = request.amount_minor > 100000;
    return { status: tooMuch ? "card_declined_v2" : "succeeded" };
  },
};

// Speaks our language on one side and theirs on the other.
class CompanyAAdapter implements PaymentGateway {
  // Translate the amount on the way in and the answer on the way out.
  charge(rupees: number) {
    const paise = Math.round(rupees * 100);
    const reply = companyA.createCharge({ amount_minor: paise });
    return reply.status === "succeeded" ? "paid" : "declined";
  }
}

const payments: PaymentGateway = new CompanyAAdapter();
console.log(payments.charge(500), payments.charge(5000));`, out: 'paid declined' },
  story: [
    ['🔌🌍', 'Travelling with a charger', 'Your plug does not fit the wall in another country. Both are fine, they just have different shapes.'],
    ['🧩', 'A small piece in between', 'A travel adapter has your shape on one side and theirs on the other.'],
    ['📱', 'Nothing else changes', 'You do not rebuild the hotel and you do not cut your cable.'],
  ],
  link: 'Your plug is the interface your code expects, the wall is somebody else\'s library, and the travel adapter is a small class that translates.',
  why: 'You often use code that you cannot change: an old system, a payment company, a library. Its names, units and errors are not yours. If you call it directly from everywhere, its shape spreads through your whole program. An adapter keeps the strange shape in one file.',
  how: [
    ['Write down what you want', 'interface Payments { charge(rupees): Receipt }. Your words, your units.'],
    ['Wrap the foreign thing', 'class AcmeAdapter implements Payments has the foreign object as a private field.'],
    ['Translate the call', 'charge(500) becomes acme.make_payment({ amount_paise: 50000 }).'],
    ['Translate the answer and the errors', 'Their code "E51" becomes your NotEnoughMoney. Nobody outside ever sees E51.'],
    ['Use it like any other', 'The checkout gets a Payments and does not know who is behind it.'],
  ],
  example: ['Changing the payment company', ['Without: acme.make_payment appears in 23 files. All 23 change.', 'Each must remember that Acme counts in paise. One forgets, and a customer pays 100 times too much.', 'With: write NewCoAdapter, one file of 60 lines.', 'Change one line where the objects are built.', '23 files stay as they are.']],
  real: [
    ['Database drivers', 'One way to ask, many databases behind it.'],
    ['Old systems', 'An adapter hides an old XML service behind clean methods.'],
    ['Tests', 'The fake used in tests is one more class behind the same interface.'],
  ],
  words: [
    ['Target', 'The interface your code wants.'],
    ['Adaptee', 'The foreign class that does the work.'],
    ['Anti-corruption layer', 'The same idea for a whole system: foreign ideas do not get into yours.'],
  ],
  oops: [
    ['Business rules inside the adapter', 'It only translates. Rules belong in your own classes, or they are lost when you change the company.'],
    ['Letting their types out', 'If charge() returns an AcmeResponse, the shape has leaked. Return your own type.'],
  ],
  quiz: [
    ['What does an adapter change?', ['The shape of the interface', 'What the work does', 'The speed'], 'The same work with a different plug.'],
    ['Where does the change from rupees to paise belong?', ['In the adapter', 'In each caller', 'In the database'], 'In one place nobody can forget it.'],
    ['Adapter or facade: a library has the right features but the wrong method names. Which one?', ['Adapter', 'Facade', 'Neither'], 'A facade makes many things simple. An adapter makes one thing fit.'],
  ],
  remember: ['Translate and do nothing else.', 'Your words outside, theirs inside.', 'One file changes when they change.'],
  questions: [
    ['Adapter, facade, decorator or proxy?', 'Adapter changes the shape. Facade makes something big simple. Decorator adds behaviour with the same shape. Proxy controls access with the same shape.'],
    ['Where should the tests be?', 'Test the core with a fake. Test the adapter against the sandbox of the provider, because that is where surprises are.'],
  ],
  more: ['facade', 'decorator', 'proxy', 'dependency-inversion'],
});
