lesson({
  id: 'saga', title: 'Saga pattern', line: 'A long job across services, with an undo for each step',
  idea: 'No single transaction covers three services. So each step commits alone, and if a later one fails, the earlier ones are undone.',
  stage: sketch({
    label: 'A trip booked across three services by a coordinator',
    map: ['. . flight', 'user saga hotel', '. . pay'],
    boxes: { user: 'client:Traveller', saga: ['service:Trip saga', 'Knows the steps and their undo steps. It saves its progress, so a restart continues where it stopped.'], flight: 'service:Flight', hotel: 'service:Hotel', pay: 'service:Payment' },
    wires: 'user-saga saga-flight saga-hotel saga-pay',
    flows: [
      { name: 'All goes well', steps: [
        ['Book a trip', 'The answer is "we are working on it", because this can take a while.', 'user>saga=trip', 'saga wait step 1'],
        ['Reserve the flight', 'A real booking in the database of that service.', 'saga>flight=reserve', 'flight ok reserved; saga wait step 2'],
        ['Reserve the hotel', 'Each step is its own small transaction.', 'saga>hotel=reserve', 'hotel ok reserved; saga wait step 3'],
        ['Take the money', 'Put the step that is hardest to undo near the end.', 'saga>pay=charge', 'pay ok paid'],
        ['Confirm', 'All steps are done.', 'saga>user=confirmed', 'saga ok done; user ok trip booked'],
      ] },
      { name: 'The payment fails', steps: [
        ['Two steps are done', 'Flight and hotel are reserved.', 'saga>flight | saga>hotel', 'flight ok reserved; hotel ok reserved; saga wait step 3'],
        ['The card is refused', 'We cannot continue.', '!saga>pay=refused', 'pay bad refused; saga bad undo'],
        ['Undo the hotel', 'Go backwards. This is a new action, a cancellation, not a rollback.', '~saga>hotel=cancel', 'hotel wait cancelled'],
        ['Undo the flight', 'If this call fails, keep trying. An undo step must finish in the end.', '~saga>flight=cancel', 'flight wait cancelled'],
        ['Tell the traveller', 'Nothing is half booked.', 'saga>user=not booked', 'user bad card refused; saga ok clean'],
      ] },
    ],
  }),
  points: [
    ['Orchestration', 'One coordinator calls each step. Easy to follow and to debug. Good when there are more than two or three steps.'],
    ['Choreography', 'Each service reacts to events of the others. No centre, but the whole flow is hard to see.'],
    ['Compensation', 'An action that makes up for an earlier one, such as a refund. An email cannot be unsent, only corrected.'],
    ['No isolation', 'Others can see the middle state. Show "pending" and hold things instead of selling them.'],
  ],
  use: ['A process that crosses services or companies', 'Steps that take seconds or days', 'Each step has a sensible undo'],
  avoid: ['A saga when one database transaction would do', 'Steps that are not safe to repeat', 'Forgetting that the undo can fail too'],
  say: 'An orchestrator reserves the flight, reserves the hotel, then charges. It saves its state after every step. If the charge fails it cancels in reverse order and retries until the cancellations succeed. Every step has an idempotency key.',
  code: { title: 'Run forward, undo backward', text: `//@ ts
type Step = { name: string; run: () => void; undo: () => void };

//@ js
// A step is { name, run, undo }. Both run and undo are functions.

//@ all
// Do the steps in order. If one fails, undo the finished ones.
const runSaga = (steps: Step[]) => {
  const done: Step[] = [];

  try {
    for (const step of steps) {
      step.run();
      done.push(step);
    }
    return "booked";
  } catch (err) {
    for (const step of done.reverse()) {
      step.undo(); // the last one first
    }
    return \`cancelled: \${(err as Error).message}\`;
  }
};

// A step that only prints what it does.
const log = (text: string) => () => console.log(text);

// The card company says no.
const payByCard = () => {
  throw new Error("card refused");
};

const result = runSaga([
  { name: "flight", run: log("reserve flight"), undo: log("cancel flight") },
  { name: "hotel", run: log("reserve hotel"), undo: log("cancel hotel") },
  { name: "pay", run: payByCard, undo: log("refund") },
]);
console.log(result);`, out: `reserve flight
reserve hotel
cancel hotel
cancel flight
cancelled: card refused` },
  story: [
    ['✈️', 'Book a holiday', 'You book a flight, then a hotel, then a car. Each is with a different company.'],
    ['🚗❌', 'No car left', 'The flight and the hotel are already booked, but there is no car, and without one the trip makes no sense.'],
    ['📞↩️', 'Undo, backwards', 'You call the hotel and cancel, then the airline and cancel. It is not as if nothing happened, but it is settled.'],
  ],
  link: 'Each booking is a local transaction in its own service. Cancelling is a compensation. The whole trip, with its undo plan, is a saga.',
  why: 'When every service has its own database, no single transaction can cover an order, a payment and the stock. If the third step fails, the first two are already saved. A saga is a plan for this: go forward step by step, and if one step fails, undo the finished ones in reverse order.',
  how: [
    ['Cut the job into steps', 'Create order, reserve stock, take payment, confirm. Each is saved in its own service.'],
    ['Write an undo for each', 'Cancel order, release stock, refund. An undo is a new action. It does not erase what happened.'],
    ['Someone keeps track', 'Orchestration: one coordinator calls each step and saves how far it is. Choreography: every service reacts to the event of the one before.'],
    ['On failure, go backwards', 'Payment refused? Release the stock, then cancel the order.'],
    ['Undo must work in the end', 'Try again until it does, so make each undo safe to repeat. If it never works, a person has to help.'],
  ],
  example: ['An order that fails at the third step', ['Step 1: order 7 is created with the state "pending".', 'Step 2: 1 phone is reserved. Stock 5 becomes 4.', 'Step 3: the card is refused.', 'Undo 2: release the phone. Stock is 5 again.', 'Undo 1: order 7 becomes "cancelled". The customer sees "payment failed", and no phone is stuck.']],
  real: [
    ['Travel sites', 'Flight, hotel and car come from different companies.'],
    ['Food delivery', 'If no restaurant accepts, the payment is given back.'],
    ['Temporal, AWS Step Functions', 'Tools that remember how far each saga is, even after a crash.'],
  ],
  words: [
    ['Compensation', 'An action that makes up for an earlier one, such as a refund.'],
    ['Orchestration', 'One coordinator tells each service what to do.'],
    ['Choreography', 'No boss. Each service listens to events and acts.'],
  ],
  oops: [
    ['"A saga is a distributed transaction"', 'It has no isolation. Others can see the half finished state, so show it as "pending".'],
    ['Doing the hard to undo step first', 'Mails and transfers are hard to take back. Do them last.'],
  ],
  quiz: [
    ['Steps 1 and 2 are done and step 3 fails. In which order do you undo?', ['Step 2, then step 1', 'Step 1, then step 2', 'Only step 3'], 'Backwards, because later steps may depend on earlier ones.'],
    ['When is choreography a poor choice?', ['With many steps, because nobody sees the whole', 'With two simple steps', 'When services use events'], 'You have to read five services to understand one flow.'],
    ['What is the undo of "email sent"?', ['There is none, so send a second mail or do it last', 'Delete the email', 'Roll back the database'], 'Some things cannot be taken back. Plan the order of steps around them.'],
  ],
  remember: ['Each step saves by itself and has an undo.', 'On failure, undo in reverse order.', 'Others can see the middle, so name it "pending".'],
  questions: [
    ['What if the coordinator crashes?', 'Its state is in a database. On restart it reads the last finished step and goes on. Steps may run twice, so they need idempotency keys.'],
    ['Why not two-phase commit?', 'All parties hold locks until everyone agrees. One slow party blocks the rest, and outside companies will not join.'],
    ['What is a pivot step?', 'The point of no return. Before it, failure means undo. After it, every step must be retried until it works.'],
  ],
  more: ['outbox', 'idempotency', 'transactions', 'microservices'],
});
