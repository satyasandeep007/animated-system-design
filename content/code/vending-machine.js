lesson({
  id: 'vending-machine', title: 'Vending machine', line: 'The same button does different things at different times',
  idea: 'Draw the states first. Each state decides what coins, buttons and cancel mean right now.',
  stage: sketch({
    label: 'A vending machine moving between its states',
    map: ['user idle money', 'stock give .'],
    tall: ['user idle', 'give money', 'stock .'],
    boxes: { user: 'client:Customer', idle: ['state:Waiting', 'Only takes money.'], money: ['state:Has money', 'Takes more money, a choice or cancel.'], give: ['state:Giving', 'Busy for a moment. Takes nothing.'], stock: ['cells:Stock = cola:1 chip:3', 'What is inside.'] },
    wires: 'user-idle idle-money money-give give-idle give-stock ?money-user ?give-user',
    flows: [
      { name: 'Buy a cola', steps: [
        ['It is waiting', 'No money inside.', '', 'idle ok now'],
        ['Put in 50', 'The state changes to "has money".', 'user>idle>money=50', 'idle -; money ok 50'],
        ['Choose cola, 30', 'Enough money, and one is left.', 'money>give=cola', 'money -; give ok cola'],
        ['Give the cola and the change', 'Stock goes down and 20 comes back.', 'give>stock | give>user=cola + 20', 'stock = *cola:0 chip:3; user ok cola + 20'],
        ['Back to waiting', 'Ready for the next person.', 'give>idle', 'give -; idle ok now'],
      ] },
      { name: 'What can go wrong', steps: [
        ['Press cola without money', 'In this state the button only shows the price.', '!user>idle=cola', 'idle wait price: 30'],
        ['Put in 50, but it is sold out', 'Stay in "has money", so another choice is possible.', 'user>idle>money=50', 'idle -; money bad sold out; stock = !cola:0 chip:3'],
        ['Cancel', 'All the money comes back.', 'money>user=50 back', 'money -; idle ok now; user ok 50 back'],
      ] },
    ],
  }),
  needs: ['Take money, let the customer choose, give the item and the change', 'Handle: not enough money, sold out, cancel', 'Never take money without giving something', 'Staff can refill it'],
  ask: ['Which coins and notes?', 'Card payments too?', 'What if there is no change left?', 'One item per payment, or several?'],
  classes: [
    ['VendingMachine', 'class', ['state', 'money', 'slots'], ['insert(amount)', 'choose(code)', 'cancel()'], 'Passes every action to the current state.'],
    ['State', 'interface', [], ['insert, choose, cancel'], 'One answer for each action, in every state.'],
    ['Waiting, HasMoney', 'classes', [], [], 'Each only knows its own rules.'],
    ['Slot', 'type', ['name, price, count'], [], ''],
  ],
  why: [
    ['State pattern', 'Without it, every method starts with the same chain of ifs, and one of them will be wrong.'],
    ['Check before you change', 'Stock, price and change are all checked first. Then everything changes together.'],
    ['The machine holds the data', 'States have no data of their own, so one object per state is enough.'],
  ],
  code: { text: `type Slot = { name: string; price: number; count: number };

interface State {
  insert(m: Machine, amount: number): string;
  choose(m: Machine, code: string): string;
  cancel(m: Machine): string;
}
const waiting: State = {
  insert(m, amount) { m.money = amount; m.state = hasMoney; return 'you have ' + amount; },
  choose(m, code) { return 'price is ' + m.slot(code).price; },
  cancel() { return 'nothing to cancel'; },
};
const hasMoney: State = {
  insert(m, amount) { m.money += amount; return 'you have ' + m.money; },
  choose(m, code) {
    const slot = m.slot(code);
    if (slot.count === 0) return slot.name + ' is sold out';
    if (m.money < slot.price) return 'add ' + (slot.price - m.money);
    const change = m.money - slot.price;  // all checks passed, now change things
    slot.count--;
    m.money = 0;
    m.state = waiting;
    return slot.name + ' and ' + change + ' back';
  },
  cancel(m) { const back = m.money; m.money = 0; m.state = waiting; return back + ' back'; },
};

class Machine {
  state: State = waiting;
  money = 0;
  constructor(private slots: Map<string, Slot>) {}
  slot(code: string) { const s = this.slots.get(code); if (!s) throw new Error('No slot ' + code); return s; }
  insert(amount: number) { return this.state.insert(this, amount); }
  choose(code: string) { return this.state.choose(this, code); }
  cancel() { return this.state.cancel(this); }
}

const m = new Machine(new Map([['A1', { name: 'cola', price: 30, count: 1 }]]));
console.log(m.choose('A1'));
console.log(m.insert(20), '|', m.choose('A1'));
console.log(m.insert(30), '|', m.choose('A1'));
console.log(m.insert(50), '|', m.choose('A1'), '|', m.cancel());`, out: `price is 30
you have 20 | add 10
you have 50 | cola and 20 back
you have 50 | cola is sold out | 50 back` },
  how: [
    ['Draw the states', 'Waiting, has money. Arrows: insert goes to has money, choose or cancel goes back. The drawing is half of the solution.'],
    ['Make a table', 'Rows are states, columns are the actions insert, choose and cancel. Fill every cell, also "please insert money first".'],
    ['One class for each row', 'Each state answers all three actions. The machine passes the call to its current state.'],
    ['Check everything, then change everything', 'Is it there? Is the money enough? Can we give change? Only then take the money, give the item and the change.'],
    ['Add something new', 'Card payment is one more state, "waiting for the bank". The others stay as they are.'],
  ],
  oops: [
    ['Booleans such as hasMoney and isSoldOut', 'They allow mixes that make no sense. One state field cannot.'],
    ['Taking the money before checking the change', 'If you cannot give change, say so before the item falls.'],
    ['Money as a decimal number', '0.1 + 0.2 is not exactly 0.3 in a computer. Count in whole cents or paise.'],
  ],
  quiz: [
    ['Someone presses a button without paying. Who answers?', ['The waiting state', 'The slot', 'The payment company'], 'Each state has an answer for each action.'],
    ['What is checked before the item falls?', ['Stock, money and change', 'Only the stock', 'Nothing'], 'After that, all changes happen together.'],
    ['What do you draw first in the interview?', ['States and arrows', 'The class for coins', 'The database'], 'It shows the missing cases right away.'],
  ],
  remember: ['Draw the states first.', 'Fill in each action in each state.', 'Check everything, then change everything.'],
  questions: [
    ['How do you give change from real coins?', 'Keep a count of each coin. Take the largest first if your coins allow it, otherwise search for a combination. If there is none, refuse the sale before taking the item out.'],
    ['What if the power goes out while it gives the item?', 'Write each step to storage before doing it. On restart, look at the last step and finish it or give the money back.'],
    ['How do you add cards?', 'A Payment interface with coins and card behind it. A card is first reserved, and only charged when the item has dropped.'],
  ],
  more: ['state', 'elevator', 'strategy'],
});
