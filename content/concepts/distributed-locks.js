lesson({
  id: 'distributed-locks', title: 'Distributed locks', line: 'Only one server may do this right now',
  idea: 'A lock with an expiry can be lost while you still think you hold it. A number that only goes up protects the data anyway.',
  stage: sketch({
    label: 'Two workers sharing a lock and writing to storage',
    map: ['w1 . .', '. lock store', 'w2 . .'],
    tall: ['w1 . w2', '. lock .', '. store .'],
    boxes: { w1: 'service:Worker 1', w2: 'service:Worker 2', lock: ['cache:Lock service', 'Redis, etcd or ZooKeeper. Holds who has the lock and until when.'], store: ['store:Storage', 'The thing we want to protect. It can check the number too.'] },
    wires: 'w1-lock w2-lock ?w1-store ?w2-store',
    flows: [
      { name: 'It works', steps: [
        ['Worker 1 takes the lock', 'Set it only if nobody has it, for 10 seconds.', 'w1>lock=lock, 10 s', 'lock ok held by 1; w1 ok has the lock'],
        ['Worker 2 must wait', 'The key exists, so it gets a no.', '!w2>lock=lock?', 'w2 wait waiting'],
        ['Do the work and let go', 'Delete the lock only if it is still yours.', 'w1>store=write', 'store ok; lock - free; w1 -'],
      ] },
      { name: 'It breaks', steps: [
        ['Worker 1 takes the lock', 'Ten seconds.', 'w1>lock=lock, 10 s', 'lock ok held by 1'],
        ['It freezes for 15 seconds', 'A long memory clean-up, or the machine was paused. It does not know.', '', 'w1 down frozen; lock - expired'],
        ['Worker 2 takes the lock', 'This is correct, because the lock ran out.', 'w2>lock=lock', 'lock ok held by 2; w2 ok'],
        ['Worker 2 writes', 'Fine.', 'w2>store=B', 'store ok B'],
        ['Worker 1 wakes up and writes', 'It still thinks it holds the lock. The newer work is overwritten.', '!w1>store=A', 'w1 bad too late; store bad A over B'],
      ] },
      { name: 'Fencing number', steps: [
        ['Each lock comes with a number', 'Worker 1 gets 33.', 'w1>lock=lock', 'lock ok 33; w1 ok has 33'],
        ['It freezes and the lock moves on', 'Worker 2 gets 34.', 'w2>lock=lock', 'w1 down frozen; lock ok 34; w2 ok has 34'],
        ['Worker 2 writes with 34', 'The storage remembers the highest number it has seen.', 'w2>store=B, 34', 'store ok highest 34'],
        ['Worker 1 writes with 33', '33 is lower than 34, so it is refused. The data is safe.', '!w1>store=A, 33', 'w1 bad refused; store ok still B'],
      ] },
    ],
  }),
  points: [
    ['Expiry', 'Needed, or a crashed owner would lock everyone out for ever. It also means a lock is never a full guarantee.'],
    ['Owner value', 'Store a random value and check it before you delete, so you never remove the lock of someone else.'],
    ['Fencing number', 'A number that goes up with every lock. The storage refuses older ones.'],
    ['For speed or for safety?', 'If a double run only wastes work, a simple Redis lock is fine. If it damages data, you need fencing or a database.'],
  ],
  use: ['Running a job once across many servers', 'Letting one server rebuild a cache', 'Protecting something outside your database'],
  avoid: ['A distributed lock when a row lock or a unique key would do', 'A lock with no expiry', 'Locking for the whole length of a slow job. Use a status row and a lease'],
  say: 'First I ask if the database can do it: a row lock, a unique key or a version check. If the resource is outside it, I use a lease from etcd with a fencing number, and the storage rejects any write with an older number.',
  code: { title: 'Take and release in Redis', text: `// Take it: only if free (NX), gone after 10 seconds (PX)
SET job:42 "my-random-value" NX PX 10000

// Release it: check and delete in one step, so we never delete a lock we lost
if redis.call('GET', KEYS[1]) == ARGV[1] then
  return redis.call('DEL', KEYS[1])
end
return 0` },
  questions: [
    ['Can I keep extending the lock?', 'Yes, a background timer can renew it. It lowers the risk, but a frozen process cannot renew, so fencing is still needed for safety.'],
    ['What about Redlock?', 'It takes the lock on most of several Redis servers. It survives the loss of one, but it still depends on time and gives no fencing number, so do not use it alone for safety.'],
  ],
  more: ['transactions', 'leader-election', 'cache-stampede', 'mutex'],
});
