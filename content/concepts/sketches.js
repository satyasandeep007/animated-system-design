lesson({
  id: 'sketches', title: 'Sketches: HyperLogLog and count-min', line: 'Count huge streams in a few kilobytes, with a small known error',
  idea: 'Exact counts over billions of events need huge memory. Sketches keep a tiny summary that answers "how many different" or "how often" with an error of about 1%.',
  stage: sketch({
    label: 'A stream of page views counted by two small sketches',
    map: ['events stream hll', '. . cms'],
    boxes: { events: 'client:Page views', stream: ['service:Counter', 'Sees every event once.'], hll: ['state:HyperLogLog', '12 KB. How many different users?'], cms: ['state:Count-min', 'A small table. How often each item?'] },
    wires: 'events-stream stream-hll stream-cms',
    flows: [
      { name: 'Count a day', steps: [
        ['Billions of views arrive', 'Keeping every user id would take gigabytes.', 'events>stream=view by user 42', 'stream wait busy'],
        ['Different users', 'HyperLogLog keeps hashes of ids in 12 KB, and the error stays near 1%.', 'stream>hll=add user 42', 'hll ok about 48 M'],
        ['Top pages', 'Count-min adds 1 in a few cells of a small table.', 'stream>cms=add /pricing', 'cms ok /pricing 1.2 M'],
        ['Merge across servers', 'Sketches from 50 servers merge into one with no extra error.', 'stream>hll=merge 50', 'hll ok one total'],
      ] },
    ],
  }),
  points: [
    ['HyperLogLog', '"How many different?" Unique visitors, unique cards. About 12 KB for any count.'],
    ['Count-min sketch', '"How often?" Hits per item. May count too high, never too low.'],
    ['Bloom filter', '"Seen before?" The third sketch, with its own lesson.'],
    ['Mergeable', 'Sketches from many machines add up, so they fit streams and shards.'],
  ],
  use: ['Unique counts on dashboards: visitors, devices, cards', 'Heavy hitters: hot keys, top pages, abusive callers', 'When 1% error is fine and memory is not'],
  avoid: ['Money, limits and anything that must be exact', 'Small data that fits in a normal set'],
  say: 'Daily unique users per merchant come from a HyperLogLog per merchant per day, about 12 KB each, merged across all servers. For finding hot API keys we use a count-min sketch and check the top ones exactly.',
  code: { title: 'A tiny count-min sketch', text: `// Counts how often items appear, using a small table.
class CountMin {
  private rows: number[][];
  private width: number;

  constructor(depth: number, width: number) {
    this.width = width;
    this.rows = Array.from({ length: depth }, () => new Array(width).fill(0));
  }

  // A simple hash that is different for each row.
  private hash(item: string, row: number) {
    let h = row + 7;
    for (const c of item) h = (h * 31 + c.charCodeAt(0)) % 1000003;
    return h % this.width;
  }

  // Add one to a cell in every row.
  add(item: string) {
    this.rows.forEach((r, i) => r[this.hash(item, i)]++);
  }

  // The smallest cell is the best guess. It is never too low.
  count(item: string) {
    return Math.min(...this.rows.map((r, i) => r[this.hash(item, i)]));
  }
}

const sketch = new CountMin(4, 64);
for (let i = 0; i < 500; i++) sketch.add("/pricing");
for (let i = 0; i < 20; i++) sketch.add("/careers");
sketch.add("/terms");
console.log(sketch.count("/pricing") >= 500);
console.log(sketch.count("/careers") >= 20);
console.log(sketch.count("/never") < 20);`, out: `true
true
true` },
  story: [
    ['🏟️', 'Counting a crowd', 'Nobody counts every head at a stadium.'],
    ['📸', 'A clever estimate', 'Count one block of seats and multiply. Close enough.'],
    ['🗳️', 'Add the gates', 'Each gate sends its count, and the totals simply add.'],
  ],
  link: 'The estimate is the sketch. It is small, fast and a little wrong, and counts from many gates merge, like sketches from many servers.',
  why: 'Counting distinct users exactly means remembering every id you saw. For billions of events across many servers that is gigabytes per counter, and merging sets between servers is slow. Most dashboards do not need the exact number. Sketches trade a small, known error for memory that stays tiny no matter how big the stream gets.',
  how: [
    ['Decide if an estimate is fine', 'Dashboards yes, balances no.'],
    ['Unique counts: HyperLogLog', 'Add the hash of each id. Read the estimate any time.'],
    ['Frequencies: count-min', 'Hash each item into a few cells of a small table and add one.'],
    ['Merge per period', 'One sketch per day per key, merged across servers.'],
    ['Check the top exactly', 'Use the sketch to find candidates, then count those exactly.'],
  ],
  example: ['Memory for unique users per merchant per day', ['10,000 merchants, each with up to a million users a day.', 'Exact sets of 8 byte ids: up to 8 MB per merchant, 80 GB a day.', 'HyperLogLog: 12 KB per merchant, 120 MB a day.', 'Error about 0.8%.', 'Merging 50 servers is adding 50 small tables.']],
  real: [
    ['Redis', 'PFADD and PFCOUNT are HyperLogLog.'],
    ['Analytics databases', 'Approximate distinct count functions use HyperLogLog.'],
    ['Network tools', 'Count-min finds the heaviest callers or flows.'],
  ],
  words: [
    ['Sketch', 'A small summary of a large stream that answers one kind of question.'],
    ['Cardinality', 'How many different values there are.'],
    ['Heavy hitter', 'An item that appears far more often than others.'],
    ['Standard error', 'How far off the estimate usually is.'],
  ],
  oops: [
    ['Using estimates for limits or money', 'A 1% error on a spending limit is a real loss.'],
    ['Merging sketches with different settings', 'They must use the same size and hash to add up.'],
  ],
  quiz: [
    ['Which sketch counts different users?', ['HyperLogLog', 'Count-min', 'B-tree'], 'It estimates cardinality in about 12 KB.'],
    ['How can count-min be wrong?', ['It may count too high, never too low', 'It may count too low', 'It loses items'], 'Other items can share its cells.'],
    ['Why do sketches suit many servers?', ['They merge without extra error', 'They are exact', 'They need no hashing'], 'Each server keeps one, then they are combined.'],
  ],
  remember: ['HyperLogLog: how many different.', 'Count-min: how often, never too low.', 'Never for money.'],
  questions: [
    ['How do you find the top 10 hot keys in a huge stream?', 'Count-min for frequencies plus a small heap of the current top items, then confirm the winners with exact counts.'],
    ['Why is HyperLogLog so small?', 'It keeps, for many buckets, the longest run of zero bits seen in hashed ids. Long runs are rare, so they show how many different ids passed.'],
  ],
  more: ['bloom-filter', 'stream-processing', 'cache-stampede', 'rate-limiting'],
});
