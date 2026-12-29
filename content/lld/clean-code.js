lesson({
  id: 'clean-code', title: 'DRY, KISS, YAGNI', line: 'Three short rules against messy code',
  idea: 'Say each thing once. Keep it simple. Do not build what nobody asked for.',
  stage: sketch({
    label: 'A tax rule that is used in three places',
    map: ['cart ruleA .', 'invoice ruleB one', 'refund ruleC .'],
    tall: ['cart invoice refund', 'ruleA ruleB ruleC', '. one .'],
    boxes: { cart: 'service:Cart', invoice: 'service:Invoice', refund: 'service:Refund', ruleA: ['state:Tax, copy 1', 'price * 1.18'], ruleB: ['state:Tax, copy 2', 'price * 1.18'], ruleC: ['state:Tax, copy 3', 'price + price * 0.18, written a bit differently'], one: ['service:addTax()', 'The rule in one place, with a name.'] },
    wires: 'cart-ruleA invoice-ruleB refund-ruleC ?cart-one ?invoice-one ?refund-one',
    flows: [
      { name: 'Three copies', steps: [
        ['The same rule three times', 'It was quick to copy.', 'cart>ruleA=18% | invoice>ruleB=18% | refund>ruleC=18%', 'ruleA ok 18%; ruleB ok 18%; ruleC ok 18%'],
        ['The tax becomes 20%', 'Someone changes the two copies they find.', 'cart>ruleA=20% | invoice>ruleB=20%', 'ruleA ok 20%; ruleB ok 20%; ruleC wait 18%'],
        ['The third was missed', 'It looked different, so the search did not find it. Refunds are now wrong.', '!refund>ruleC=18%', 'ruleC bad 18%; refund bad wrong amount'],
      ] },
      { name: 'One place', steps: [
        ['One function with a name', 'All three call it.', 'cart>one=addTax | invoice>one=addTax | refund>one=addTax', 'one ok 18%; ruleA - gone; ruleB - gone; ruleC - gone'],
        ['The tax becomes 20%', 'One number, one place, one test.', '', 'one ok 20%'],
        ['All are right', 'Nobody had to remember anything.', 'cart>one=addTax | invoice>one=addTax | refund>one=addTax', 'cart ok; invoice ok; refund ok'],
      ] },
    ],
  }),
  points: [
    ['DRY: do not repeat yourself', 'Each piece of knowledge has one home. It is about knowledge, not about lines that look alike.'],
    ['KISS: keep it simple', 'The simplest thing that solves the problem. If you need to explain it for long, look for another way.'],
    ['YAGNI: you will not need it', 'Do not build for "maybe later". Later you will know more.'],
    ['Good names', 'A good name replaces a comment: isExpired() instead of check2().'],
  ],
  use: ['In each review of your own code', 'In interviews, when you decide what to leave out', 'Before you add a new layer or setting'],
  avoid: ['Joining two things that only look alike today', 'Clever one-liners that nobody can read'],
  say: 'I keep the tax rule in one function because it is one fact. I do not add a plug-in system for tax rules now, since there is only one country. If a second one comes, the function is the place where I add it.',
  code: { title: 'One rule, one home', text: `const TAX_PERCENT = 18;

// The tax rule lives here and nowhere else.
const addTax = (cents: number) => {
  return Math.round((cents * (100 + TAX_PERCENT)) / 100);
};

// Uses the rule for a whole cart.
const cartTotal = (items: number[]) => {
  let sum = 0;
  for (const cents of items) {
    sum += cents;
  }
  return addTax(sum);
};

// Uses the same rule, so the two can never disagree.
const refund = (cents: number) => -addTax(cents);

// These two look alike today, but they are different facts. Keep them apart.
const isValidAge = (age: number) => age >= 0 && age <= 150;
const isValidRoom = (room: number) => room >= 0 && room <= 150;

console.log(cartTotal([1000, 500]), refund(1000));
console.log(isValidAge(200), isValidRoom(12));`, out: `1770 -1180
false true` },
  story: [
    ['📞', 'One phone number, ten papers', 'You wrote the number of your doctor on ten papers. It changes. You find nine.'],
    ['🔨', 'A nail in the wall', 'You need one nail. You do not buy a machine that could also saw and drill.'],
    ['⛺', 'Packing for a weekend', 'A tent, an oven and skis, just in case? You carry it all, and use a toothbrush.'],
  ],
  link: 'Ten papers is DRY, the nail is KISS, and the skis are YAGNI.',
  why: 'Code is read far more often than it is written. Most of the cost comes later: finding the place, understanding it, changing it and not breaking anything. These three rules are short, but they prevent most of that pain. And they pull in different directions, so you need judgement.',
  how: [
    ['Find facts that live twice', 'A tax rate, a limit, a format, a rule. Give each a name and one home.'],
    ['Wait for the third time', 'Two similar places may be chance. With the third you see what is really the same.'],
    ['Ask "what is the simplest way?"', 'A function before a class, a class before a pattern, a pattern before a framework.'],
    ['Cross out the maybes', 'For each part ask: which wish of today needs it? No answer means it goes.'],
    ['Leave a good place for later', 'YAGNI does not mean careless. Clear borders make the later change easy without building it now.'],
  ],
  example: ['The price of "just in case"', ['Someone builds a system for 10 currencies. The shop has 1.', 'That takes 2 weeks instead of 1 day, plus 40 tests that must be kept alive.', 'A year later the second currency comes, and it needs tax by country, which nobody had thought of.', 'The old system does not fit and is written again.', 'Cost of waiting: nothing. Cost of guessing: two weeks, and then again.']],
  real: [
    ['Settings files', 'One place for limits and addresses.'],
    ['Database tables', 'Normal form is DRY for data.'],
    ['Interviews', 'Saying "I leave that out, and would add it here" scores better than building it.'],
  ],
  words: [
    ['Duplication', 'The same knowledge in more than one place.'],
    ['Abstraction', 'A name for something, so you need not know what is inside.'],
    ['Refactoring', 'Making code better without changing what it does.'],
    ['Technical debt', 'Shortcuts of today that cost time tomorrow.'],
  ],
  oops: [
    ['A shared function with six true/false switches', 'It joined things that are different. Better a little copying than the wrong shared part.'],
    ['Using YAGNI as an excuse for no tests', 'It is about features, not about care.'],
  ],
  quiz: [
    ['Two checks have the same code: age 0 to 150 and room number 0 to 150. Join them?', ['No, they are different facts', 'Yes, always', 'Yes, but only in tests'], 'Tomorrow the building gets room 200, and suddenly people may be 200 years old.'],
    ['Nobody asked for PDF export, but it "will surely come". What do you do?', ['Do not build it, and keep the code easy to extend', 'Build it now', 'Build half of it'], 'Later you will know what it should really look like.'],
    ['Which is the best sign that DRY was broken?', ['One change of a rule needs edits in several files', 'Two files have the same length', 'A function is short'], 'One fact, many homes.'],
  ],
  remember: ['One fact, one home.', 'Simple first.', 'Build what is needed today and keep the door open.'],
  questions: [
    ['When is copying fine?', 'When two things look alike by chance and will change for different reasons. Also between services, where a shared library would tie their releases together.'],
    ['How do DRY and YAGNI pull against each other?', 'DRY tempts you to build a shared part early, YAGNI says wait. The rule of three is a good middle: join them when the same fact shows up for the third time.'],
    ['How do you simplify a long method?', 'Give each step a name and move it into its own function, return early for special cases instead of nesting ifs, and keep one level of detail in each function.'],
  ],
  more: ['single-responsibility', 'open-closed', 'composition', 'lld-interview'],
});
