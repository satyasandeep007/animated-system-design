lesson({
  id: 'lru-cache', title: 'LRU cache', line: 'A full cache drops what was used longest ago',
  idea: 'A map finds an item at once and a linked list remembers the order. Together, get and put take the same short time however big it is, O(1).',
  stage: sketch({
    label: 'An LRU cache with room for three items',
    map: ['code cache map', '. order gone'],
    boxes: { code: 'client:Your code', cache: ['service:LRUCache', 'Room for three items.'], map: ['cells:Map: find it =', 'Key to node. Finds an item without walking the list.'], order: ['cells:Newest first =', 'A doubly linked list. Moving a node only changes a few links.'], gone: ['cells:Dropped =', 'What had to leave.'] },
    wires: 'code-cache cache-map cache-order order-gone',
    flows: [{ name: 'Use it', steps: [
      ['put A, B, C', 'Each new item goes to the front.', 'code>cache>order=A, B, C', 'map = A B C; order = C B A'],
      ['get A', 'The map finds it. It was just used, so it moves to the front.', 'code>cache>map=A? | code>cache>order=to front', 'map = *A B C; order = *A C B'],
      ['put D', 'No room left. The one at the end has waited longest.', '~code>cache>order=D', 'order = A C !B; map = A !B C'],
      ['B is dropped', 'Without the get, it would have been A.', '!order>gone=B', 'gone = !B; order = *D A C; map = A C *D'],
      ['get B', 'Not here. The caller loads it from the database.', '!code>cache>map=B?', 'map = A C D; code wait miss'],
    ] }],
  }),
  needs: ['get(key) and put(key, value) in constant time', 'A fixed number of items', 'When full, drop the least recently used', 'Reading counts as using'],
  ask: ['Is the limit a number of items or a number of bytes?', 'Do items also expire?', 'Will several threads use it?'],
  classes: [
    ['LRUCache', 'class', ['capacity', 'cache: Map<key, value>'], ['get(key)', 'put(key, value)'], 'The short way. A Map in JavaScript finds a key at once and also remembers the order.'],
    ['Node', 'class', ['key, value', 'prev, next'], [], 'Keeps the key too, so that when a node is dropped we know what to delete from the map.'],
    ['LRUCache, by hand', 'class', ['capacity', 'map: Map<key, Node>', 'head, tail'], ['get(key)', 'put(key, value)'], 'Head and tail are empty helper nodes, so there are no special cases at the ends.'],
  ],
  why: [
    ['Why both', 'A map alone does not know the order. A list alone is slow to search.'],
    ['Why doubly linked', 'To take out a node you must reach the one before it, at once.'],
    ['Helper nodes', 'With a fake head and tail, adding and removing never has to check for "is this the first one?".'],
  ],
  code: {
    // What I think at each step. A line //@ 3 in the code means: written in step 3. //@ 1-2 means: only there in steps 1 and 2
    steps: [
      ['Write the problem down', 'I repeat the question in my own words, as comments, and start with an empty class. Now we both know what I am building.'],
      ['Plan with an example', 'Before I write code I play it through with a few letters. I need two things: find a key at once, and know which one is the oldest.'],
      ['One Map is enough', 'A Map finds a key at once and also remembers the order in which keys were added. So the oldest is always in front, and I need no second structure.'],
      ['get', 'Not there: undefined. There: it was just used, so I take it out and put it in again. Now it is the last one, which means the newest.'],
      ['put', 'Put it at the end, the same way as in get. If there are too many now, the oldest has to go.'],
      ['Drop the oldest', 'The first key in the Map is the oldest. The interviewer may ask for the same without this help. Then I build the list by hand, as on the Code tab.'],
      ['Try it', 'I use a capacity of 3 and say aloud what I expect. A was read, so B is the oldest and must go.'],
    ],
    text: `//@ 1
// Problem: an LRU cache
// It keeps a fixed number of items. When it is full, the item not used for the
// longest time goes.
// get and put must stay fast, however many items there are.

//@ 2
// put A --> (A)
// put B --> (A, B)
// get A --> (B, A)      A was just used, so it moves to the end
// put C --> (B, A, C)
// put D --> (A, C, D)   no room: B is the oldest, so it goes

// A Map finds a key at once and remembers the order: oldest first.
//@ 1 js
class LRUCache {
//@ 1 ts
class LRUCache<K, V> {
//@ 1-1

//@ 3
  private capacity: number;
  private cache: Map<K, V>;

  constructor(capacity: number) {
    this.capacity = capacity;
    this.cache = new Map(); // oldest first, newest last
  }

//@ 2
  // Read a value. It was just used, so it becomes the newest.
//@ 4
  get(key: K): V | undefined {
    if (!this.cache.has(key)) return undefined;

    const value = this.cache.get(key)!;
    this.moveToEnd(key, value);
    return value;
  }

//@ 2
  // Save a value. If there is no room, drop the oldest one.
//@ 5
  put(key: K, value: V) {
    this.moveToEnd(key, value);

    if (this.cache.size > this.capacity) {
      this.deleteOldest();
    }
  }

//@ 4
  // Take it out and put it in again: now it is the last one.
  private moveToEnd(key: K, value: V) {
    this.cache.delete(key);
    this.cache.set(key, value);
  }
//@ 6

  // The first key in the Map is the one nobody used for the longest time.
  private deleteOldest() {
    const oldestKey = this.cache.keys().next().value!;
    this.cache.delete(oldestKey);
  }
//@ 7

  // Only for looking: all keys, oldest first.
  keys() {
    return [...this.cache.keys()];
  }
//@ 1
}
//@ 7

const cache = new LRUCache<string, number>(3);

cache.put("A", 1);
cache.put("B", 2);
cache.put("C", 3);
cache.get("A");    // now B is the oldest
cache.put("D", 4); // no room: B goes

console.log(cache.keys().join(" "));
console.log(cache.get("B"), cache.get("A"));`, out: `C A D
undefined 1` },
  also: {
    title: 'The same by hand', lead: 'Often the next question is: and without the order of a Map? Then a map finds the item, and a linked list of your own remembers the order.',
    name: 'lru-cache-list',
    text: `// One item. It knows its neighbours, so it can leave the list at once.
class Node<K, V> {
  key: K;
  value: V;
  prev: Node<K, V> | null;
  next: Node<K, V> | null;

  constructor(key: K, value: V) {
    this.key = key; // needed to delete it from the map later
    this.value = value;
    this.prev = null;
    this.next = null;
  }
}

// A map finds an item, a linked list remembers the order: newest first.
class LRUCache<K, V> {
  private capacity: number;
  private map: Map<K, Node<K, V>>;
  private head: Node<K, V>;
  private tail: Node<K, V>;

  constructor(capacity: number) {
    this.capacity = capacity;
    this.map = new Map();

    // Two empty helpers, so there is no special case for the first or last item
    this.head = new Node<K, V>(null as K, null as V);
    this.tail = new Node<K, V>(null as K, null as V);
    this.head.next = this.tail;
    this.tail.prev = this.head;
  }

  // Read a value. It was just used, so it goes to the front.
  get(key: K): V | undefined {
    const node = this.map.get(key);
    if (!node) return undefined;

    this.remove(node);
    this.addToFront(node);
    return node.value;
  }

  // Save a value. If there is no room, drop the oldest one first.
  put(key: K, value: V) {
    const existing = this.map.get(key);

    if (existing) {
      this.remove(existing);
    } else if (this.map.size === this.capacity) {
      this.deleteOldest();
    }

    const node = new Node(key, value);
    this.map.set(key, node);
    this.addToFront(node);
  }

  // The oldest one stands right before the tail.
  private deleteOldest() {
    const oldest = this.tail.prev!;
    this.remove(oldest);
    this.map.delete(oldest.key);
  }

  // Take a node out: its two neighbours now point at each other.
  private remove(node: Node<K, V>) {
    node.prev!.next = node.next;
    node.next!.prev = node.prev;
  }

  // Put a node right behind the head.
  private addToFront(node: Node<K, V>) {
    node.prev = this.head;
    node.next = this.head.next;
    this.head.next!.prev = node;
    this.head.next = node;
  }
}

const cache = new LRUCache<string, number>(3);

cache.put("A", 1);
cache.put("B", 2);
cache.put("C", 3);
cache.get("A");    // now B is the oldest
cache.put("D", 4); // no room: B goes

console.log(cache.get("B"), cache.get("A"), cache.get("D"));`, out: `undefined 1 4` },
  how: [
    ['Try it with a map only', 'get and put are fast. But when it is full, which one is oldest? You would have to look at all of them.'],
    ['Try it with a list only', 'The order is clear: newest in front, oldest at the end. But finding a key means walking through the list.'],
    ['Put both together', 'The map says where the node is. The list says how old it is. The map points straight at the node in the list.'],
    ['Use what the language has', 'A Map in JavaScript is already both. Delete a key and set it again, and it stands at the end. The first key is the oldest. That is the short solution.'],
    ['Know how to do it by hand', 'Two small helpers do all the work: remove(node) takes it out of the list, addToFront(node) puts it in front. get and put are then only a few lines.'],
    ['Walk through an example', 'Limit 2. put A, put B, get A, put C. B is dropped, because A was used after B. Say this aloud in the interview.'],
  ],
  oops: [
    ['Updating an old key without moving it', 'put on an existing key is also a use. Change the value and move it to the front.'],
    ['Dropping the node but not the map entry', 'The map then grows for ever. That is why the node also holds its key.'],
    ['Only naming the ready-made solution', 'LinkedHashMap in Java or Map in JavaScript can do it. Use it, then show that you can also build the list by hand.'],
  ],
  words: [
    ['LRU', 'Least recently used: the item that was not touched for the longest time goes first.'],
    ['Eviction', 'Throwing something out to make room.'],
    ['Doubly linked list', 'Each item knows the one before and the one after it.'],
    ['Dummy (sentinel) node', 'An empty node at the start or end, so there are no special cases.'],
    ['O(1)', 'The work stays the same, however many items there are.'],
    ['LFU', 'Least frequently used: another rule, where the item with the fewest uses goes.'],
  ],
  quiz: [
    ['Limit 2. put A, put B, get A, put C. Who is dropped?', ['B', 'A', 'C'], 'A was read after B was added, so B is the oldest.'],
    ['Why does the node hold the key and not only the value?', ['To delete it from the map when it is dropped', 'To sort the list', 'To print it'], 'You find the oldest through the list and need its key for the map.'],
    ['Why a doubly linked list?', ['To take out a node you need the one before it', 'It takes less memory', 'It is sorted by itself'], 'With links in one direction you would have to walk from the start.'],
  ],
  remember: ['The map finds, the list orders.', 'Reading counts as using.', 'Head and tail helpers remove the special cases.'],
  questions: [
    ['When do you need the linked list?', 'When the map of your language does not keep the order, such as HashMap in Java or map in Go. Or when the interviewer wants to see it. The idea stays the same: find with a map, order with a list.'],
    ['How do you make it safe for threads?', 'One lock around get and put, because even get changes the order. For more speed, split it into several small caches by hash of the key.'],
    ['How would LFU work?', 'Keep a count for each item and one list per count. Drop from the list with the smallest count.'],
    ['How do you add expiry?', 'Store the time with each item and check it in get. Clean old ones now and then, so they do not take up room.'],
  ],
  more: ['caching', 'mutex', 'logger'],
});
