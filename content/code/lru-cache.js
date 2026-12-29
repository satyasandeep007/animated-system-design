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
    ['Node', 'class', ['key, value', 'prev, next'], [], 'Keeps the key too, so that when a node is dropped we know what to delete from the map.'],
    ['LRUCache', 'class', ['capacity', 'map: Map<key, Node>', 'head, tail'], ['get(key)', 'put(key, value)'], 'Head and tail are empty helper nodes, so there are no special cases at the ends.'],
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
      ['Plan with comments', 'I do not write code yet. I list what the class must do and how I will do it. A map finds a key at once. A list remembers the order. I need both.'],
      ['One item', 'The list is made of nodes. A node knows its two neighbours, so I can take it out without walking. It also keeps its key, because I need it when I delete.'],
      ['The two structures', 'A map from key to node, and a list with an empty node at each end. With those two helpers there is no special case for the first or the last item.'],
      ['Two small helpers', 'Everything I do with the list is one of two moves: take a node out, or put it in front. I write them once, so get and put stay short.'],
      ['get', 'Look in the map. Not there: undefined. There: it was just used, so I move it to the front.'],
      ['put', 'Three cases: the key exists, the cache is full, or there is room. I handle the first two and then all three end the same way.'],
      ['Try it', 'I use a capacity of 3 and say aloud what I expect. A was read, so B is the oldest and must go.'],
    ],
    text: `//@ 1
// Problem: an LRU cache
// It keeps a fixed number of items. When it is full, the item not used for the
// longest time goes.
// get and put must stay fast, however many items there are.

//@ 3
// One item. It knows its neighbours, so it can leave the list at once.
class Node<K, V> {
  prev!: Node<K, V>;
  next!: Node<K, V>;
  constructor(readonly key: K, public value: V) {}
}

//@ 2
// A map finds an item, a linked list remembers the order: newest first.
//@ 1
class LRUCache<K, V> {
//@ 1-1

//@ 4
  private map = new Map<K, Node<K, V>>();
  private head = new Node<K, V>(null as K, null as V); // empty helper on the newest side
  private tail = new Node<K, V>(null as K, null as V); // empty helper on the oldest side

  // Start with an empty list: the two helpers point at each other.
  constructor(private capacity: number) {
    if (capacity < 1) throw new Error('The capacity must be at least 1');
    this.head.next = this.tail;
    this.tail.prev = this.head;
  }

//@ 2
  // Read a value. It was just used, so it becomes the newest.
//@ 6
  get(key: K): V | undefined {
    const node = this.map.get(key);
    if (!node) return undefined;
    this.remove(node);
    this.addToFront(node);
    return node.value;
  }

//@ 2
  // Save a value. If there is no room, drop the oldest one first.
//@ 7
  put(key: K, value: V) {
    const old = this.map.get(key);
    if (old) {
      this.remove(old);
    } else if (this.map.size === this.capacity) {
      const oldest = this.tail.prev;
      this.remove(oldest);
      this.map.delete(oldest.key); // this is why a node keeps its key
    }
    const node = new Node(key, value);
    this.map.set(key, node);
    this.addToFront(node);
  }

//@ 5
  // Take a node out: its two neighbours now point at each other.
  private remove(n: Node<K, V>) {
    n.prev.next = n.next;
    n.next.prev = n.prev;
  }

  // Put a node right behind the head, on the newest side.
  private addToFront(n: Node<K, V>) {
    n.prev = this.head;
    n.next = this.head.next;
    this.head.next.prev = n;
    this.head.next = n;
  }
//@ 8

  // Only for looking: all keys, newest first.
  keys() {
    const out: K[] = [];
    for (let n = this.head.next; n !== this.tail; n = n.next) out.push(n.key);
    return out;
  }
//@ 1
}
//@ 8

const cache = new LRUCache<string, number>(3);
cache.put('A', 1);
cache.put('B', 2);
cache.put('C', 3);
cache.get('A');    // now B is the oldest
cache.put('D', 4); // no room: B goes
console.log(cache.keys().join(' '));
console.log(cache.get('B'), cache.get('A'));`, out: `D A C
undefined 1` },
  how: [
    ['Try it with a map only', 'get and put are fast. But when it is full, which one is oldest? You would have to look at all of them.'],
    ['Try it with a list only', 'The order is clear: newest in front, oldest at the end. But finding a key means walking through the list.'],
    ['Put both together', 'The map says where the node is. The list says how old it is. The map points straight at the node in the list.'],
    ['Write two small helpers', 'take(node) removes it from the list, front(node) puts it in front. get and put are then only a few lines.'],
    ['Walk through an example', 'Limit 2. put A, put B, get A, put C. B is dropped, because A was used after B. Say this aloud in the interview.'],
  ],
  oops: [
    ['Updating an old key without moving it', 'put on an existing key is also a use. Change the value and move it to the front.'],
    ['Dropping the node but not the map entry', 'The map then grows for ever. That is why the node also holds its key.'],
    ['Only naming the ready-made solution', 'LinkedHashMap in Java or Map in JavaScript can do it. Mention it, then show that you know how it works inside.'],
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
    ['Can it be shorter in JavaScript?', 'Yes. A Map keeps insertion order, so delete and set again moves a key to the end, and the first key is the oldest. Say this, but be ready to build the list by hand.'],
    ['How do you make it safe for threads?', 'One lock around get and put, because even get changes the order. For more speed, split it into several small caches by hash of the key.'],
    ['How would LFU work?', 'Keep a count for each item and one list per count. Drop from the list with the smallest count.'],
    ['How do you add expiry?', 'Store the time with each item and check it in get. Clean old ones now and then, so they do not take up room.'],
  ],
  more: ['caching', 'mutex', 'logger'],
});
