lesson({
  id: 'prototype', title: 'Prototype', line: 'Make a new object by copying a ready one',
  idea: 'When an object takes many steps to set up, set it up once and hand out copies that each own their data.',
  stage: sketch({
    label: 'Copying a ready transfer template instead of building each transfer from zero',
    map: ['user base rent', '. . school'],
    boxes: { user: 'client:App', base: ['state:Template', 'Currency, fee rules and checks already set.'], rent: ['state:Rent copy', 'Own amount, own list of fees.'], school: ['state:Fees copy', 'Another copy from the same template.'] },
    wires: 'user-base base-rent base-school',
    flows: [
      { name: 'Clone it', steps: [
        ['Set up once', 'Loading fee rules and checks is slow, so do it one time.', 'user>base=build template', 'base ok ready'],
        ['Copy for rent', 'clone() gives a new object with its own lists.', 'base>rent=clone()', 'rent ok 25,000'],
        ['Copy for school fees', 'A second copy. Changing one never touches the other.', 'base>school=clone()', 'school ok 40,000'],
      ] },
      { name: 'A shallow copy', steps: [
        ['Copy with { ...base }', 'The fields are copied, but the list of fees is the same list.', '~base>rent=spread copy', 'rent wait shares list'],
        ['Add a fee to rent', 'The template and every other copy get it too.', '!base>school=shared list', 'school bad fee appears; base bad changed'],
      ] },
    ],
  }),
  points: [
    ['clone() on the object', 'The object knows its own fields, so it knows how to copy itself.'],
    ['Deep where it matters', 'Lists, maps and inner objects must be copied, not shared.'],
    ['A registry of templates', 'Keep named prototypes, such as "rent" and "salary", and clone by name.'],
    ['Cheaper than building', 'Worth it when setup reads files, calls services or runs checks.'],
  ],
  use: ['Setup is slow or has many steps', 'Users start from a saved template', 'You need many near-identical objects'],
  avoid: ['Plain objects that are cheap to make', 'Objects holding open connections or files, which cannot be copied safely'],
  say: 'Saved transfers are prototypes. When the user repeats one, we clone it, give the copy a new id and amount, and the saved one never changes.',
  code: { title: 'A copy that owns its list', text: `// A transfer with the usual settings filled in.
class TransferTemplate {
  currency: string;
  fees: string[];
  amount: number;

  constructor(currency: string, fees: string[], amount: number) {
    this.currency = currency;
    this.fees = fees;
    this.amount = amount;
  }

  // A new object with its own copy of the list.
  clone() {
    return new TransferTemplate(this.currency, [...this.fees], this.amount);
  }
}

const base = new TransferTemplate("INR", ["gst"], 0);
const rent = base.clone();
rent.amount = 25000;
rent.fees.push("priority");
console.log(rent.amount, rent.fees.join(","));
console.log(base.amount, base.fees.join(","));

const lazy = { ...base };
lazy.fees.push("oops");
console.log(base.fees.join(","));`, out: `25000 gst,priority
0 gst
gst,oops` },
  story: [
    ['📄', 'A filled-in form', 'Your office keeps one leave form with your name and team already on it.'],
    ['🖨️', 'Photocopy it', 'Each time you need one, you copy it and write only the dates.'],
    ['✏️', 'Writing on a copy', 'Your notes stay on the copy. The original stays clean.'],
  ],
  link: 'The original form is the prototype and each photocopy is a clone. A copy that still wrote on the original would be a shallow copy.',
  why: 'Some objects are expensive to set up: they read rules, call a service or go through many checks. Building each one from zero is slow and repeats code. Copying a ready one is fast, but only if the copy really owns its data. Most bugs here come from copies that still share a list with the original.',
  how: [
    ['Build one good object', 'Run the slow setup once.'],
    ['Give it clone()', 'Return a new object and copy every list and inner object.'],
    ['Keep templates by name', 'A map from "rent" to its prototype.'],
    ['Change only the copy', 'Set the new id, date and amount on the clone.'],
    ['Test the copy', 'Change the clone and check that the original did not move.'],
  ],
  example: ['Why a deep copy matters', ['The template has fees ["gst"].', 'A spread copy shares that same list.', 'Adding "priority" to the copy adds it to the template.', 'Every later transfer now pays a priority fee.', 'Copying the list in clone() stops it in one line.']],
  real: [
    ['JavaScript objects', 'Every object has a prototype it inherits from, and Object.create() builds on one.'],
    ['Game engines', 'One enemy is set up with model and stats, then copied many times.'],
    ['Document templates', 'A new invoice starts as a copy of the company template.'],
  ],
  words: [
    ['Prototype', 'The ready object you copy from.'],
    ['Shallow copy', 'New outer object, but inner lists are shared.'],
    ['Deep copy', 'Every inner list and object is copied too.'],
  ],
  oops: [
    ['A spread or assign copy of nested data', 'Inner lists stay shared. Copy them on purpose.'],
    ['Copying ids', 'Two objects with the same id cause strange bugs. Give the clone a new id.'],
  ],
  quiz: [
    ['When is prototype worth it?', ['When setup is slow or complex', 'For every object', 'Only for numbers'], 'Copying saves running the slow setup again.'],
    ['What goes wrong with { ...obj }?', ['Inner lists are shared', 'It is too slow', 'It loses numbers'], 'Spread copies one level only.'],
    ['Who should know how to copy?', ['The object itself, in clone()', 'Every caller', 'The database'], 'Only the object knows which fields need a deep copy.'],
  ],
  remember: ['Set up once, then copy.', 'Copy the inner lists too.', 'Give each copy its own id.'],
  questions: [
    ['Prototype or builder?', 'A builder makes a new object step by step. A prototype skips the steps by copying one that is already built.'],
    ['How do you deep copy safely?', 'Let the class copy its own fields in clone(). Generic deep copy helpers break on dates, maps and class types.'],
  ],
  more: ['builder', 'factory', 'abstract-factory', 'memento'],
});
