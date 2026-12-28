lesson({
  id: 'cqrs', title: 'CQRS and event sourcing', line: 'One model for writing, another for reading',
  idea: 'The shape that keeps writes correct is rarely the shape a screen needs. So keep two, and update the second from events.',
  stage: sketch({
    label: 'Writes going to one model and reads coming from another',
    map: ['cmd write events', 'query view builder'],
    boxes: { cmd: ['client:Place order', 'A command: do something.'], write: ['store:Write model', 'Strict tables with rules. The truth.'], events: 'cells:Events =', builder: ['service:View builder', 'Reads events in order and keeps the view up to date.'], view: ['store:Read model', 'One ready-made row per screen. It can be thrown away and rebuilt.'], query: ['client:My orders', 'A query: show something.'] },
    wires: 'cmd-write write-events events-builder builder-view query-view',
    flows: [
      { name: 'CQRS', steps: [
        ['A command arrives', 'Check the rules and save it in strict tables.', 'cmd>write=order 7', 'write ok order 7'],
        ['Say what happened', 'An event, through an outbox so it cannot be lost.', 'write>events=placed', 'events = 7'],
        ['Build the screen in advance', 'Name, picture, total and status in one row, ready to show.', 'events>builder>view=7', 'builder ok; view ok row for 7'],
        ['Reading is one lookup', 'No joins. Reads and writes can grow separately.', 'query>view>query=my orders', 'query ok fast'],
        ['But a moment behind', 'Right after ordering, the view may not have it. The app can show the order it just sent.', '', 'view wait about 1 s late'],
      ] },
      { name: 'Event sourcing', steps: [
        ['Store only what happened', 'Not "balance 70", but each change.', 'cmd>write>events=+100', 'events = +100; write ok add only'],
        ['Keep adding', 'Events are never changed or deleted.', 'cmd>write>events=-50, +20', 'events = +100 -50 +20'],
        ['Add them up to get the present', '100 - 50 + 20 = 70. Save a snapshot now and then so this stays quick.', 'events>builder>view=70', 'view ok balance 70'],
        ['Or any day in the past', 'Stop after two events to see yesterday. A full history for free, at the price of more complexity.', 'events>builder>view=first two', 'events = *+100 *-50 +20; view ok was 50'],
      ] },
    ],
  }),
  points: [
    ['CQRS', 'Separate models for commands and queries. It can be as light as one extra table.'],
    ['Event sourcing', 'The list of events is the truth, and the current state is calculated from it.'],
    ['Not the same thing', 'CQRS works without event sourcing, and it usually should.'],
    ['Rebuild', 'A broken or new view is made again by replaying the events.'],
  ],
  use: ['Reads and writes need very different shapes or very different scale', 'Event sourcing when history itself matters, such as a ledger', 'Many different screens over the same data'],
  avoid: ['Both for a simple form over a table', 'Hiding the delay. Tell the user or show their own change at once', 'Changing old events. Add a new version and handle both'],
  say: 'Writes go to normalised tables in Postgres. From the events I keep a denormalised view per user for the order list, so that screen is one lookup. It is about a second behind, and the app shows a new order right away from the reply.',
  questions: [
    ['How do you change the shape of an event?', 'Never edit old ones. Add a new version, and convert old ones while reading.'],
    ['How do you delete personal data from events?', 'Keep personal data outside the events, or encrypt it with a key per person and delete the key.'],
  ],
  more: ['outbox', 'pub-sub', 'consistency', 'search-index'],
});
