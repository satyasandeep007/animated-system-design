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
  code: { title: 'Run forward, undo backward', text: `type Step = { name: string; run: () => void; undo: () => void };

function runSaga(steps: Step[]) {
  const done: Step[] = [];
  try {
    for (const step of steps) { step.run(); done.push(step); }
    return 'booked';
  } catch (e) {
    for (const step of done.reverse()) step.undo(); // the last one first
    return 'cancelled: ' + (e as Error).message;
  }
}

const log = (s: string) => () => console.log(s);
console.log(runSaga([
  { name: 'flight', run: log('reserve flight'), undo: log('cancel flight') },
  { name: 'hotel', run: log('reserve hotel'), undo: log('cancel hotel') },
  { name: 'pay', run: () => { throw new Error('card refused'); }, undo: log('refund') },
]));`, out: `reserve flight
reserve hotel
cancel hotel
cancel flight
cancelled: card refused` },
  questions: [
    ['What if the coordinator crashes?', 'Its state is in a database. On restart it reads the last finished step and goes on. Steps may run twice, so they need idempotency keys.'],
    ['Why not two-phase commit?', 'All parties hold locks until everyone agrees. One slow party blocks the rest, and outside companies will not join.'],
    ['What is a pivot step?', 'The point of no return. Before it, failure means undo. After it, every step must be retried until it works.'],
  ],
  more: ['outbox', 'idempotency', 'transactions', 'microservices'],
});
