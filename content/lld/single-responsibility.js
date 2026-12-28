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
  code: { title: 'After the split', text: `type Line = { name: string; price: number; qty: number };

class Invoice {
  constructor(readonly lines: Line[]) {}
  total() { return this.lines.reduce((sum, l) => sum + l.price * l.qty, 0); }
}
class TaxCalculator { taxOn(i: Invoice) { return i.total() * 0.18; } }
class InvoicePrinter {
  constructor(private tax: TaxCalculator) {}
  print(i: Invoice) { return 'Total ' + i.total() + ', tax ' + this.tax.taxOn(i); }
}

const invoice = new Invoice([{ name: 'Chair', price: 500, qty: 2 }]);
console.log(new InvoicePrinter(new TaxCalculator()).print(invoice));`, out: 'Total 1000, tax 180' },
  questions: [
    ['Is a class with 20 methods wrong?', 'Not by itself. If all of them serve one job, such as a list, it is fine.'],
    ['Does total() belong in Invoice?', 'Yes. It uses only the data of the invoice and is part of what an invoice is.'],
  ],
  more: ['open-closed', 'facade', 'lld-interview'],
});
