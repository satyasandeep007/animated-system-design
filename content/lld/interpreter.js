lesson({
  id: 'interpreter', title: 'Interpreter', line: 'Turn small rules into objects you can run',
  idea: 'Give each piece of a tiny language its own class, build a tree from them, and ask the tree for the answer.',
  stage: sketch({
    label: 'A limit rule built as a tree of small expression objects',
    map: ['rule and gt', '. . eq'],
    boxes: { rule: ['client:Rule text', 'amount > 50000 and country = IN'], and: ['service:And', 'True when both children are true.'], gt: ['state:Greater than', 'amount > 50000'], eq: ['state:Equals', 'country = IN'] },
    wires: 'rule-and and-gt and-eq',
    flows: [
      { name: 'Run the rule', steps: [
        ['Parse once', 'The text becomes a tree of objects.', 'rule>and=build tree', 'and ok tree ready'],
        ['Ask the tree', 'And asks both children with the same payment.', 'and>gt=amount 80000?', 'gt ok true'],
        ['Second child', 'The country matches too.', 'and>eq=country IN?', 'eq ok true; and ok hold for review'],
        ['A new kind of rule', '"or" and "not" are two more small classes.', 'rule>and=add Or, Not', 'rule ok grows by classes'],
      ] },
    ],
  }),
  points: [
    ['One class per grammar piece', 'Number, field, greater than, equals, and, or.'],
    ['A tree of objects', 'Each node answers by asking its children.'],
    ['Parse once, run many', 'Build the tree when the rule is saved, then run it on every payment.'],
    ['Only for small languages', 'For anything big, use a real parser or an existing rules engine.'],
  ],
  use: ['Rules that admins write: limits, discounts, alerts', 'Search filters and simple query languages', 'Formulas in a small sheet'],
  avoid: ['A language with dozens of rules, where the classes explode', 'When a ready engine or JSON config would do'],
  say: 'Risk rules are short text like "amount > 50000 and country = IN". We parse each rule once into a tree of expression objects and run the tree on every payment, so new rules need no deploy.',
  code: { title: 'A rule tree', text: `//@ ts
type Payment = { amount: number; country: string };

// One piece of the rule language.
interface Expr {
  check(p: Payment): boolean;
}

//@ all
// amount > limit
class AmountOver implements Expr {
  limit: number;
  constructor(limit: number) { this.limit = limit; }
  check(p: Payment) { return p.amount > this.limit; } // compares the amount
}

// country = code
class CountryIs implements Expr {
  code: string;
  constructor(code: string) { this.code = code; }
  check(p: Payment) { return p.country === this.code; } // compares the country
}

// left and right
class And implements Expr {
  left: Expr;
  right: Expr;
  constructor(left: Expr, right: Expr) { this.left = left; this.right = right; }
  check(p: Payment) { return this.left.check(p) && this.right.check(p); } // asks both children
}

// Built once from "amount > 50000 and country = IN".
const rule: Expr = new And(new AmountOver(50000), new CountryIs("IN"));

console.log(rule.check({ amount: 80000, country: "IN" }));
console.log(rule.check({ amount: 80000, country: "SG" }));
console.log(rule.check({ amount: 2000, country: "IN" }));`, out: `true
false
false` },
  story: [
    ['🧮', 'A calculator', 'You type 2 + 3 x 4.'],
    ['🌳', 'It builds a little tree', 'Times sits below plus, so it is worked out first.'],
    ['✅', 'Each node answers', 'The tree asks its parts and adds up the answer: 14.'],
  ],
  link: 'Each number and sign is a small object in the tree. Working out the sum is asking the top node, which asks its children.',
  why: 'Some systems need rules that change without a deploy: limits, discounts, alerts. Hard coding each rule means a release for every change, and a pile of ifs. A tiny language with one class per piece lets admins write rules as text while the code stays small and testable.',
  how: [
    ['Write down the grammar', 'rule = test (and test)*, test = field op value.'],
    ['One class per piece', 'AmountOver, CountryIs, And, Or, Not.'],
    ['Give each a check()', 'Leaves look at the data, branches ask their children.'],
    ['Parse text into the tree', 'Do it once when the rule is saved, and reject bad rules then.'],
    ['Run the tree on each event', 'rule.check(payment).'],
  ],
  example: ['Running "amount > 50000 and country = IN"', ['Payment 80,000 from IN: both true, so hold it.', 'Payment 80,000 from SG: the country fails, so let it pass.', 'Payment 2,000 from IN: the amount fails, so let it pass.', 'Adding "or" is one more class of three lines.', 'Parsing once means each check is a few method calls.']],
  real: [
    ['Regular expressions', 'A pattern is parsed into a small machine that checks text.'],
    ['SQL', 'A query becomes a tree of operations that the database runs.'],
    ['Rules engines', 'Fraud, pricing and alert rules written by people who do not deploy code.'],
  ],
  words: [
    ['Grammar', 'The rules for what a valid sentence of the language looks like.'],
    ['Syntax tree', 'The tree of objects a sentence turns into.'],
    ['Terminal and non-terminal', 'Leaves that look at data, and nodes that combine children.'],
  ],
  oops: [
    ['Parsing on every request', 'Parse once and keep the tree.'],
    ['Growing it into a full language', 'Use an existing engine before you write loops and functions.'],
  ],
  quiz: [
    ['What becomes a class?', ['Each piece of the grammar', 'Each user', 'Each database table'], 'Number, field, and, or: one class each.'],
    ['When should the text be parsed?', ['Once, when the rule is saved', 'On every payment', 'Never'], 'It catches bad rules early and keeps checks fast.'],
    ['When is it the wrong tool?', ['For a large, complex language', 'For three small rules', 'For tests'], 'Large grammars need a real parser.'],
  ],
  remember: ['One class per grammar piece.', 'Parse once, run many times.', 'Keep the language tiny.'],
  questions: [
    ['How would you let admins add limit rules safely?', 'A small rule language parsed into a tree, checked when saved, tested against past payments, and run on each new payment.'],
    ['Interpreter or composite?', 'An interpreter tree is a composite tree. The difference is the goal: interpreter runs a language, composite treats parts and wholes the same way.'],
  ],
  more: ['composite', 'visitor', 'strategy', 'transaction-limits'],
});
