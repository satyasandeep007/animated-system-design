lesson({
  id: 'queues', title: 'Message queues', line: 'Say "got it" now, do the work soon',
  idea: 'A queue sits between the part that asks and the part that works. Slow or broken workers no longer slow down the user.',
  stage: sketch({
    label: 'An API adding jobs to a queue that workers read',
    map: ['user api queue', '. dead worker'],
    tall: ['user . api', '. queue .', 'dead . worker'],
    boxes: { user: 'client:User', api: 'service:Orders API', queue: ['cells:Queue =', 'Jobs wait here on disk until a worker says they are done.'], worker: ['service:Email worker', 'Takes a job, does it, then confirms. No confirmation means the job comes back.'], dead: ['store:Failed jobs', 'Jobs that failed too many times wait here for a person. Often called a dead letter queue.'] },
    wires: 'user-api api-queue queue-worker worker-dead',
    flows: [
      { name: 'Normal work', steps: [
        ['Place an order', 'The user only needs to know the order is saved.', 'user>api=order', 'api wait'],
        ['Put the email in the queue', 'This takes a few milliseconds. Sending the email could take seconds.', 'api>queue=email 1', 'queue = 1'],
        ['Answer the user', 'Done, from their point of view.', 'api>user=thank you', 'user ok done; api -'],
        ['A worker takes the job', 'The job is hidden from other workers while this one has it.', 'queue>worker=email 1', 'queue = ~1; worker wait sending'],
        ['Confirm', 'Only now is it removed.', 'worker>queue=done', 'queue =; worker ok'],
      ] },
      { name: 'A rush', steps: [
        ['Sale day', 'Orders arrive ten times faster than emails can be sent.', 'user>api>queue=many', 'queue = 1 2 3 4 5 6 7'],
        ['The queue absorbs it', 'Users notice nothing. Emails are a few minutes late.', 'queue>worker=email 1', 'queue = ~1 2 3 4 5 6 7; worker wait busy'],
        ['Add workers', 'Watch the age of the oldest job. If it keeps growing, start more workers.', 'queue>worker=3 at a time', 'queue = ~1 ~2 ~3 4 5 6 7; worker ok 3 workers'],
      ] },
      { name: 'A crash', steps: [
        ['A worker dies halfway', 'It sent the email but never confirmed.', '!queue>worker=email 1', 'queue = ~1 2; worker down crashed'],
        ['The job comes back', 'After a timeout another worker gets it.', 'queue>worker=email 1 again', 'queue = ~1 2; worker wait 2nd try'],
        ['So it may run twice', 'Delivery is at least once. The worker must check whether email 1 was already sent.', 'worker>queue=done', 'queue = 2; worker ok skipped'],
        ['A job that always fails', 'After 5 tries it moves aside, so it cannot block the rest.', '!worker>dead=job 2', 'dead bad look at me; queue ='],
      ] },
    ],
  }),
  points: [
    ['Queue', 'Each job is done by one worker and then removed. RabbitMQ and SQS work like this.'],
    ['Log', 'Messages stay for days and each reader remembers its place. Kafka works like this, so you can replay the past.'],
    ['At least once', 'The normal promise. Messages can repeat, so make the work safe to repeat.'],
    ['Order', 'Usually only kept inside one partition or group. Put things that must stay in order under the same key.'],
  ],
  use: ['Work the user does not have to wait for', 'Smoothing out sudden traffic', 'Keeping one broken service from breaking another'],
  avoid: ['A queue when the user needs the answer now', 'Forgetting to watch the age of the oldest job', 'Retrying at once, for ever. Wait longer each time and stop at some point', 'Big files in messages. Send a link'],
  say: 'The API saves the order and queues the rest: email, invoice and analytics. Workers are safe to repeat because each checks the message id first. After five tries with growing waits, a job goes to a dead letter queue and we get an alert.',
  questions: [
    ['Can you get exactly-once?', 'Not for work in the outside world. You get at-least-once delivery plus work that is safe to repeat, which looks like exactly once.'],
    ['Kafka or RabbitMQ?', 'Kafka for a very high rate, many readers and replay. RabbitMQ or SQS for a list of jobs with priorities, delays and per-job retries.'],
    ['What if the queue fills up?', 'Slow the senders, drop work that no longer matters, or answer 503. Decide this before it happens. It is called back pressure.'],
  ],
  more: ['pub-sub', 'idempotency', 'outbox', 'message-broker'],
});
