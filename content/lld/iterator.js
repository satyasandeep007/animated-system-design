lesson({
  id: 'iterator', title: 'Iterator', line: 'Next, please. No matter what is behind it',
  idea: 'Walk through any collection one by one, without knowing how it is stored inside.',
  stage: sketch({
    label: 'A loop asking an iterator that loads pages from a server',
    map: ['loop it api', '. page .', '. seen .'],
    boxes: { loop: ['client:Your loop', 'for (const user of users) ... It only knows "next".'], it: ['service:Iterator', 'Remembers the place.'], api: ['store:Server', 'Gives out users two at a time.'], page: ['cells:Loaded page =', 'What is in memory now.'], seen: ['cells:Handled =', 'What the loop has already had.'] },
    wires: 'loop-it it-api it-page loop-seen',
    flows: [
      { name: 'One by one', steps: [
        ['Next, please', 'Nothing is loaded yet, so the iterator gets the first page.', 'loop>it>api>it=page 1', 'page = *A *B; api ok 2 of 5'],
        ['Hand out A', 'The loop does its work with A.', 'it>loop=A', 'page = !A B; seen = *A'],
        ['Next, please', 'B is already here. No call to the server.', 'loop>it>loop=B', 'page = !A !B; seen = A *B; api - not asked'],
        ['Next, please', 'The page is used up. Load the next one.', 'loop>it>api>it=page 2', 'page = *C *D; seen = A B'],
        ['And so on', 'The loop never heard of pages.', 'it>loop=C', 'page = !C D; seen = A B *C'],
      ] },
      { name: 'Stop early', steps: [
        ['Looking for B', 'We only need the first match.', 'loop>it>api>it=page 1', 'page = *A *B'],
        ['Found it', 'break. The loop is over.', 'it>loop=B', 'seen = A *B; loop ok found'],
        ['The rest was never loaded', 'That is the gain of doing it step by step: you pay only for what you use.', '', 'api ok 1 call only; page = A B'],
      ] },
    ],
  }),
  points: [
    ['Two questions are enough', 'Is there one more? Give it to me.'],
    ['The place is in the iterator', 'So two loops can walk through the same list at different speeds.'],
    ['Lazy', 'Each item is made when it is asked for. That allows endless rows and huge files.'],
    ['Generators', 'With yield the language writes the iterator for you.'],
  ],
  use: ['Files or tables too large for memory', 'APIs with pages', 'Your own collections: trees, graphs, rings'],
  avoid: ['Changing the collection while you walk through it', 'Writing one by hand where a generator does it'],
  say: 'The export goes through millions of rows. I hand out an iterator that loads 1,000 at a time with a cursor. The code that writes the file is a simple loop, memory stays small, and if someone stops halfway we have not read the rest.',
  code: { title: 'Pages that look like one list', text: `const allUsers = ["Asha", "Ben", "Chen", "Dia", "Eli"];
let calls = 0;

// Pretend to load one page from a server.
const fetchPage = (from: number, size: number) => {
  calls++;
  return allUsers.slice(from, from + size);
};

// Looks like one long list, but loads the next page only when it is needed.
function* users(size = 2) {
  let from = 0;

  while (true) {
    const page = fetchPage(from, size);
    for (const user of page) {
      yield user; // hand them out one by one
    }

    if (page.length < size) return; // that was the last page
    from += size;
  }
}

for (const user of users()) {
  if (user === "Ben") break;
}
console.log("after Ben:", calls, "call");

calls = 0;
const everyone = [...users()];
console.log(everyone.join(" "), "|", calls, "calls");

// The same thing by hand
const iterator = users();
console.log(iterator.next().value, iterator.next().value);`, out: `after Ben: 1 call
Asha Ben Chen Dia Eli | 3 calls
Asha Ben` },
  story: [
    ['📺', 'The remote control', 'You press "next channel". You do not know how channels are stored in the TV.'],
    ['🔖', 'A bookmark', 'You read a book and leave a bookmark. Your sister has her own in the same book.'],
    ['🍣', 'The sushi belt', 'Plates come one at a time. The kitchen does not make 500 before you sit down.'],
  ],
  link: 'The "next" button is the interface, the bookmark is the place inside the iterator, and the sushi belt is lazy loading.',
  why: 'A list, a tree, a file and a web API are stored in quite different ways. Without a common way to walk through them, each loop has to know the inside: an index here, pointers there, page numbers elsewhere. An iterator hides this, so one kind of loop works for all.',
  how: [
    ['The collection hands out an iterator', 'In JavaScript through [Symbol.iterator](), in Java through iterator().'],
    ['next() gives one item', 'And says if it was the last: { value, done }.'],
    ['The iterator remembers the place', 'An index, a node of a tree, or a cursor for the next page.'],
    ['for ... of does the rest', 'The language calls next() until done is true.'],
    ['With yield it is short', 'A function that stops at each yield and goes on at the next call.'],
  ],
  example: ['Export 10 million rows', ['All at once: 10 million x 500 bytes = 5 GB in memory. The program dies.', 'In pages of 1,000: 500 KB in memory at any time.', '10,000 queries of 5 ms each = 50 seconds.', 'The loop that writes the file has 3 lines and does not know about pages.']],
  real: [
    ['for ... of, for each', 'Every modern language has them, built on iterators.'],
    ['Database cursors', 'Rows are read bit by bit while you loop.'],
    ['Cloud libraries', 'Listing files in S3 looks like one long list, but loads 1,000 at a time.'],
  ],
  words: [
    ['Iterable', 'Something that can hand out an iterator.'],
    ['Generator', 'A function that pauses with yield and gives values one by one.'],
    ['Lazy', 'Only when asked. The opposite is eager.'],
  ],
  oops: [
    ['Keeping the place inside the collection', 'Then two loops at once disturb each other. It belongs in the iterator.'],
    ['Removing items inside the loop', 'Java throws an error, and other languages skip items silently. Collect first, then remove.'],
  ],
  quiz: [
    ['Where is the current place stored?', ['In the iterator', 'In the collection', 'In the loop variable of the caller'], 'So each loop has its own.'],
    ['You need the first 3 of a million rows. Why is an iterator good?', ['The rest is never loaded', 'It sorts them', 'It loads all of them faster'], 'Lazy means that you pay only for what you take.'],
    ['What does yield do?', ['Gives out one value and pauses', 'Ends the function', 'Starts a thread'], 'At the next call it goes on right after that line.'],
  ],
  remember: ['Next, next, done.', 'The loop does not know how things are stored.', 'Lazy: load only what is asked for.'],
  questions: [
    ['How do you write an iterator for a tree?', 'With a generator: yield* left, yield this, yield* right. By hand you keep a stack: push the whole left side, take one out, then do the same with its right child.'],
    ['What if the data changes while someone walks through?', 'Either fail with a clear error, or walk over a copy, or promise only that you do not crash. For database pages use a cursor on a sorted key, so nothing is shown twice.'],
    ['What about data that arrives over time?', 'Use an async iterator: for await (const message of stream). Each next() is a promise, so the loop waits without blocking the program.'],
  ],
  more: ['pagination', 'composite', 'producer-consumer', 'strategy'],
});
