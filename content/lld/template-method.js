lesson({
  id: 'template-method', title: 'Template method', line: 'The recipe is fixed, some steps are yours',
  idea: 'The base class owns the order of the steps. Child classes fill in the steps that differ.',
  stage: sketch({
    label: 'A report recipe with steps filled in by two child classes',
    map: ['caller base .', '. load csv', '. format pdf', '. save .'],
    tall: ['caller . csv', 'base . pdf', 'load format save'],
    boxes: { caller: 'client:Caller', base: ['service:Report.run()', 'The recipe: load, format, save. Nobody may change the order.'], load: ['state:1. load()', 'The same for all, so it is written in the base class.'], format: ['state:2. format()', 'Open. Each child must write it.'], save: ['state:3. save()', 'The same for all.'], csv: ['service:CsvReport', 'Knows only how CSV looks.'], pdf: ['service:PdfReport', 'Knows only how PDF looks.'] },
    wires: 'caller-base base-load load-format format-save csv-format pdf-format',
    flows: [
      { name: 'A CSV report', steps: [
        ['Call run()', 'The caller has a report and does not care which kind.', 'caller>base=run()', 'base ok starts'],
        ['Step 1 is shared', 'Load the rows.', 'base>load=load()', 'load ok 40 rows'],
        ['Step 2 belongs to the child', 'The base class calls format(), and the version of the child runs.', 'load>format=rows | csv>format=my way', 'csv ok a,b,c; format ok text'],
        ['Step 3 is shared again', 'Save and finish.', 'format>save=text', 'save ok report.csv'],
      ] },
      { name: 'A PDF report', steps: [
        ['The same recipe', 'Not one line of run() is different.', 'caller>base>load=run()', 'load ok 40 rows'],
        ['Another step 2', 'Only this class is new.', 'load>format=rows | pdf>format=my way', 'pdf ok pages; format ok pages'],
        ['Saved in the same way', 'Nobody can forget this step.', 'format>save=pages', 'save ok report.pdf'],
      ] },
    ],
  }),
  points: [
    ['Do not call us, we call you', 'The base class calls the child, not the other way round.'],
    ['Must and may', 'Some steps must be written by the child. Others (hooks) have an empty version and may be used.'],
    ['Strategy instead?', 'Template method uses inheritance and is fixed when written. Strategy uses a part that you hand in and can change.'],
    ['Few open steps', 'With more than three or four it becomes hard to follow.'],
  ],
  use: ['The order must always be the same', 'Several versions share most steps', 'Frameworks: "write these two methods and we do the rest"'],
  avoid: ['Children that change the order', 'Long family trees. If in doubt, take a strategy'],
  say: 'All imports go through the same steps: read, check, save, report. That order lives in the base class, so no import can skip the check. Each format only writes parse(). If I needed to mix steps freely, I would hand in strategies instead.',
  code: { title: 'One recipe, two reports', text: `type Row = [string, number];

// The steps are always the same. Only some parts differ.
//@ ts
abstract class Report {
//@ js
class Report {
//@ all
  // The recipe. Nobody changes the order of the steps.
  run() {
    const rows = this.load();
    const text = this.format(rows);
    this.beforeSave();
    return \`saved \${text}\`;
  }

  // The same for all reports.
  private load(): Row[] {
    return [["tea", 3], ["cup", 9]];
  }

//@ ts
  // Every report must write this step.
  protected abstract format(rows: Row[]): string;

//@ js
  // Every report must write this step.
  format(rows) {
    throw new Error("format() is missing");
  }

//@ all
  // A hook: it does nothing, but a report may use it.
  protected beforeSave() {}
}

// Fills in only the missing step.
class CsvReport extends Report {
  // Commas between the values.
  protected format(rows: Row[]) {
    return rows.map(row => row.join(",")).join(";");
  }
}

// Fills in the missing step and also uses the hook.
class LoudReport extends Report {
  // Only the names, in big letters.
  protected format(rows: Row[]) {
    return rows.map(([name]) => name.toUpperCase()).join(" ");
  }

  // Runs just before saving.
  protected beforeSave() {
    console.log("checking twice");
  }
}

console.log(new CsvReport().run());
console.log(new LoudReport().run());`, out: `saved tea,3;cup,9
checking twice
saved TEA CUP` },
  story: [
    ['🍵', 'Tea', 'Boil water, put in tea, pour into a cup, add lemon.'],
    ['☕', 'Coffee', 'Boil water, put in coffee, pour into a cup, add milk.'],
    ['📜', 'One recipe', 'Boil water, put in ____, pour into a cup, add ____. Only the gaps are different.'],
  ],
  link: 'The recipe is the template method, and the gaps are the steps that child classes fill in.',
  why: 'When several classes do nearly the same thing, people copy one and change two lines. Then a step is fixed in one copy and forgotten in the other. If the order of the steps lives in one place, each version writes only what is really different, and nobody can skip a step.',
  how: [
    ['Write two versions next to each other', 'Mark what is the same. What is left are the gaps.'],
    ['Put the recipe in a base class', 'run() calls the steps in order. Do not let children override it.'],
    ['Leave the gaps open', 'abstract format(): each child must write it, and the compiler checks that.'],
    ['Add hooks sparingly', 'beforeSave() is empty. Who needs it writes it.'],
    ['Children stay small', 'If a child needs to change the order, it does not belong in this family.'],
  ],
  example: ['Three import formats', ['Each has: open, parse, check, save, write a log. 5 steps, about 100 lines.', 'Copied: 300 lines. The check was fixed in two of the three.', 'With a recipe: 80 lines shared + 3 x 20 lines for parsing = 140.', 'A new format: 20 lines, and the check cannot be forgotten.']],
  real: [
    ['Test tools', 'setUp, test, tearDown always run in this order. You only fill them.'],
    ['React class components', 'render() is called by React, not by you.'],
    ['Android', 'onCreate, onPause and onDestroy are hooks in the recipe of the system.'],
  ],
  words: [
    ['Abstract method', 'A step without code. Each child must write it.'],
    ['Hook', 'A step with empty code. A child may write it.'],
    ['Inversion of control', 'The framework calls your code.'],
  ],
  oops: [
    ['A child that overrides run()', 'Then the fixed order is gone. Make it final where the language allows, or say so clearly.'],
    ['Using it when parts should be mixed', '3 ways to parse and 3 ways to save would be 9 classes. That calls for two strategies.'],
  ],
  quiz: [
    ['Who decides the order of the steps?', ['The base class', 'The child class', 'The caller'], 'That is the point of the pattern.'],
    ['What is the difference between an abstract method and a hook?', ['One must be written, the other may be', 'Hooks are faster', 'There is none'], 'Without the abstract one the class cannot be used at all.'],
    ['You want to change the step while the program runs. What fits better?', ['Strategy', 'Template method', 'Singleton'], 'Inheritance is fixed when you write the code.'],
  ],
  remember: ['Fixed recipe, open gaps.', 'The base calls the child.', 'To mix freely, use a strategy.'],
  questions: [
    ['How would you do this without inheritance?', 'Pass the open steps in as functions: runReport({ format }). You keep the fixed order and get rid of the family tree. In TypeScript, Python and Go this is often the nicer way.'],
    ['How do you test it?', 'Write a tiny child for the test that notes which steps were called and in which order. Then test each real child only for its own step.'],
    ['What is the danger for children when the base class changes?', 'A new step in the recipe changes all of them at once. That is wanted for fixes, but it can surprise. Keep the recipe small and stable.'],
  ],
  more: ['strategy', 'factory', 'liskov', 'composition'],
});
