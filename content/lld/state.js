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
  code: { title: 'A table of allowed moves', text: `type Status = 'placed' | 'paid' | 'shipped' | 'cancelled';
const moves: Record<Status, Partial<Record<string, Status>>> = {
  placed: { pay: 'paid', cancel: 'cancelled' },
  paid: { ship: 'shipped', cancel: 'cancelled' },
  shipped: {},
  cancelled: {},
};

class Order {
  status: Status = 'placed';
  do(action: string) {
    const next = moves[this.status][action];
    if (!next) throw new Error('Cannot ' + action + ' when ' + this.status);
    this.status = next;
    return this.status;
  }
}

const order = new Order();
console.log(order.do('pay'));
console.log(order.do('ship'));
try { order.do('cancel'); } catch (e) { console.log((e as Error).message); }`, out: `paid
shipped
Cannot cancel when shipped` },
  questions: [
    ['How do you store this in a database?', 'One status column, and updates that name the old status: UPDATE ... SET status = shipped WHERE id = 7 AND status = paid. Zero rows changed means someone was faster.'],
    ['Who decides the next state?', 'Either the current state or the machine that holds the table. Pick one and keep it in one place.'],
  ],
  more: ['strategy', 'vending-machine', 'elevator', 'command'],
});
