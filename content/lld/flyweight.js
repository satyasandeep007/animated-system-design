lesson({
  id: 'flyweight', title: 'Flyweight', line: 'Share the heavy parts that many objects have in common',
  idea: 'Split an object into the part that is the same for many of them and the part that is unique. Store the shared part once.',
  stage: sketch({
    label: 'Map pins sharing one icon per kind instead of one icon per pin',
    map: ['map pool atm', '. . shop'],
    boxes: { map: ['client:Map', 'Draws 100,000 pins.'], pool: ['service:Icon pool', 'Hands out the icon for a kind, making it once.'], atm: ['state:ATM icon', 'Image, size, colour. Made once.'], shop: ['state:Shop icon', 'Made once.'] },
    wires: 'map-pool pool-atm pool-shop',
    flows: [
      { name: 'Shared icons', steps: [
        ['First ATM pin', 'No ATM icon yet, so the pool makes one.', 'map>pool>atm=atm?', 'atm ok made'],
        ['The next 50,000 ATMs', 'Each pin keeps only its place and points to the same icon.', 'map>pool>atm=atm?', 'atm ok shared'],
        ['Shops too', 'One icon for every shop pin.', 'map>pool>shop=shop?', 'shop ok shared; pool ok 2 icons'],
      ] },
      { name: 'Without it', steps: [
        ['An icon inside every pin', 'Each pin loads its own 20 KB image.', '~map>pool=100,000 icons', 'pool wait 2 GB'],
        ['The phone runs out', 'The map stutters, then closes.', '!map>pool=out of memory', 'map down crashed'],
      ] },
    ],
  }),
  points: [
    ['Shared part', 'Same for many objects, such as an icon or a font. Must not change.'],
    ['Own part', 'Unique to each, such as a position. Kept outside or passed in.'],
    ['A pool or cache', 'Returns the existing shared object for a key, or makes it once.'],
    ['Only for big numbers', 'Pays off with thousands or millions of objects.'],
  ],
  use: ['Huge numbers of similar objects: pins, letters, game trees, price ticks', 'Memory is the real limit', 'The shared data can stay read only'],
  avoid: ['A few hundred objects, where it only adds code', 'Shared data that callers want to change'],
  say: 'The price chart draws a million points. Colour, line style and font are flyweights shared through a small cache, and each point only keeps its time and price.',
  code: { title: 'One icon per kind', text: `// The heavy shared part. It never changes.
class Icon {
  kind: string;

  constructor(kind: string) {
    this.kind = kind;
  }
}

// Hands out one icon per kind and counts how many it made.
class IconPool {
  private icons = new Map<string, Icon>();

  // Returns the icon for a kind, making it the first time.
  get(kind: string) {
    if (!this.icons.has(kind)) this.icons.set(kind, new Icon(kind));
    return this.icons.get(kind)!;
  }

  // How many heavy objects exist.
  size() {
    return this.icons.size;
  }
}

const pool = new IconPool();
const pins = [];
for (let i = 0; i < 100000; i++) {
  const kind = i % 3 === 0 ? "shop" : "atm";
  pins.push({ x: i, y: i * 2, icon: pool.get(kind) });
}
console.log("pins:", pins.length);
console.log("icons:", pool.size());
console.log(pins[1].icon === pins[2].icon);`, out: `pins: 100000
icons: 2
true` },
  story: [
    ['🔤', 'Letters in a book', 'A page has thousands of letter a, but the printer has one shape for it.'],
    ['📍', 'Only the place changes', 'Each a on the page is just "shape a, here".'],
    ['📚', 'A whole library', 'Millions of letters, a few dozen shapes.'],
  ],
  link: 'The letter shape is the flyweight. Its place on the page is the part each copy keeps for itself.',
  why: 'Objects carry more than you think: images, fonts, rule tables. When there are millions of them, memory runs out even if each one looks small. Most of that data is the same across them. Flyweight stores it once and lets every object point to it.',
  how: [
    ['Split the fields', 'Same for many (icon, style) and unique (x, y).'],
    ['Make the shared part read only', 'If one pin could change its icon, it would change for all.'],
    ['Add a pool', 'A map from key to shared object.'],
    ['Store the key or reference', 'Each small object points to the shared part.'],
    ['Measure first', 'Check memory before and after. Skip it if the gain is small.'],
  ],
  example: ['Memory for a map with 100,000 pins', ['Icon image: 20 KB. Place: 16 bytes.', 'An icon in every pin: 100,000 x 20 KB = about 2 GB.', 'Two shared icons: 40 KB.', 'Places: 100,000 x 16 bytes = 1.6 MB.', 'From 2 GB to under 2 MB.']],
  real: [
    ['Strings', 'Many languages keep one copy of each repeated string, called interning.'],
    ['Text editors', 'A letter shape is shared by every place that letter appears.'],
    ['Games', 'One tree model drawn thousands of times in a forest.'],
  ],
  words: [
    ['Intrinsic state', 'The shared part stored in the flyweight.'],
    ['Extrinsic state', 'The unique part kept by each object or passed in.'],
    ['Interning', 'Keeping one copy of equal values.'],
  ],
  oops: [
    ['Changing a shared object', 'Every user sees the change. Keep it read only.'],
    ['Using it for small counts', 'More code, no real saving. Measure first.'],
  ],
  quiz: [
    ['What goes in the flyweight?', ['The part that many objects share', 'The position of each object', 'The user id'], 'Unique data stays with each object.'],
    ['Why must it be read only?', ['Others share it', 'It is faster', 'The pool says so'], 'A change would show up everywhere.'],
    ['When does it pay off?', ['With very many similar objects', 'With one big object', 'With slow networks'], 'The saving grows with the count.'],
  ],
  remember: ['Shared part once, unique part each.', 'Shared part is read only.', 'A pool hands it out.'],
  questions: [
    ['Flyweight or cache?', 'A flyweight pool is a kind of cache, but its goal is memory, not speed, and its objects are shared at the same time by many users.'],
    ['Where in a backend?', 'Rule tables or currency settings that many request objects point to, instead of each request loading its own copy.'],
  ],
  more: ['singleton', 'proxy', 'caching', 'composite'],
});
