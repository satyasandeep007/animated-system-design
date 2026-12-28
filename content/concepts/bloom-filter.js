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
  code: { title: 'A small Bloom filter', text: `class Bloom {
  private bits: Uint8Array;
  constructor(private size: number, private hashes: number) { this.bits = new Uint8Array(size); }

  private at(word: string, seed: number) {
    let h = seed * 7919 + 17;
    for (const c of word) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return h % this.size;
  }
  add(word: string) { for (let i = 0; i < this.hashes; i++) this.bits[this.at(word, i)] = 1; }
  maybeHas(word: string) {
    for (let i = 0; i < this.hashes; i++) if (!this.bits[this.at(word, i)]) return false; // surely not
    return true; // probably
  }
}

const taken = new Bloom(1009, 3);
['asha', 'ben'].forEach(n => taken.add(n));
console.log(taken.maybeHas('asha'), taken.maybeHas('ben'), taken.maybeHas('carl'));`, out: 'true true false' },
  questions: [
    ['How much memory for 100 million names?', 'About 10 bits each at 1% false yes, so roughly 120 MB. A set of the names themselves would need several GB.'],
    ['How do you remove items?', 'Rebuild the filter from the database from time to time, or use a filter that supports deletes.'],
  ],
  more: ['caching', 'cache-stampede', 'url-shortener'],
});
