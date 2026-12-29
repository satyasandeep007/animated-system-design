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
  code: { title: 'Discounts as a list', text: `//@ ts
// A discount turns one price into another.
interface Discount {
  apply(price: number): number;
}

//@ all
// Each discount has apply(price). A new one is only a new line here.
const student: Discount = { apply: price => price * 0.9 };
const festival: Discount = { apply: price => price * 0.8 };
const member: Discount = { apply: price => price - 50 };

// It never changes when a new discount is added.
class PriceService {
  private discounts: Discount[];

  constructor(discounts: Discount[]) {
    this.discounts = discounts;
  }

  // Apply all discounts, one after the other.
  finalPrice(price: number) {
    let result = price;
    for (const discount of this.discounts) {
      result = discount.apply(result);
    }
    return result;
  }
}

const forStudents = new PriceService([student]);
const forEveryone = new PriceService([student, festival, member]);

console.log(forStudents.finalPrice(1000));
console.log(forEveryone.finalPrice(1000));`, out: `900
670` },
  story: [
    ['🔌', 'A socket in the wall', 'You buy a new lamp and plug it in. Nobody opens the wall.'],
    ['🧱🔨', 'Without a socket', 'Imagine each new device needed new wires in the wall. Every time you might cut the wrong one.'],
    ['📱💡🎧', 'Anything that fits', 'Phone, lamp, radio. The wall does not know what they are. They only need the right plug.'],
  ],
  link: 'The wall is your finished code, the socket is an interface, and each device is a new class that fits.',
  why: 'Code that works and is tested is valuable. If every new wish means editing it, you risk breaking it every time, and everything must be tested again. The aim: when something new comes, you add a class and the old code stays as it is.',
  how: [
    ['Spot the switch that keeps growing', 'if (type === "student") ... else if (type === "senior") ... Every month a new line.'],
    ['Give it a shape', 'interface Discount { apply(price): number }.'],
    ['Each case becomes a class', 'StudentDiscount, SeniorDiscount. The checkout calls discount.apply(price) and knows no names.'],
    ['Choose in one place', 'A small map or factory turns "student" into the class. New case: one class and one line there.'],
  ],
  example: ['A festival discount', ['Before: open Checkout, add a branch in 3 places, forget one. The receipt shows the wrong price.', 'After: write FestivalDiscount with 5 lines.', 'Register it: discounts.set("festival", new FestivalDiscount()).', 'Checkout, receipt and their 60 tests were not touched.']],
  real: [
    ['Browser extensions', 'New abilities without changing the browser.'],
    ['Express middleware', 'Add a step with app.use(). The framework stays the same.'],
    ['sort(compare)', 'New orders without a change to sort.'],
  ],
  words: [
    ['Open for extension', 'You can add new behaviour.'],
    ['Closed for modification', 'You do not have to edit the old code for it.'],
    ['Plug-in', 'A part from outside that fits a given interface.'],
  ],
  oops: [
    ['An interface for everything, just in case', 'You cannot guess every change. Wait until the second or third case shows you where it varies.'],
    ['"The code must never be edited"', 'Fixing bugs is fine. It is about new features that should not need edits everywhere.'],
  ],
  quiz: [
    ['Which one is a sign that this rule would help?', ['The same switch over types in four files', 'A function with two lines', 'A class without methods'], 'Each new type means four edits, and one will be forgotten.'],
    ['You add Bitcoin as a payment method. What does a good design need?', ['A new class and one line to register it', 'A new branch in the checkout', 'A copy of the checkout'], 'The checkout only knows the interface.'],
    ['When is a plain switch fine?', ['When the cases are fixed and it is in one place', 'Never', 'When it has over 20 cases'], 'The days of the week will not change next month.'],
  ],
  remember: ['New behaviour means a new class.', 'Put the interface where things really change.', 'Do not build it before you need it.'],
  questions: [
    ['Is a switch always bad?', 'No. A small switch that rarely changes is easier to read than five classes. The smell is the same switch in many places.'],
    ['How does the right class get chosen?', 'By a factory, a map from name to object, or configuration. That one place may change when you add a new kind.'],
  ],
  more: ['strategy', 'factory', 'dependency-inversion'],
});
