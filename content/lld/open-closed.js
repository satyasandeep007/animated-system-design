lesson({
  id: 'open-closed', title: 'Open/closed', line: 'The O in SOLID: add code, do not edit old code',
  idea: 'New behaviour should be a new class, not one more branch inside code that already works.',
  stage: sketch({
    label: 'A price calculator that gets new discounts',
    map: ['. . student', 'cart price festival', '. . member'],
    boxes: { cart: 'client:Cart', price: ['service:PriceService', 'Goes through a list of discounts. It never asks which kind they are.'], student: 'state:Student 10%', festival: 'state:Festival 20%', member: 'state:Member 50 off' },
    wires: 'cart-price ?price-student ?price-festival ?price-member',
    flows: [
      { name: 'Edit every time', steps: [
        ['if student, 10% off', 'One branch. Fine.', 'cart>price=1000', 'price ok 1 if'],
        ['A festival comes', 'Open the same file and add a branch.', '~cart>price=1000', 'price wait 2 ifs'],
        ['Then members', 'Someone puts it above the student rule. Students now pay the wrong price.', '!cart>price=1000', 'price bad old rule broke'],
      ] },
      { name: 'Add instead', steps: [
        ['A discount is an interface', 'It takes a price and returns a price.', 'price>student', 'price ok a list; student ok'],
        ['Festival is a new class', 'The price service is not opened. The old tests still prove the old rules.', 'price>festival', 'festival ok new file'],
        ['Members too', 'Add it to the list and it works.', 'price>member', 'member ok new file'],
        ['All are applied in order', 'The order is visible in one place.', 'cart>price=1000 to 670', 'cart ok 670'],
      ] },
    ],
  }),
  points: [
    ['Open', 'You can add a new kind of behaviour.'],
    ['Closed', 'Working and tested code stays as it is.'],
    ['How', 'Usually an interface and a list or map of implementations.'],
    ['Know where it changes', 'Nobody can be open to every change. Protect the point that really varies.'],
  ],
  use: ['Rules that business people keep adding', 'Plugins, file formats, payment methods', 'The second or third time you add a branch in the same place'],
  avoid: ['An interface for something that has one version and always will', 'Guessing the future. Wait for the second case'],
  say: 'Discounts change every month, so each one is a class behind an interface, and the price service only loops over them. A new discount is a new file and its own test.',
  code: { title: 'Discounts as a list', text: `interface Discount { apply(price: number): number; }

const student: Discount = { apply: p => p * 0.9 };
const festival: Discount = { apply: p => p * 0.8 };
const member: Discount = { apply: p => p - 50 };

class PriceService {
  constructor(private discounts: Discount[]) {}
  final(price: number) { return this.discounts.reduce((p, d) => d.apply(p), price); }
}

console.log(new PriceService([student]).final(1000));
console.log(new PriceService([student, festival, member]).final(1000));`, out: `900
670` },
  questions: [
    ['Is a switch always bad?', 'No. A small switch that rarely changes is easier to read than five classes. The smell is the same switch in many places.'],
    ['How does the right class get chosen?', 'By a factory, a map from name to object, or configuration. That one place may change when you add a new kind.'],
  ],
  more: ['strategy', 'factory', 'dependency-inversion'],
});
