lesson({
  id: 'class-relations', title: 'Class diagrams', line: 'Who knows whom, drawn with a few boxes and arrows',
  idea: 'Before you write code, draw the classes and how they are connected. Five kinds of lines are enough.',
  stage: sketch({
    label: 'An order with its items, its customer and a way to pay',
    map: ['customer order item', '. pay product', '. card upi'],
    tall: ['customer . item', '. order product', '. pay .', 'card . upi'],
    boxes: { customer: ['client:Customer', 'Exists with or without orders.'], order: ['service:Order', 'The class in the centre of this picture.'], item: ['state:OrderItem', 'A part of one order. Without the order it makes no sense.'], product: ['store:Product', 'Lives in the catalogue. Many orders point to it.'], pay: ['edge:Payment', 'An interface: anything that can pay.'], card: 'service:CardPayment', upi: 'service:UpiPayment' },
    wires: 'customer-order order-item item-product order-pay card-pay upi-pay',
    flows: [
      { name: 'Read the lines', steps: [
        ['Knows (association)', 'An order knows its customer. Both live their own lives.', 'order>customer=knows', 'customer ok own life'],
        ['Owns (composition)', 'An order is made of items. Delete the order, and the items go too.', 'order>item=1 to many', 'item ok part of it'],
        ['Has (aggregation)', 'An item points to a product. Delete the item, and the product stays.', 'item>product=points to', 'product ok stays'],
        ['Uses (dependency)', 'The order only needs a payment for a moment, in one method.', 'order>pay=uses', 'pay ok only a promise'],
        ['Is a (implements)', 'Card and UPI keep the promise of Payment. The arrow points at the promise.', 'card>pay=is a | upi>pay=is a', 'card ok; upi ok'],
      ] },
      { name: 'Delete an order', steps: [
        ['Order 7 is removed', 'What goes with it?', '', 'order bad deleted'],
        ['Its items go too', 'They were its parts.', '!order>item=gone', 'item bad deleted'],
        ['The rest stays', 'Customer and product did not belong to the order.', '', 'customer ok stays; product ok stays'],
      ] },
    ],
  }),
  points: [
    ['Three parts in a box', 'Name, fields, methods. + is public and - is private.'],
    ['Numbers at the ends', '1, 0..1, 1..* (one or more), * (any number). They answer the most useful questions.'],
    ['Part or partner', 'Ask: if I delete this one, does the other still make sense?'],
    ['Only what matters', 'Leave out getters and small helpers. A good picture has 4 to 8 boxes.'],
  ],
  use: ['The first ten minutes of an LLD interview', 'Explaining a design to your team', 'Finding out that two classes know too much of each other'],
  avoid: ['Drawing every class of a program', 'Long talks about hollow or filled diamonds. Say in words what you mean'],
  say: 'The order owns its items, so they are created and deleted with it. It knows its customer, who exists alone. To pay, it only uses the Payment interface, so card and UPI can be swapped. One customer has many orders, and one order has at least one item.',
  code: { title: 'The five lines in code', text: `//@ ts
// A promise: this can be paid with.
interface Payment {
  pay(cents: number): string;
}

//@ js
// Every kind of payment has pay(cents).

//@ all
// IS A: a card payment is a payment.
class CardPayment implements Payment {
  // Keeps the promise in its own way.
  pay(cents: number) {
    return \`card paid \${cents}\`;
  }
}

// Someone who buys.
class Customer {
  name: string;

  constructor(name: string) {
    this.name = name;
  }
}

// Something to buy.
class Product {
  name: string;
  cents: number;

  constructor(name: string, cents: number) {
    this.name = name;
    this.cents = cents;
  }
}

// One line of the order.
class OrderItem {
  product: Product;
  count: number;

  constructor(product: Product, count: number) {
    this.product = product; // HAS: the product comes from outside
    this.count = count;
  }

  // Price times number.
  total() {
    return this.product.cents * this.count;
  }
}

// It owns its lines and knows its customer.
class Order {
  customer: Customer;
  private items: OrderItem[];

  constructor(customer: Customer) {
    this.customer = customer; // KNOWS: the customer lives on without the order
    this.items = [];
  }

  // The order makes its own lines.
  add(product: Product, count: number) {
    this.items.push(new OrderItem(product, count)); // OWNS: made in here
  }

  // USES: the payment is only needed for this call.
  checkout(payment: Payment) {
    let total = 0;
    for (const item of this.items) {
      total += item.total();
    }
    return payment.pay(total);
  }
}

const order = new Order(new Customer("Asha"));
order.add(new Product("Tea", 300), 2);
order.add(new Product("Cup", 900), 1);

console.log(order.customer.name, order.checkout(new CardPayment()));`, out: 'Asha card paid 1500' },
  story: [
    ['🏫', 'A school', 'A school has rooms. Tear down the school and the rooms are gone.'],
    ['👩‍🏫', 'Teachers', 'It also has teachers. Close the school and the teachers still exist. They find another one.'],
    ['🚕', 'The taxi', 'A teacher takes a taxi to work. They have to do with each other for ten minutes only.'],
  ],
  link: 'Rooms are owned (composition), teachers are partners (aggregation), and the taxi is only used (dependency).',
  why: 'Code shows one file at a time. A picture shows the whole at one look: who depends on whom, where the centre is, what can be swapped. In an interview it also shows how you think, before a single line is written, and mistakes are cheap to fix.',
  how: [
    ['Collect the nouns', 'From "a customer orders products and pays by card": customer, order, product, payment.'],
    ['Drop those that are only data', 'A name or a price is a field and not a class.'],
    ['Draw the most important one in the middle', 'Usually it is what the task is about: the order, the game, the parking lot.'],
    ['Connect and say the sentence', '"An order has many items." If the sentence sounds wrong, so is the line.'],
    ['Write numbers at the ends', 'Can an order have no items? Can a ticket have two cars? Ask the interviewer.'],
    ['Look for circles', 'If A knows B and B knows A, try to let only one know the other.'],
  ],
  example: ['From text to picture', ['"A library lends books to members. A member can have 5 books."', 'Nouns: library, book, member, loan. Loan is easy to miss.', 'Member 1 to 0..5 Loan. Loan to 1 Copy. Book 1 to many Copies.', 'Why Copy? The library has three copies of the same book.', 'Two hidden classes found before any code was written.']],
  real: [
    ['LLD interviews', 'Nearly always start with such a picture.'],
    ['Database design', 'The same lines become foreign keys.'],
    ['Design documents', 'One picture of 6 boxes says more than a page of text.'],
  ],
  words: [
    ['UML', 'A common way to draw classes. You need about a tenth of it.'],
    ['Association', 'One object knows another.'],
    ['Composition', 'One owns the other, and both end together.'],
    ['Multiplicity', 'How many of one belong to one of the other.'],
  ],
  oops: [
    ['A class for each noun', 'Address, name and price are often only fields.'],
    ['Lines without numbers', '"One order has 1 to 20 items" answers questions that would come up later anyway.'],
  ],
  quiz: [
    ['A playlist is deleted, the songs stay. What is the relation?', ['The playlist has songs but does not own them', 'The playlist owns the songs', 'A song is a playlist'], 'Aggregation: they are partners and not parts.'],
    ['A method gets a Printer as an argument and does not keep it. What is this?', ['Uses (dependency)', 'Owns (composition)', 'Is a'], 'They meet only for this call.'],
    ['Where does the arrow of "implements" point?', ['From the class to the interface', 'From the interface to the class', 'Both ways'], 'The class knows the promise. The promise does not know who keeps it.'],
  ],
  remember: ['Knows, has, owns, uses, is a.', 'Test: what is left when I delete it?', 'Few boxes, with numbers at the lines.'],
  questions: [
    ['Composition or aggregation: how do you tell them apart in code?', 'Who creates it and who ends it? If the order creates its items itself and nobody else holds them, it owns them. If they are handed in from outside, it only has them.'],
    ['How do you break a circle between two classes?', 'Let one side only know an interface or an id, or move the shared part to a third class. Often one direction was never needed.'],
    ['What do you draw besides classes?', 'For objects with stages a state diagram, and for one important case the order of the calls. Those two and the class picture are enough for an interview.'],
  ],
  more: ['oop', 'composition', 'lld-interview', 'dependency-inversion'],
});
