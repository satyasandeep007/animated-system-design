lesson({
  id: 'bloom-filter', title: 'Bloom filter', line: 'A tiny memory that can say "definitely not"',
  idea: 'It answers "have I seen this?" with "no" or "probably". The "no" is always right, and that saves a lot of slow lookups.',
  stage: sketch({
    label: 'Names set bits in a small row, and later lookups check those bits',
    map: ['word hashes bits', '. . db'],
    tall: ['word hashes', 'bits db'],
    boxes: { word: 'client:Username', hashes: ['state:3 hashes', 'Three different functions. Each turns the word into a position.'], bits: ['cells:Bits = 0 0 0 0 0 0 0 0', 'Only ones and zeros. The words themselves are not stored.'], db: ['store:Database', 'The slow but certain answer.'] },
    wires: 'word-hashes hashes-bits bits-db',
    flows: [
      { name: 'Add names', steps: [
        ['Add "asha"', 'Three hashes give positions 1, 4 and 6. Set those bits.', 'word>hashes>bits=asha', 'bits = 0 *1 0 0 *1 0 *1 0'],
        ['Add "ben"', 'Positions 2, 4 and 7. Bit 4 was already set, and that is fine.', 'word>hashes>bits=ben', 'bits = 0 1 *1 0 *1 0 1 *1'],
      ] },
      { name: 'Look up', steps: [
        ['Is "carl" taken?', 'Positions 0, 3 and 6. Bit 0 is still zero.', 'word>hashes>bits=carl?', 'bits = !0 1 1 !0 1 0 *1 1'],
        ['Definitely not', 'If he had been added, bit 0 would be set. No database call needed.', 'bits>hashes>word=no', 'word ok free; db - not asked'],
        ['Is "asha" taken?', 'All three bits are set, so probably yes. Check to be sure.', 'word>hashes>bits>db=asha?', 'bits = 0 *1 1 0 *1 0 *1 1; db ok yes; word - asha'],
        ['A false alarm: "dina"', 'Her bits 1, 2 and 7 were set by other people.', '~word>hashes>bits>db=dina?', 'bits = 0 ~1 ~1 0 1 0 1 ~1; db wait not there'],
        ['Only a wasted lookup', 'The answer is still right, because the database decides.', 'db>bits>hashes>word=free', 'word ok free'],
      ] },
    ],
  }),
  points: [
    ['Never a false no', 'If it says no, the item was never added.'],
    ['Sometimes a false yes', 'You choose how often. About 10 bits per item gives roughly 1% false yes.'],
    ['No delete', 'Clearing a bit could erase another item. A counting filter or a cuckoo filter can delete.'],
    ['Size it first', 'When it holds more items than planned, false yes answers climb quickly.'],
  ],
  use: ['Skip lookups for things that do not exist', 'Databases such as Cassandra check one before reading a file', '"Has this user seen this post?" at large scale'],
  avoid: ['When a false yes does harm, such as blocking a payment', 'When the set is small. A normal set is simpler', 'When you must list or delete the items'],
  say: 'Before I ask the database whether a short link exists, I check a Bloom filter. Random guesses are rejected in memory. A false yes costs one extra lookup, and a real link is never rejected.',
  code: { title: 'A small Bloom filter', text: `// A row of bits. It can say "surely not" or "probably".
class BloomFilter {
  private size: number;
  private hashCount: number;
  private bits: number[];

  constructor(size: number, hashCount: number) {
    this.size = size;
    this.hashCount = hashCount;
    this.bits = Array(size).fill(0); // all bits are off at the start
  }

  // Switch on a few bits for this word.
  add(word: string) {
    for (let seed = 0; seed < this.hashCount; seed++) {
      this.bits[this.position(word, seed)] = 1;
    }
  }

  // If one of the bits is off, the word was never added.
  mightContain(word: string) {
    for (let seed = 0; seed < this.hashCount; seed++) {
      if (!this.bits[this.position(word, seed)]) return false; // surely not
    }
    return true; // probably
  }

  // One hash for each seed. It gives a place in the row.
  private position(word: string, seed: number) {
    let hash = seed * 7919 + 17;
    for (const letter of word) {
      hash = (hash * 31 + letter.charCodeAt(0)) >>> 0;
    }
    return hash % this.size;
  }
}

const takenNames = new BloomFilter(1009, 3);
takenNames.add("asha");
takenNames.add("ben");

console.log(
  takenNames.mightContain("asha"),
  takenNames.mightContain("ben"),
  takenNames.mightContain("carl"),
);`, out: 'true true false' },
  story: [
    ['🕺', 'A doorman with a bad memory', 'He cannot remember thousands of faces. So he only ticks: tall, red hair, glasses.'],
    ['🙅‍♂️', '"Nobody like that was here"', 'If no tall person was ticked, he is completely sure you were never here.'],
    ['🤔', '"Maybe"', 'If all your ticks are there, perhaps it was you. Or three other people together. Then he looks in the book.'],
  ],
  link: 'The ticks are bits set by hash functions. "Never here" is always right, and "maybe" means: go and check the real data.',
  why: 'Often you ask for things that do not exist: a new user name, a page you have not crawled, a key that is not in this file. Each "no" costs a slow lookup. A Bloom filter answers most of them from a tiny piece of memory. For ten million items it needs about 12 MB instead of hundreds.',
  how: [
    ['Start with a row of zeros', 'For example 100 million bits, which is only 12.5 MB.'],
    ['Add an item', 'Run it through several hash functions, say 7. Each gives a position. Set those 7 bits to 1.'],
    ['Ask for an item', 'Compute the same 7 positions. One of them is 0? Then it was never added, for sure.'],
    ['All are 1?', 'Then it was probably added. But other items may have set the same bits. So check the real store.'],
    ['Choose the size', 'About 10 bits per item with 7 hashes give 1% wrong "maybe". About 15 bits give 0.1%.'],
  ],
  example: ['Is this user name free?', ['100 million names, 10 bits each: 1 billion bits = 125 MB. It fits in memory.', 'Someone types a new name. For 99% of free names, one bit is 0: "free", with no database call.', '1% say "maybe taken". Then we look in the database.', 'Taken names always say "maybe", so we never give out a name twice.', 'Of 1 million checks of free names, only about 10,000 reach the database.']],
  real: [
    ['Cassandra, RocksDB', 'Ask a filter for each file first, so they do not read files without the key.'],
    ['Crawlers', 'Have I seen this address before?'],
    ['Caches', 'Stop requests for ids that do not exist.'],
  ],
  words: [
    ['False positive', 'It says "maybe", but the item was never added.'],
    ['False negative', 'It would say "no" although the item is there. A Bloom filter never does this.'],
    ['Hash function', 'Turns a text into a number that is always the same for that text.'],
  ],
  oops: [
    ['"It tells me the item exists"', 'It only tells you what does not exist. A yes must be checked.'],
    ['Removing an item by clearing bits', 'Other items share those bits. Use a counting filter or a cuckoo filter, or build it again.'],
  ],
  quiz: [
    ['The filter says "no". What do you do?', ['Trust it, the item is not there', 'Check the database', 'Ask again'], 'A no is always right.'],
    ['You add far more items than planned. What happens?', ['More wrong "maybe" answers', 'Wrong "no" answers', 'It grows by itself'], 'More and more bits are 1, so more things look familiar.'],
    ['Where is it a bad fit?', ['When a wrong yes would do harm and you cannot check', 'In front of a slow disk', 'In a web crawler'], 'It is a filter in front of the truth, not the truth.'],
  ],
  remember: ['"No" is certain, "yes" is maybe.', 'About 10 bits per item for 1% error.', 'Use it to skip slow lookups.'],
  questions: [
    ['How much memory for 100 million names?', 'About 10 bits each at 1% false yes, so roughly 120 MB. A set of the names themselves would need several GB.'],
    ['How do you remove items?', 'Rebuild the filter from the database from time to time, or use a filter that supports deletes.'],
  ],
  more: ['caching', 'cache-stampede', 'url-shortener'],
});
