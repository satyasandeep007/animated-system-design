lesson({
  id: 'replication', title: 'Replication', line: 'Copies of the data, for safety and more reads',
  idea: 'One database takes the writes and the others follow. The copies are always slightly behind, and most problems come from that gap.',
  stage: sketch({
    label: 'A main database with two replicas',
    map: ['. . r1', 'app main .', '. . r2'],
    boxes: { app: 'service:App', main: ['store:Main', 'Takes every write and sends its change log to the replicas.'], r1: ['store:Replica 1', 'Replays the same changes in the same order. Serves reads.'], r2: 'store:Replica 2' },
    wires: 'app-main main-r1 main-r2 app-r1 app-r2',
    flows: [
      { name: 'Normal day', steps: [
        ['Write to the main', 'All writes go to one place, so there is one order of events.', 'app>main=name: Asha', 'main ok Asha'],
        ['The change is copied', 'A few milliseconds later both replicas have it.', 'main>r1=change log | main>r2=change log', 'r1 ok Asha; r2 ok Asha'],
        ['Reads are spread out', 'Need more read power? Add a replica.', 'app>r1=read | app>r2=read', ''],
      ] },
      { name: 'My change vanished', steps: [
        ['Asha edits her name', 'It is saved on the main.', 'app>main=name: Asha R', 'main ok Asha R'],
        ['The page reloads from a replica', 'The copy is half a second behind.', '!app>r1=my name?', 'r1 bad still Asha'],
        ['She thinks it failed', 'Nothing is lost, but it looks broken.', '!r1>app=Asha', 'app bad confused'],
        ['Fix: read your own writes', 'For a few seconds after a change, send the reads of that user to the main.', 'app>main=my name?', 'app ok Asha R; r1 ok Asha R'],
      ] },
      { name: 'The main dies', steps: [
        ['Main stops answering', 'Writes fail. Reads still work.', '!app>main=no answer', 'main down'],
        ['Promote the freshest replica', 'A monitor waits a few seconds to be sure, then picks the one that is most up to date.', '', 'r1 wait promoting'],
        ['Point the app at it', 'Writes work again. Changes that never left the old main are lost, unless you waited for a copy.', 'app>r1=write', 'r1 ok new main; r2 ok follows it'],
        ['The old main returns', 'It must be told it is not in charge any more. Two mains would each accept different writes.', '', 'main wait now a replica'],
      ] },
    ],
  }),
  points: [
    ['Async', 'The main confirms before the copies have it. Fast, but a crash can lose the last moments.'],
    ['Sync', 'The main waits for at least one copy. Nothing is lost, but every write is slower.'],
    ['Many leaders', 'Each region takes writes. Fast locally, but two regions can change the same row and you must decide who wins.'],
    ['No leader', 'Dynamo style. Write to several, read from several, and compare. See the consistency lesson for how the numbers work.'],
  ],
  use: ['Far more reads than writes', 'You must survive losing a machine', 'Reports that should not slow the main database'],
  avoid: ['Reading a balance or a seat count from a replica', 'Calling replicas a backup. A wrong DELETE is copied too', 'Letting two machines both think they are the main'],
  say: 'One main takes writes, with a synchronous copy in another zone so I can lose a machine without losing data, and async replicas for reads. After a user changes something, their reads go to the main for a few seconds.',
  questions: [
    ['How do you measure replica lag?', 'Compare the position of the replica in the change log with the main, in bytes and seconds. Alert on it and stop sending reads to one that is far behind.'],
    ['Does replication help with too many writes?', 'No. Every copy must do every write. For that you need sharding.'],
    ['What is split brain?', 'Two machines both act as the main. Prevent it with a majority vote and by blocking the old one, called fencing.'],
  ],
  more: ['consistency', 'leader-election', 'sharding', 'cap'],
});
