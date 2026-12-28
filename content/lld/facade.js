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
  code: { title: 'One method for the common case', text: `class Stock { reserve(item: string) { return item !== 'sofa'; } }
class Payment { charge(amount: number) { return 'pay-' + amount; } }
class Shipping { book(item: string) { return 'truck for ' + item; } }

class OrderFacade {
  constructor(private stock = new Stock(), private payment = new Payment(), private shipping = new Shipping()) {}
  placeOrder(item: string, amount: number) {
    if (!this.stock.reserve(item)) return item + ' is sold out';
    const receipt = this.payment.charge(amount);
    return receipt + ', ' + this.shipping.book(item);
  }
}

const shop = new OrderFacade();
console.log(shop.placeOrder('chair', 500));
console.log(shop.placeOrder('sofa', 9000));`, out: `pay-500, truck for chair
sofa is sold out` },
  questions: [
    ['Facade or adapter?', 'A facade gives a simpler door to something large. An adapter gives a different shape to something that already does the job.'],
    ['Is an API gateway a facade?', 'It is the same idea between services: one door in front of many.'],
  ],
  more: ['adapter', 'single-responsibility', 'api-gateway'],
});
