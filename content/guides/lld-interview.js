lesson({
  id: 'lld-interview', title: 'How to run an LLD interview', line: 'From a vague sentence to clean, running code',
  idea: 'Start small and make it work. Then show that one new rule means one new class, not a rewrite.',
  blocks: [
    { type: 'clock', title: '60 minutes', items: [[7, 'Requirements', 'Write down 4 or 5, and what is left out'], [8, 'Things and rules', 'Nouns, and who protects which rule'], [8, 'Classes', 'Fields, methods, who knows whom'], [25, 'Code', 'The main path first, running early'], [7, 'Edge cases', 'Wrong input, full, empty, twice'], [5, 'Change', 'Add one rule and show what you touch']] },
    { type: 'cards', title: 'From words to classes', items: [['1', 'Underline the nouns', 'Spot, ticket, vehicle, fee. Some become classes, many are only fields.'], ['2', 'Find the rules', '"A spot holds one vehicle." Each rule needs one class that protects it.'], ['3', 'Ask what will change', 'Prices, ways to split, order of stops. Put an interface there, and only there.'], ['4', 'List the states', 'Free, held, booked. Draw the moves between them.'], ['5', 'Write how it is used first', 'lot.park(car), lot.leave(ticket). If that reads well, the design is close.']] },
    { type: 'table', title: 'Which pattern fits?', head: ['You hear', 'Think of', 'Example'], rows: [['"There are several ways to do this"', 'Strategy', 'Split a bill, work out a fee'], ['"It depends on what happened before"', 'State', 'Vending machine, order'], ['"Tell others when this changes"', 'Observer', 'Price alerts'], ['"Undo"', 'Command', 'Text editor'], ['"Create the right kind of"', 'Factory', 'Senders, vehicles'], ['"Add logging or caching around it"', 'Decorator', 'Repositories'], ['"This library looks different"', 'Adapter', 'Payment companies'], ['"Check this, then this, then this"', 'Chain', 'Requests, approvals']] },
    { type: 'lists', title: 'What is judged', items: [['Good signs', ['It runs', 'Names that need no comment', 'Rules checked in one place', 'Time and chance are passed in, so it can be tested', 'You say which pattern you left out and why'], 'good'], ['Bad signs', ['Six interfaces with one class each', 'A Manager class that does everything', 'Public fields that anyone can change', 'Deep inheritance', 'No answer to "what if two people do this at once?"'], 'careful']] },
  ],
  questions: [
    ['How many patterns should you use?', 'As few as the problem needs. One or two for the parts that really change is normal.'],
    ['Should you write tests?', 'Offer it. Even a few lines that call your classes and print the result prove more than talking.'],
    ['What do you say about threads?', 'Name the check and the change that must stay together, say which lock you would use, and mention that several servers need the database to decide.'],
  ],
  more: ['parking-lot', 'splitwise', 'strategy', 'state', 'single-responsibility'],
});
