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
    ['VendingMachine', 'class', ['state', 'money', 'slots'], ['insertMoney(amount)', 'selectItem(code)', 'cancel()'], 'Passes every action to the current state.'],
    ['State', 'interface', [], ['insertMoney, selectItem, cancel'], 'One answer for each action, in every state.'],
    ['Waiting, HasMoney', 'classes', [], [], 'Each only knows its own rules.'],
    ['Slot', 'type', ['name, price, count'], [], ''],
  ],
  why: [
    ['State pattern', 'Without it, every method starts with the same chain of ifs, and one of them will be wrong.'],
    ['Check before you change', 'Stock, price and change are all checked first. Then everything changes together.'],
    ['The machine holds the data', 'States have no data of their own, so one object per state is enough.'],
  ],
  code: {
    // What I think at each step. A line //@ 3 in the code means: written in step 3. //@ 1-2 means: only there in steps 1 and 2
    steps: [
      ['Write the problem down', 'The same button does different things: choose without money shows the price, choose with money gives the drink. That is the sign for states.'],
      ['The buttons', 'Three things can happen to the machine: money, a choice, or cancel. Each state must answer all three, so I put them in an interface.'],
      ['The machine', 'It holds the slots, the money and the state. Each button only asks the current state what to do. So there is no long if anywhere.'],
      ['State one: waiting', 'No money yet. Coins bring us to the other state. A choice only shows the price.'],
      ['State two: has money', 'First all checks: is it sold out, is it enough? Only then I change things. So nobody loses money halfway.'],
      ['Cancel', 'Give everything back and wait again.'],
      ['Try it', 'Too little money, then enough, then a slot that is empty now. The money must come back.'],
    ],
    text: `//@ 1
// Problem: a vending machine
// Put in money, choose a slot, get the drink and the change. Cancel gives the
// money back.

//@ 3
// What is in one slot.
type Slot = { name: string; price: number; count: number };

//@ 2
// What can happen to the machine. Each state answers in its own way.
interface State {
  insertMoney(m: VendingMachine, amount: number): string;
  selectItem(m: VendingMachine, code: string): string;
  cancel(m: VendingMachine): string;
}

//@ 4
// Nobody has paid yet.
const waiting: State = {
  // The first money: from now on the other state answers.
  insertMoney(m, amount) {
    m.money = amount;
    m.state = hasMoney;
    return 'you have ' + amount;
  },
  // Without money a choice only shows the price.
  selectItem(m, code) {
    return 'price is ' + m.slot(code).price;
  },
  // There is nothing to give back.
  cancel() {
    return 'nothing to cancel';
  },
};

//@ 5
// Someone has paid and may choose.
const hasMoney: State = {
  // More money is added to what is there.
  insertMoney(m, amount) {
    m.money += amount;
    return 'you have ' + m.money;
  },
  // Check everything first, then change things.
  selectItem(m, code) {
    const slot = m.slot(code);
    if (slot.count === 0) return slot.name + ' is sold out';
    if (m.money < slot.price) return 'add ' + (slot.price - m.money);
    const change = m.money - slot.price;
    slot.count--;
    m.money = 0;
    m.state = waiting;
    return slot.name + ' and ' + change + ' back';
  },
//@ 6
  // Give all the money back and start again.
  cancel(m) {
    const back = m.money;
    m.money = 0;
    m.state = waiting;
    return back + ' back';
  },
//@ 5
};

//@ 1
// The box itself. It asks its state what to do.
class VendingMachine {
//@ 1-2

//@ 3
  state: State = waiting;
  money = 0;
  constructor(private slots: Map<string, Slot>) {}

  // Find a slot by its code, such as A1.
  slot(code: string) {
    const s = this.slots.get(code);
    if (!s) throw new Error('No slot ' + code);
    return s;
  }

  // The three buttons. They only pass the question on.
  insertMoney(amount: number) { return this.state.insertMoney(this, amount); }
  selectItem(code: string) { return this.state.selectItem(this, code); }
  cancel() { return this.state.cancel(this); }
//@ 1
}
//@ 7

const m = new VendingMachine(new Map([['A1', { name: 'cola', price: 30, count: 1 }]]));
console.log(m.selectItem('A1')); // no money: only the price
console.log(m.insertMoney(20), '|', m.selectItem('A1')); // not enough
console.log(m.insertMoney(30), '|', m.selectItem('A1')); // enough, with change
console.log(m.insertMoney(50), '|', m.selectItem('A1'), '|', m.cancel()); // sold out, so take it back`, out: `price is 30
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
  words: [
    ['State pattern', 'Each state is an object that knows what every button does in it.'],
    ['Finite state machine', 'A fixed set of states and the allowed ways between them.'],
    ['Transition', 'Going from one state to another.'],
    ['Context', 'The object whose state changes. Here it is the machine.'],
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
