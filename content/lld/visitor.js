lesson({
  id: 'visitor', title: 'Visitor', line: 'Add new operations to a fixed set of classes without editing them',
  idea: 'Each class gets one accept() method. Every new operation, such as a total or a tax report, is a visitor class with one method per type.',
  stage: sketch({
    label: 'Ledger entries visited by a total and a tax report',
    map: ['charge . total', 'refund ledger .', 'fee . tax'],
    tall: ['charge refund fee', '. ledger .', 'total . tax'],
    boxes: { ledger: ['service:Ledger', 'A list of entries of three fixed types.'], charge: 'state:Charge', refund: 'state:Refund', fee: 'state:Fee', total: ['state:Total visitor', 'Adds charges, subtracts refunds and fees.'], tax: ['state:Tax visitor', 'Tax on charges and fees, none on refunds.'] },
    wires: 'charge-ledger refund-ledger fee-ledger ledger-total ledger-tax',
    flows: [
      { name: 'Visit every entry', steps: [
        ['Walk the ledger', 'Each entry calls accept(visitor).', 'ledger>total=accept(total)', 'total wait visiting'],
        ['Each type picks its method', 'A refund calls visitRefund, a fee calls visitFee.', 'refund>ledger>total=visitRefund', 'total ok 820'],
        ['A new report', 'Tax is a new visitor class. The entries do not change.', 'fee>ledger>tax=visitFee', 'tax ok 151'],
      ] },
      { name: 'The catch', steps: [
        ['A new entry type', 'Add "Chargeback", and every visitor needs a new method.', '!ledger>total=visitChargeback?', 'total bad must change; tax bad must change'],
      ] },
    ],
  }),
  points: [
    ['Fixed types, growing operations', 'Visitor fits when the classes rarely change but the reports keep coming.'],
    ['Double dispatch', 'The entry picks the method by its own type, the visitor picks what to do.'],
    ['No type checks', 'No "if entry is a Refund" scattered around.'],
    ['The cost', 'A new type touches every visitor.'],
  ],
  use: ['Reports and exports over a stable model, such as ledger entries or syntax trees', 'Compilers and linters walking a tree', 'Operations that do not belong inside the classes'],
  avoid: ['Types that change often', 'Languages and code where a switch on a type tag is clear enough'],
  say: 'Ledger entries have three types that almost never change, but finance keeps asking for new reports. Each report is a visitor, so a new report is one new class and the entry classes stay untouched.',
  code: { title: 'A total and a tax report', text: `//@ ts
// One method for each type of entry.
interface Visitor {
  charge(amount: number): void;
  refund(amount: number): void;
  fee(amount: number): void;
}

// Something a visitor can visit.
interface Entry {
  accept(v: Visitor): void;
}

//@ all
// Money in.
class Charge implements Entry {
  amount: number;
  constructor(amount: number) { this.amount = amount; }
  accept(v: Visitor) { v.charge(this.amount); } // picks the method for its own type
}

// Money back to the customer.
class Refund implements Entry {
  amount: number;
  constructor(amount: number) { this.amount = amount; }
  accept(v: Visitor) { v.refund(this.amount); } // picks the method for its own type
}

// What the provider kept.
class Fee implements Entry {
  amount: number;
  constructor(amount: number) { this.amount = amount; }
  accept(v: Visitor) { v.fee(this.amount); } // picks the method for its own type
}

// Operation one: what is left.
class Total implements Visitor {
  sum = 0;
  charge(a: number) { this.sum += a; } // adds money in
  refund(a: number) { this.sum -= a; } // takes money out
  fee(a: number) { this.sum -= a; } // takes money out
}

// Operation two: 18% tax on charges and fees.
class Tax implements Visitor {
  sum = 0;
  charge(a: number) { this.sum += a * 0.18; } // taxed
  refund(a: number) {} // not taxed
  fee(a: number) { this.sum += a * 0.18; } // taxed
}

const ledger: Entry[] = [new Charge(1000), new Refund(150), new Fee(30)];
const total = new Total();
const tax = new Tax();
ledger.forEach(e => { e.accept(total); e.accept(tax); });
console.log("total:", total.sum);
console.log("tax:", Math.round(tax.sum));`, out: `total: 820
tax: 185` },
  story: [
    ['🏠', 'A house inspector', 'The same house is visited by an electrician, a plumber and a tax officer.'],
    ['🚪', 'Each room lets them in', 'The kitchen opens the door, and each visitor does their own check there.'],
    ['🆕', 'A new kind of inspector', 'A fire inspector comes. The house is not rebuilt for it.'],
  ],
  link: 'The rooms are the classes and the inspectors are the visitors. Opening the door is accept(), and each inspector has a check for each kind of room.',
  why: 'When you need many operations over the same few classes, putting every operation inside the classes makes them grow without end, and code for tax ends up in the Charge class. Checking types with ifs everywhere is easy to get wrong. Visitor keeps each operation together in one class and lets the type system pick the right method.',
  how: [
    ['List the fixed types', 'Charge, Refund, Fee.'],
    ['Write a visitor interface', 'One method per type.'],
    ['Add accept(v) to each type', 'It calls the method for its own type.'],
    ['One class per operation', 'Total, Tax, CsvExport.'],
    ['Walk and accept', 'for each entry: entry.accept(visitor).'],
  ],
  example: ['The numbers in the code', ['Charge 1000, refund 150, fee 30.', 'Total: 1000 minus 150 minus 30 = 820.', 'Tax: 18% of 1000 is 180, 18% of 30 is 5.4, refunds are not taxed.', '185.4, rounded to 185.', 'A CSV export next month is one more visitor class.']],
  real: [
    ['Compilers', 'Type checking, optimising and printing are visitors over the syntax tree.'],
    ['Linters and code tools', 'Each rule visits the tree of your code.'],
    ['Document export', 'One document model, with visitors for HTML, PDF and plain text.'],
  ],
  words: [
    ['Visitor', 'A class holding one operation for every type.'],
    ['accept()', 'The method each type has to let a visitor in.'],
    ['Double dispatch', 'Picking code by two types: the entry and the visitor.'],
  ],
  oops: [
    ['Using it when types change often', 'Every new type breaks every visitor. Then methods on the classes are better.'],
    ['A visitor that checks types itself', 'That throws away the whole point. Let accept() choose.'],
  ],
  quiz: [
    ['When does visitor fit best?', ['Types are stable and operations keep growing', 'Types change every week', 'There is one operation'], 'It makes new operations cheap and new types costly.'],
    ['What does accept() do?', ['Calls the visitor method for its own type', 'Saves to the database', 'Copies the object'], 'That is the first half of double dispatch.'],
    ['What breaks when you add a type?', ['Every visitor needs a new method', 'Nothing', 'Only the ledger'], 'That is the trade of this pattern.'],
  ],
  remember: ['Stable types, growing operations.', 'Each type has accept().', 'Each operation is one class.'],
  questions: [
    ['Visitor or a switch on a type field?', 'In languages with closed union types, a switch that the compiler checks for every case is often simpler. Visitor gives the same safety in plain classes.'],
    ['What is double dispatch?', 'The code that runs depends on two types: the entry, chosen by accept(), and the visitor, chosen by which object you passed in.'],
  ],
  more: ['composite', 'iterator', 'open-closed', 'interpreter'],
});
