lesson({
  id: 'lru-cache', title: 'LRU cache', line: 'A full cache drops what was used longest ago',
  idea: 'A map finds an item at once and a linked list remembers the order. Together, get and put take the same short time however big it is.',
  stage: sketch({
    label: 'An LRU cache with room for three items',
    map: ['code cache map', '. order gone'],
    boxes: { code: 'client:Your code', cache: ['service:LruCache', 'Room for three items.'], map: ['cells:Map: find it =', 'Key to node. Finds an item without walking the list.'], order: ['cells:Newest first =', 'A doubly linked list. Moving a node only changes a few links.'], gone: ['cells:Dropped =', 'What had to leave.'] },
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
    ['LruCache', 'class', ['limit', 'map: Map<key, Node>', 'head, tail'], ['get(key)', 'put(key, value)'], 'Head and tail are empty helper nodes, so there are no special cases at the ends.'],
  ],
  why: [
    ['Why both', 'A map alone does not know the order. A list alone is slow to search.'],
    ['Why doubly linked', 'To take out a node you must reach the one before it, at once.'],
    ['Helper nodes', 'With a fake head and tail, adding and removing never has to check for "is this the first one?".'],
  ],
  code: { text: `class Node<K, V> {
  prev!: Node<K, V>;
  next!: Node<K, V>;
  constructor(readonly key: K, public value: V) {}
}

class LruCache<K, V> {
  private map = new Map<K, Node<K, V>>();
  private head = new Node<K, V>(null as K, null as V); // newest side
  private tail = new Node<K, V>(null as K, null as V); // oldest side

  constructor(private limit: number) {
    if (limit < 1) throw new Error('The limit must be at least 1');
    this.head.next = this.tail;
    this.tail.prev = this.head;
  }
  get(key: K): V | undefined {
    const node = this.map.get(key);
    if (!node) return undefined;
    this.unlink(node);
    this.toFront(node);
    return node.value;
  }
  put(key: K, value: V) {
    const old = this.map.get(key);
    if (old) this.unlink(old);
    else if (this.map.size === this.limit) {
      const last = this.tail.prev;
      this.unlink(last);
      this.map.delete(last.key);
    }
    const node = new Node(key, value);
    this.map.set(key, node);
    this.toFront(node);
  }
  keys() { const out: K[] = []; for (let n = this.head.next; n !== this.tail; n = n.next) out.push(n.key); return out; }

  private unlink(n: Node<K, V>) { n.prev.next = n.next; n.next.prev = n.prev; }
  private toFront(n: Node<K, V>) {
    n.prev = this.head;
    n.next = this.head.next;
    this.head.next.prev = n;
    this.head.next = n;
  }
}

const cache = new LruCache<string, number>(3);
cache.put('A', 1); cache.put('B', 2); cache.put('C', 3);
cache.get('A');
cache.put('D', 4);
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
