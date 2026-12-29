lesson({
  id: 'single-responsibility', title: 'Single responsibility', line: 'The S in SOLID: one reason to change',
  idea: 'If the tax team, the design team and the database team all edit the same class, it is doing three jobs.',
  stage: sketch({
    label: 'An invoice class that does three jobs, then three classes',
    map: ['tax invoice calc', 'design . printer', 'dba . store'],
    tall: ['tax design dba', '. invoice .', 'calc printer store'],
    boxes: { tax: 'client:Tax rules', design: 'client:Design', dba: 'client:Database', invoice: ['service:Invoice', 'The data and the rules that belong to it.'], calc: 'service:TaxCalculator', printer: 'service:InvoicePrinter', store: 'service:InvoiceStore' },
    wires: '?tax-invoice ?design-invoice ?dba-invoice ?invoice-calc ?invoice-printer ?invoice-store ?tax-calc ?design-printer ?dba-store',
    flows: [
      { name: 'One class, three jobs', steps: [
        ['It calculates, prints and saves', 'It started small. Now it is 900 lines.', '', 'invoice wait 3 jobs'],
        ['A new tax rule', 'Someone edits Invoice.', '~tax>invoice=new rate', 'invoice wait changed'],
        ['A new layout', 'Someone else edits Invoice in the same week. The two changes clash.', '!design>invoice=new logo', 'invoice bad conflict'],
        ['Saving breaks', 'Nobody touched saving, but it shares a variable with printing.', '!dba>invoice=what happened?', 'invoice down not saved'],
      ] },
      { name: 'One job each', steps: [
        ['Give each job a home', 'Invoice keeps the lines and the total.', 'invoice>calc | invoice>printer | invoice>store', 'invoice ok; calc ok; printer ok; store ok'],
        ['A new tax rule', 'One small class changes. Printing cannot break.', 'tax>calc=new rate', 'calc wait changed'],
        ['A new layout', 'At the same time, with no conflict.', 'design>printer=new logo', 'printer wait changed; calc ok'],
      ] },
    ],
  }),
  points: [
    ['A reason to change', 'Ask who would request a change. Different people, different classes.'],
    ['Not "one method"', 'A class can have many methods if they serve the same job.'],
    ['Warning signs', 'The word "and" when you describe it, a name such as Manager or Utils, many unrelated imports.'],
    ['Works at every size', 'The same question helps for functions, modules and services.'],
  ],
  use: ['A file that everybody edits', 'A class that needs a database to test a small calculation', 'Naming is hard because it does several things'],
  avoid: ['Splitting so far that you need ten files to follow one action', 'Splitting before you know what changes'],
  say: 'I ask who would ask for a change. Tax rules, layout and storage change for different reasons, so they are separate classes. The invoice itself only holds its lines and its total.',
  code: { title: 'After the split', text: `type Line = { name: string; price: number; quantity: number };

// Knows only its lines and the sum.
class Invoice {
  private lines: Line[];

  constructor(lines: Line[]) {
    this.lines = lines;
  }

  // Price times number, for each line.
  total() {
    let total = 0;
    for (const line of this.lines) {
      total += line.price * line.quantity;
    }
    return total;
  }
}

// Changes only when the tax changes.
class TaxCalculator {
  // 18 percent of the total.
  taxOn(invoice: Invoice) {
    return invoice.total() * 0.18;
  }
}

// Changes only when the look changes.
class InvoicePrinter {
  private taxCalculator: TaxCalculator;

  constructor(taxCalculator: TaxCalculator) {
    this.taxCalculator = taxCalculator;
  }

  // Put the text together. It calculates nothing itself.
  print(invoice: Invoice) {
    const tax = this.taxCalculator.taxOn(invoice);
    return \`Total \${invoice.total()}, tax \${tax}\`;
  }
}

const invoice = new Invoice([{ name: "Chair", price: 500, quantity: 2 }]);
const printer = new InvoicePrinter(new TaxCalculator());

console.log(printer.print(invoice));`, out: 'Total 1000, tax 180' },
  story: [
    ['🔪🥄🔦', 'The giant pocket knife', 'It has a knife, a spoon, a lamp and a saw. To fix the lamp you must take the knife apart.'],
    ['😬', 'Now the knife is loose', 'You only wanted to repair the lamp, but the knife was in the way.'],
    ['🧰', 'A box of single tools', 'Each tool does one thing. Repair one and the others do not notice.'],
  ],
  link: 'The pocket knife is a class with many jobs. The box is a set of small classes. A job is "something that one group of people wants changed".',
  why: 'If a class does several jobs, a change for one job can break another. Two people edit the same file for different reasons and get in each other\'s way. And to test the tax rule you must set up a database and a printer. One job per class makes changes small and safe.',
  how: [
    ['Ask who would want a change', 'Invoice: the tax team changes the calculation, design changes the look, the platform team changes the storage. Three groups, three jobs.'],
    ['Describe it in one sentence', '"It works out the total and prints it and saves it." Every "and" is a hint.'],
    ['Split along those lines', 'TaxCalculator, InvoicePrinter, InvoiceStore. Invoice keeps its own facts and simple rules.'],
    ['One place puts them together', 'A small service calls them in order. Its only job is the order.'],
  ],
  example: ['Change the tax rate', ['Before: Invoice has 600 lines, with tax, HTML and SQL.', 'The change breaks the print view, because both used the same helper.', 'After: TaxCalculator has 40 lines and no database.', 'The test needs 5 lines and runs in a millisecond.', 'Printing and saving were not even opened.']],
  real: [
    ['Controllers in web apps', 'Read the request, call a service, write the answer. No rules in there.'],
    ['Unix tools', 'grep finds, sort sorts, and you join them.'],
    ['Services', 'The same idea on a larger scale: payments, search, mail.'],
  ],
  words: [
    ['Responsibility', 'One reason to change, from one group of people.'],
    ['Cohesion', 'How well the things inside a class belong together. High is good.'],
    ['God class', 'A class that knows and does everything.'],
  ],
  oops: [
    ['"One class, one method"', 'It is about one reason to change, not about counting methods.'],
    ['UserManager, OrderHelper, Utils', 'Names like these take in everything. Name a class after the one job it has.'],
  ],
  quiz: [
    ['Which class has more than one job?', ['Report that calculates, draws a PDF and sends mail', 'PasswordHasher with hash() and verify()', 'Cart with add(), remove() and total()'], 'Three groups of people would want changes there. The others stay within one topic.'],
    ['How do you recognise the jobs?', ['Ask who would ask for a change', 'Count the lines', 'Count the imports'], 'Different people mean different reasons to change.'],
    ['What is the danger of splitting too much?', ['You jump through ten files to follow one simple thing', 'The program gets slower', 'The compiler complains'], 'Keep together what changes together.'],
  ],
  remember: ['One reason to change.', 'Look out for the word "and".', 'Keep together what changes together.'],
  questions: [
    ['Is a class with 20 methods wrong?', 'Not by itself. If all of them serve one job, such as a list, it is fine.'],
    ['Does total() belong in Invoice?', 'Yes. It uses only the data of the invoice and is part of what an invoice is.'],
  ],
  more: ['open-closed', 'facade', 'lld-interview'],
});
