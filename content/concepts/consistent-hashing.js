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
  code: { title: 'A small ring', text: `// Turns a text into a number that looks random, but is always the same for this text.
const hash = (text: string) => {
  let value = 2166136261;
  for (const letter of text) {
    value = Math.imul(value ^ letter.charCodeAt(0), 16777619);
  }
  value = Math.imul(value ^ (value >>> 15), 2246822519); // mix once more
  return (value ^ (value >>> 13)) >>> 0;
};

type Point = { place: number; server: string };

// Servers and keys on one circle. A key belongs to the next server.
class HashRing {
  private points: Point[];

  constructor() {
    this.points = [];
  }

  // Each server gets 200 places (virtual nodes), so the load is even.
  add(server: string) {
    for (let i = 0; i < 200; i++) {
      this.points.push({ place: hash(\`\${server}#\${i}\`), server });
    }
    this.points.sort((a, b) => a.place - b.place);
  }

  // Go on from the place of the key until you meet a server.
  find(key: string) {
    const place = hash(key);
    const next = this.points.find(point => point.place >= place);
    return next ? next.server : this.points[0].server; // past the end, start again
  }
}

const ring = new HashRing();
ring.add("A");
ring.add("B");
ring.add("C");

const before = new Map<string, string>();
for (let i = 0; i < 10000; i++) {
  before.set(\`user\${i}\`, ring.find(\`user\${i}\`));
}

ring.add("D");

const moved = [...before.keys()].filter(key => ring.find(key) !== before.get(key));
console.log("moved about a quarter:", moved.length > 1500 && moved.length < 3500);
console.log("all of them went to D:", moved.every(key => ring.find(key) === "D"));`, out: `moved about a quarter: true
all of them went to D: true` },
  story: [
    ['🎂', 'Guests at a round table', 'Four waiters stand around a round table. Each one serves the guests up to the next waiter.'],
    ['🙋‍♀️', 'A fifth waiter comes', 'She steps in between two others and takes some guests from one of them. Everyone else keeps their waiter.'],
    ['😫', 'The bad way', 'Counting off "1, 2, 3, 4" again with 5 waiters would give nearly every guest a new one.'],
  ],
  link: 'The table is the hash ring, waiters are servers and guests are keys. Counting off again is hash % N.',
  why: 'With hash(key) % N, changing N changes the answer for almost every key. For a cache that means nearly everything is suddenly a miss, and for a database nearly everything has to move. Consistent hashing changes only the part that belongs to the server that came or went.',
  how: [
    ['Make a ring', 'Think of all hash values, 0 to about 4 billion, as a circle.'],
    ['Put servers on it', 'Hash the name of each server. That is its place on the circle.'],
    ['Put keys on it', 'Hash the key and walk clockwise. The first server you meet owns the key.'],
    ['Add a server', 'It takes over only the part between itself and the server before it. All other keys stay.'],
    ['Use many points per server', 'With one point each the parts are very uneven. Give every server 100 or more points (virtual nodes). The load evens out, and when a server dies its keys spread over all others.'],
  ],
  example: ['From 4 to 5 cache servers, 1 million keys', ['hash % N: a key stays only if hash % 4 equals hash % 5.', 'That is true for 1 in 5 keys. 800,000 keys move.', 'With the ring, the new server takes its fair fifth.', '200,000 keys move and 800,000 stay.', 'For the database behind it: a small bump instead of a stampede.']],
  real: [
    ['Cassandra and DynamoDB', 'Place data on a ring of this kind.'],
    ['Cache clients', 'Memcached clients choose the server this way (ketama).'],
    ['Redis Cluster', 'Uses 16,384 fixed slots instead. A different trick with the same goal.'],
  ],
  words: [
    ['Hash', 'A function that turns any text into a number that looks random but is always the same.'],
    ['Hash ring', 'All possible hash values bent into a circle.'],
    ['Virtual node', 'One of many points on the ring that belong to the same server.'],
  ],
  oops: [
    ['"It spreads load perfectly"', 'It spreads keys. One very popular key is still on one server.'],
    ['Leaving out virtual nodes', 'Mention them. Without them some servers get several times more than others.'],
  ],
  quiz: [
    ['A server leaves the ring. Who gets its keys?', ['The next servers clockwise', 'All keys are placed again', 'Nobody, they are lost'], 'Only its own part changes owner.'],
    ['Why give each server many points on the ring?', ['To even out the load', 'To make hashing faster', 'To store each key many times'], 'Many small pieces average out better than one big one.'],
    ['What goes wrong with hash % N when N changes?', ['Most keys get a new server', 'The hash gets slower', 'Keys collide'], 'From 4 to 5 servers, about 80% of the keys move.'],
  ],
  remember: ['Keys and servers on one circle, walk clockwise.', 'Adding a server moves only about 1/N of the keys.', 'Virtual nodes keep it even.'],
  questions: [
    ['How is a key found quickly?', 'Keep the points sorted and use binary search. The simple version here scans, which is fine for a few hundred points.'],
    ['How are replicas placed?', 'Keep walking clockwise and store copies on the next two different machines, ideally in different zones.'],
  ],
  more: ['sharding', 'caching', 'load-balancing'],
});
