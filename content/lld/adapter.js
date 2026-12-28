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
  code: { title: 'One interface, one foreign library', text: `interface Payments { charge(rupees: number): 'paid' | 'declined'; }

// A library we cannot change
const companyA = {
  createCharge: (o: { amount_minor: number }) => ({ status: o.amount_minor > 100000 ? 'card_declined_v2' : 'succeeded' }),
};

class CompanyAAdapter implements Payments {
  charge(rupees: number) {
    const reply = companyA.createCharge({ amount_minor: Math.round(rupees * 100) });
    return reply.status === 'succeeded' ? 'paid' : 'declined';
  }
}

const payments: Payments = new CompanyAAdapter();
console.log(payments.charge(500), payments.charge(5000));`, out: 'paid declined' },
  questions: [
    ['Adapter, facade, decorator or proxy?', 'Adapter changes the shape. Facade makes something big simple. Decorator adds behaviour with the same shape. Proxy controls access with the same shape.'],
    ['Where should the tests be?', 'Test the core with a fake. Test the adapter against the sandbox of the provider, because that is where surprises are.'],
  ],
  more: ['facade', 'decorator', 'proxy', 'dependency-inversion'],
});
