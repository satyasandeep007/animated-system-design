lesson({
  id: 'facade', title: 'Facade', line: 'One simple door in front of a complicated system',
  idea: 'Callers want "place the order". They should not have to know the five parts and the right order to call them.',
  stage: sketch({
    label: 'Checkout code calling one facade in front of three parts',
    map: ['web . stock', '. facade pay', 'phone . ship'],
    boxes: { web: 'client:Web', phone: 'client:Phone app', facade: ['service:OrderFacade', 'One method: placeOrder(). It knows the steps and their order.'], stock: 'service:Stock', pay: 'service:Payment', ship: 'service:Shipping' },
    wires: '?web-facade ?phone-facade facade-stock facade-pay facade-ship ?web-stock ?web-pay ?web-ship ?phone-pay ?phone-ship',
    flows: [
      { name: 'Everyone knows everything', steps: [
        ['The web calls three parts', 'Stock, then payment, then shipping.', '~web>stock | ~web>pay | ~web>ship', 'web wait 3 calls'],
        ['The phone copies it, almost', 'It forgot the stock check.', '!phone>pay | !phone>ship', 'phone bad sold what we lack'],
      ] },
      { name: 'One door', steps: [
        ['placeOrder()', 'Both callers do the same thing.', 'web>facade | phone>facade', 'web ok 1 call; phone ok 1 call'],
        ['Reserve, pay, ship', 'The steps live in one place, in the right order.', 'facade>stock | facade>pay | facade>ship', 'stock ok 1st; pay ok 2nd; ship ok 3rd'],
        ['Add a fraud check', 'Inside the facade. Nobody else notices.', 'facade>pay=check first', 'facade ok changed here'],
      ] },
    ],
  }),
  points: [
    ['Simple, not clever', 'It calls the parts in order. The parts still do the work.'],
    ['The parts stay open', 'Special cases may still use them directly.'],
    ['Less knowledge', 'Callers depend on one method instead of five classes.'],
    ['You use them daily', 'An SDK is a facade over an HTTP API.'],
  ],
  use: ['Several callers repeat the same steps', 'A library with fifty classes when you need three calls', 'A clean edge around old code'],
  avoid: ['A facade that grows into a class that does everything', 'Hiding errors. The caller must know what failed'],
  say: 'The controllers call one OrderFacade.placeOrder. It reserves stock, charges, and books shipping. The controllers stay thin and the steps cannot be done in the wrong order.',
  code: { title: 'One method for the common case', text: `// Three parts that the rest of the program does not want to know.
class Stock {
  // Sofas are sold out today.
  reserve(item: string) {
    return item !== "sofa";
  }
}

// Takes the money.
class Payment {
  // Returns the number of the receipt.
  charge(amount: number) {
    return \`pay-\${amount}\`;
  }
}

// Sends the goods.
class Shipping {
  // Order a truck.
  book(item: string) {
    return \`truck for \${item}\`;
  }
}

// One simple door in front of them.
class OrderFacade {
  private stock: Stock;
  private payment: Payment;
  private shipping: Shipping;

  constructor() {
    this.stock = new Stock();
    this.payment = new Payment();
    this.shipping = new Shipping();
  }

  // The right steps in the right order, in one place.
  placeOrder(item: string, amount: number) {
    if (!this.stock.reserve(item)) return \`\${item} is sold out\`;

    const receipt = this.payment.charge(amount);
    const delivery = this.shipping.book(item);
    return \`\${receipt}, \${delivery}\`;
  }
}

const shop = new OrderFacade();
console.log(shop.placeOrder("chair", 500));
console.log(shop.placeOrder("sofa", 9000));`, out: `pay-500, truck for chair
sofa is sold out` },
  story: [
    ['🏨', 'The hotel desk', 'You say: "A taxi at 8 and breakfast in my room, please."'],
    ['☎️☎️☎️', 'What the desk does', 'It calls the taxi firm, the kitchen and room service. You do not have their numbers.'],
    ['🚪', 'Other doors are open', 'If you want to talk to the kitchen yourself, you still can.'],
  ],
  link: 'The desk is a facade: one simple method in front of several systems. It does not lock the other doors.',
  why: 'To place an order you must check stock, take a payment, create a delivery and send a mail, in the right order. If the website, the app and the admin page each do this by themselves, you have the steps three times, and one of them will miss a step. A facade puts the steps behind one call.',
  how: [
    ['Find the steps that are always done together', 'Reserve, pay, ship, mail.'],
    ['Give them one name', 'OrderService.placeOrder(cart).'],
    ['Hold the parts', 'The facade gets stock, payments, delivery and mail from outside.'],
    ['Handle what goes wrong', 'Payment failed? It releases the stock. Every caller gets this for free.'],
    ['Keep it thin', 'It knows the order of the steps. The rules of each step stay in its part.'],
  ],
  example: ['Three callers, four steps', ['Without: 3 x 4 = 12 calls in three places. The app forgets to release the stock.', 'With: 3 calls of placeOrder(cart).', 'A new step "give points" is added in 1 place.', 'And the callers know 1 class instead of 4.']],
  real: [
    ['fetch() in the browser', 'Behind it are DNS, connections, encryption and caching.'],
    ['Service classes', 'Controllers call one method and get a whole business step.'],
    ['API for a front end', 'One call that collects data from five services is a facade over the network.'],
  ],
  words: [
    ['Subsystem', 'The parts behind the facade.'],
    ['Coupling', 'How much one part knows about another. A facade lowers it.'],
    ['Thin', 'Little logic of its own.'],
  ],
  oops: [
    ['A facade with 60 methods', 'Then it is a new god class. Make several small ones, one per topic.'],
    ['Hiding everything for ever', 'Callers with special needs may still use the parts directly.'],
  ],
  quiz: [
    ['What does a facade offer?', ['A simple way into something complicated', 'A second copy of the system', 'A way to undo'], 'One call instead of many steps.'],
    ['Where does the rule "a refund only within 30 days" belong?', ['In the refund part', 'In the facade', 'In each caller'], 'The facade knows the order of steps and not the rules.'],
    ['What is the difference to a mediator?', ['The parts do not know the facade', 'A facade is slower', 'There is none'], 'With a mediator, the parts talk to each other through it.'],
  ],
  remember: ['One door in front of many rooms.', 'It knows the steps, not the rules.', 'Keep it small and thin.'],
  questions: [
    ['Facade or adapter?', 'A facade gives a simpler door to something large. An adapter gives a different shape to something that already does the job.'],
    ['Is an API gateway a facade?', 'It is the same idea between services: one door in front of many.'],
  ],
  more: ['adapter', 'single-responsibility', 'api-gateway'],
});
