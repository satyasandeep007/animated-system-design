lesson({
  id: 'consistent-hashing', title: 'Consistent hashing', line: 'Add a server without moving every key',
  idea: 'Put servers and keys on the same circle. A key belongs to the next server clockwise, so a new server only takes keys from its neighbour.',
  stage: sketch({
    label: 'Keys placed on servers, first with modulo and then on a ring',
    map: ['mod a b', 'ring c d'],
    tall: ['mod ring', 'a b', 'c d'],
    boxes: { mod: ['state:hash % N', 'Divide by the number of servers and keep the remainder.'], ring: ['state:Hash ring', 'A circle of numbers. Walk clockwise from the key to the first server.'], a: 'cells:Server A =', b: 'cells:Server B =', c: 'cells:Server C =', d: 'cells:Server D =' },
    wires: '?mod-a ?ring-a',
    flows: [
      { name: 'The simple way', steps: [
        ['Three servers, nine keys', 'Key 7 goes to 7 % 3 = 1, which is server B.', 'mod>a | mod>b | mod>c', 'a = 3 6 9; b = 1 4 7; c = 2 5 8; d ='],
        ['Add a fourth server', 'Now it is 7 % 4 = 3, which is server D. Nearly every answer changes.', '!mod>a | !mod>b | !mod>c | !mod>d', 'a = !4 !8; b = 1 !5 !9; c = 2 !6; d = !3 !7'],
        ['Only keys 1 and 2 stayed', 'For a cache this means almost everything is a miss at once.', '', 'mod bad 7 of 9 moved'],
      ] },
      { name: 'The ring', steps: [
        ['Servers sit at points on a circle', 'A at 3, B at 6, C at 9. A key goes to the next server clockwise.', 'ring>a | ring>b | ring>c', 'a = 1 2 3; b = 4 5 6; c = 7 8 9; d ='],
        ['Add D at point 8', 'D takes keys 7 and 8 from C. Nobody else is touched.', 'c>d=7, 8', 'c = 9; d = *7 *8'],
        ['Two keys moved, not seven', 'On average only 1 key in N moves, where N is the number of servers.', '', 'ring ok 2 of 9 moved'],
        ['Server B dies', 'Its keys go to the next one clockwise. The rest stay.', 'b>d=4, 5, 6', 'b =; d = *4 *5 *6 7 8'],
        ['Virtual nodes even it out', 'D now has five keys and C has one. Give each server many small points, so the keys of a dead one spread over everyone.', '', 'ring ok 100s of points'],
      ] },
    ],
  }),
  points: [
    ['The problem', 'hash % N changes almost every answer when N changes.'],
    ['The ring', 'Only the keys between the new server and the one before it move.'],
    ['Virtual nodes', 'Each server appears at 100 or more points. Load is even, and a bigger machine can have more points.'],
    ['Other ways', 'Fixed slots, such as the 16,384 slots of Redis Cluster, or rendezvous hashing. Same goal: few keys move.'],
  ],
  use: ['Caches spread over many servers', 'Databases that split data over machines, such as Cassandra and DynamoDB', 'Sending the same user or key to the same server'],
  avoid: ['A ring with one point per server. The load will be uneven', 'Expecting it to fix a hot key. One key still has one home', 'Using it when a simple lookup table would do'],
  say: 'I map keys to cache servers with consistent hashing and virtual nodes. When a server joins or leaves, only about 1/N of the keys move, so the database does not get a flood of misses.',
  code: { title: 'A small ring', text: `const hash = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); return (h ^ (h >>> 13)) >>> 0; };

class Ring {
  private points: [number, string][] = [];

  add(server: string) {
    for (let i = 0; i < 200; i++) this.points.push([hash(server + '#' + i), server]); // virtual nodes
    this.points.sort((a, b) => a[0] - b[0]);
  }
  find(key: string) {
    const h = hash(key);
    return (this.points.find(p => p[0] >= h) ?? this.points[0])[1]; // past the end, start again
  }
}

const ring = new Ring();
['A', 'B', 'C'].forEach(s => ring.add(s));
const keys = Array.from({ length: 10000 }, (_, i) => 'user' + i);
const before = keys.map(k => ring.find(k));

ring.add('D');
const moved = keys.filter((k, i) => ring.find(k) !== before[i]);
console.log('moved about a quarter:', moved.length > 1500 && moved.length < 3500);
console.log('all of them went to D:', moved.every(k => ring.find(k) === 'D'));`, out: `moved about a quarter: true
all of them went to D: true` },
  questions: [
    ['How is a key found quickly?', 'Keep the points sorted and use binary search. The simple version here scans, which is fine for a few hundred points.'],
    ['How are replicas placed?', 'Keep walking clockwise and store copies on the next two different machines, ideally in different zones.'],
  ],
  more: ['sharding', 'caching', 'load-balancing'],
});
