lesson({
  id: 'storage-engines', title: 'Storage engines: B-trees and LSM trees', line: 'How a database really writes to disk, and why it decides your speed',
  idea: 'Every database first appends changes to a log so nothing is lost. Then it keeps data either in a B-tree, updated in place, or in an LSM tree, written as sorted files that are merged later.',
  stage: sketch({
    label: 'A write going to the log first, then to memory, then to sorted files on disk',
    map: ['app db wal', '. mem sst'],
    boxes: { app: 'client:App', db: ['service:Database', 'Takes the write.'], wal: ['store:Write-ahead log', 'Append only. Survives a crash.'], mem: ['cache:Memtable', 'Recent writes, sorted, in memory.'], sst: ['store:Sorted files', 'Written once, merged in the background.'] },
    wires: 'app-db db-wal db-mem mem-sst',
    flows: [
      { name: 'LSM write path', steps: [
        ['Append to the log', 'One fast write to the end of a file. Now it survives a crash.', 'app>db>wal=set balance', 'wal ok appended'],
        ['Put it in memory', 'The memtable keeps recent keys sorted.', 'db>mem=insert', 'mem ok 64 MB'],
        ['Flush when full', 'Write the whole memtable as one sorted file, in one go.', 'mem>sst=flush', 'sst ok file 12'],
        ['Merge in the background', 'Compaction joins small files and drops old versions.', 'mem>sst=compact', 'sst wait merging'],
      ] },
      { name: 'Reading it back', steps: [
        ['Look in memory first', 'Newest data is there.', 'app>db>mem=get balance', 'mem wait not here'],
        ['Then the files, newest first', 'A Bloom filter per file skips files without the key.', 'db>mem>sst=check files', 'sst ok found in file 9'],
      ] },
    ],
  }),
  points: [
    ['Write-ahead log', 'Every engine appends changes first, so a crash can replay them.'],
    ['B-tree', 'Pages on disk updated in place. Fast reads and range scans. Used by most SQL databases.'],
    ['LSM tree', 'Writes buffered in memory, flushed as sorted files, merged later. Very fast writes.'],
    ['MVCC', 'Writers create new versions, so readers see a stable snapshot without locking.'],
  ],
  use: ['B-tree: mixed reads and writes, ranges, transactions', 'LSM: heavy writes such as events, logs, metrics, chat messages', 'Knowing both explains why your database is fast or slow at something'],
  avoid: ['Picking a database by name without asking how it stores data', 'An LSM store for a read heavy, update heavy table without tuning compaction'],
  say: 'The ledger lives in a B-tree database, since it needs transactions and range reads by account. The event history is write heavy and append only, so it goes to an LSM based store. Both write a log first, so an acknowledged write survives a crash.',
  story: [
    ['📒', 'A shop notebook', 'The shopkeeper writes every sale at the bottom of a notebook first. Fast and never lost.'],
    ['🗂️', 'The filing cabinet', 'A B-tree shop updates the right card in a sorted cabinet right away.'],
    ['📦', 'Or boxes sorted later', 'An LSM shop drops cards in a box and sorts boxes together at night.'],
  ],
  link: 'The notebook is the write-ahead log. The cabinet is a B-tree. The boxes merged at night are LSM files and compaction.',
  why: 'Two databases with the same API can differ ten times in write speed, because of how they lay data on disk. Updating pages in place costs random disk writes. Appending and sorting later turns them into fast sequential writes but makes reads look in several places. Knowing which one you have tells you what it is good and bad at.',
  how: [
    ['Log first', 'Append the change and flush it before saying "done".'],
    ['B-tree: find the page, change it', 'Pages of about 8 KB form a shallow tree, 3 or 4 levels for billions of rows.'],
    ['LSM: write to memory', 'When the memtable is full, write it out as a sorted file.'],
    ['LSM: compact', 'Merge files in the background so reads check fewer of them.'],
    ['Versions for readers', 'MVCC keeps old row versions until no reader needs them.'],
  ],
  example: ['Why LSM writes faster', ['A disk does about 200 random writes a second but 200 MB a second in sequence.', 'A B-tree update may touch a random page: one random write.', 'An LSM store appends to the log and later writes 64 MB files in sequence.', 'So it takes tens of thousands of writes a second on the same disk.', 'The price: a read may check memory and several files, and compaction uses disk in the background.']],
  real: [
    ['B-tree', 'PostgreSQL, MySQL InnoDB, SQL Server.'],
    ['LSM tree', 'RocksDB, Cassandra, ScyllaDB, LevelDB.'],
    ['Write-ahead log', 'Also what replicas and change data capture read from.'],
  ],
  words: [
    ['WAL', 'Write-ahead log: changes appended before they are applied.'],
    ['Memtable', 'The sorted in-memory buffer of an LSM tree.'],
    ['SSTable', 'A sorted, unchangeable file of keys and values.'],
    ['Compaction', 'Merging LSM files and dropping old versions.'],
    ['Write amplification', 'Bytes written to disk for each byte you saved.'],
  ],
  oops: [
    ['Thinking an update changes data in place everywhere', 'In LSM and MVCC engines an update writes a new version. Old ones are cleaned up later.'],
    ['Ignoring compaction', 'It can use as much disk speed as your writes. Leave room for it.'],
  ],
  quiz: [
    ['What does every engine do first on a write?', ['Append to a log', 'Update the index', 'Send to a replica'], 'That is what makes the write survive a crash.'],
    ['Which suits heavy writes better?', ['LSM tree', 'B-tree', 'Neither'], 'It turns random writes into sequential ones.'],
    ['What does MVCC give readers?', ['A stable snapshot without waiting for writers', 'Faster disks', 'Fewer rows'], 'Writers make new versions instead of changing old ones.'],
  ],
  remember: ['Log first, always.', 'B-tree: update in place, great reads.', 'LSM: append and merge, great writes.'],
  questions: [
    ['Why is a B-tree only 3 or 4 levels deep?', 'Each 8 KB page holds hundreds of keys, so each level multiplies by hundreds. Four levels reach billions of rows.'],
    ['Why do deletes not free space at once in LSM?', 'A delete writes a tombstone. The space comes back only when compaction merges the files.'],
  ],
  more: ['indexing', 'replication', 'bloom-filter', 'sql-vs-nosql'],
});
