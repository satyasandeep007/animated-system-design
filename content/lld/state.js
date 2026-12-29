lesson({
  id: 'state', title: 'State', line: 'What you can do depends on where you are',
  idea: 'Give each state its own object that knows what is allowed. No more checking "if paid and not shipped and not cancelled".',
  stage: sketch({
    label: 'An order moving through its states',
    map: ['placed paid shipped', '. cancelled .'],
    tall: ['placed', 'paid', 'shipped', 'cancelled'],
    boxes: { placed: ['state:Placed', 'Can be paid or cancelled.'], paid: ['state:Paid', 'Can be shipped, or cancelled with a refund.'], shipped: ['state:Shipped', 'Cannot be cancelled any more.'], cancelled: ['state:Cancelled', 'The end. Nothing is allowed here.'] },
    wires: 'placed-paid paid-shipped placed-cancelled paid-cancelled ?shipped-cancelled',
    flows: [
      { name: 'The normal way', steps: [
        ['A new order', 'Allowed now: pay, cancel.', '', 'placed ok you are here'],
        ['pay()', 'Placed knows that the next state is Paid.', 'placed>paid=pay()', 'placed -; paid ok you are here'],
        ['ship()', 'Allowed only because we are in Paid.', 'paid>shipped=ship()', 'paid -; shipped ok you are here'],
      ] },
      { name: 'Not allowed', steps: [
        ['It is already shipped', 'The truck has left.', '', 'shipped ok you are here'],
        ['cancel()', 'Shipped has no such move, so it answers with a clear error.', '!shipped>cancelled=cancel()', 'shipped bad not possible'],
        ['Nothing changed', 'The order is still valid. No half-cancelled order can exist.', '', 'shipped ok still here'],
      ] },
      { name: 'Same call, other effect', steps: [
        ['Cancel before paying', 'Just close it.', 'placed>cancelled=cancel()', 'cancelled ok no refund'],
        ['Cancel after paying', 'The Paid state knows that it must also refund.', 'paid>cancelled=cancel()', 'cancelled ok refund sent'],
      ] },
    ],
  }),
  points: [
    ['State machine', 'A list of states and the moves between them. Draw it before you write code.'],
    ['Table or classes', 'A small table of allowed moves is often enough. Use classes when each state has real behaviour.'],
    ['Impossible stays impossible', 'One status field instead of isPaid, isShipped and isCancelled, which allow nonsense together.'],
    ['Save the history', 'Write down each move with the time and who did it. Support will thank you.'],
  ],
  use: ['Orders, payments, bookings, tickets', 'Machines: vending machine, elevator, traffic light', 'A class with many true/false flags'],
  avoid: ['Classes for two states', 'Changing the status field from anywhere. Only the machine may do it'],
  say: 'An order has one status and a table of allowed moves. Every change goes through one function that checks the table, and in SQL I update with "WHERE status = paid", so two requests cannot both ship it.',
  code: { title: 'A table of allowed moves', text: `type Status = "PLACED" | "PAID" | "SHIPPED" | "CANCELLED";

// From each state: which action is allowed, and where does it lead?
const transitions: Record<Status, Record<string, Status>> = {
  PLACED: { pay: "PAID", cancel: "CANCELLED" },
  PAID: { ship: "SHIPPED", cancel: "CANCELLED" },
  SHIPPED: {},
  CANCELLED: {},
};

// It looks up in the table what is allowed.
class Order {
  status: Status;

  constructor() {
    this.status = "PLACED";
  }

  // Not in the table means not allowed. There is no long if.
  handle(action: string) {
    const nextStatus = transitions[this.status][action];
    if (!nextStatus) throw new Error(\`Cannot \${action} when \${this.status}\`);

    this.status = nextStatus;
    return this.status;
  }
}

const order = new Order();
console.log(order.handle("pay"));
console.log(order.handle("ship"));

try {
  order.handle("cancel");
} catch (err) {
  console.log((err as Error).message);
}`, out: `PAID
SHIPPED
Cannot cancel when SHIPPED` },
  story: [
    ['🚦', 'A traffic light', 'Red, green, yellow. What happens next depends on where it is now.'],
    ['📱', 'The same button', 'Press the side button: if the phone is off it starts, if it is on it goes to sleep. One button, different results.'],
    ['🙅', 'Some things are not possible', 'You cannot answer a call when there is none. In that state the button does not exist.'],
  ],
  link: 'Each situation is a state object. The button is a method, and the state decides what it does and which state comes next.',
  why: 'Many things go through stages: orders, machines, calls. With flags such as isPaid, isShipped and isCancelled, you get mixes that make no sense, and each method begins with a row of ifs. With states there is always exactly one, and each knows what is allowed.',
  how: [
    ['Draw the states first', 'Boxes and arrows: draft, paid, shipped, delivered, cancelled. Do this in the interview.'],
    ['One interface with all actions', 'pay(), ship(), cancel().'],
    ['One class for each state', 'Paid.ship() moves on to Shipped. Draft.ship() says "pay first".'],
    ['The object passes calls on', 'order.ship() calls this.state.ship(this).'],
    ['The state sets the next one', 'order.state = new Shipped(). The change is written where it happens.'],
  ],
  example: ['Flags or states', ['3 flags give 2 x 2 x 2 = 8 mixes.', 'Only 4 make sense. "Cancelled and shipped" is one of the other 4.', 'With states only the 4 real ones exist.', 'New state "returned": one class and one new arrow from delivered.', 'All other states stay as they are.']],
  real: [
    ['Orders and payments', 'A payment that was refunded cannot be captured again.'],
    ['TCP connections', 'Listen, established, closed: a state machine that is decades old.'],
    ['Games', 'A figure that stands, runs, jumps or falls.'],
  ],
  words: [
    ['State machine', 'A set of states and the allowed ways between them.'],
    ['Transition', 'Going from one state to another.'],
    ['Guard', 'A condition that must be true for a transition.'],
  ],
  oops: [
    ['A class per state for something with two states', 'An enum and a small table of allowed steps is often clearer.'],
    ['Forgetting the database', 'Two servers can change one order. Save with WHERE state = "paid", so only one wins.'],
  ],
  quiz: [
    ['Where is it decided that a draft cannot be shipped?', ['In the draft state', 'In each caller', 'In the database only'], 'Each state answers for itself.'],
    ['What is wrong with several true/false flags?', ['They allow mixes that make no sense', 'They take too much memory', 'They cannot be saved'], 'One state field can only have one value at a time.'],
    ['What should you do first in an interview?', ['Draw the states and arrows', 'Write the classes', 'Choose a database'], 'The drawing shows missing cases before you write code.'],
  ],
  remember: ['Always exactly one state.', 'The state decides what is allowed and what comes next.', 'Draw it before you write it.'],
  questions: [
    ['How do you store this in a database?', 'One status column, and updates that name the old status: UPDATE ... SET status = shipped WHERE id = 7 AND status = paid. Zero rows changed means someone was faster.'],
    ['Who decides the next state?', 'Either the current state or the machine that holds the table. Pick one and keep it in one place.'],
  ],
  more: ['strategy', 'vending-machine', 'elevator', 'command'],
});
