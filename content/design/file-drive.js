lesson({
  id: 'file-drive', title: 'File drive', line: 'Change one line in a 1 GB file. Send only that part',
  idea: 'Cut files into blocks. Upload only blocks the server does not have. Tell the other devices that something is new.',
  problem: 'Two laptops change the same file',
  facts: [['4 MB', 'is the size of a block. A file is a list of blocks'], ['3 devices', 'per person that all want to show the same thing'], ['Offline', 'is normal. A laptop on a train must work too']],
  needs: [['Must have', 'Upload and download', 'Also large files over a bad line.'], ['Must have', 'Sync', 'A change shows up on all devices within seconds.'], ['Must have', 'Share', 'With people, to read or to write.'], ['Must have', 'Old versions', 'Go back to the state of last week.'], ['Later', 'Search in files', 'Needs an index of its own.'], ['Not now', 'Write together live', 'That is a document editor, with other problems.']],
  targets: [['Safety', 'A file is never lost', 'People delete their own copy because they trust us'], ['Sync', 'Under 10 seconds for small changes', 'You save, walk to the other laptop, and it is there'], ['Traffic', 'Send only what changed', 'Phones pay for their data'], ['Conflicts', 'Never throw work away silently', 'Better two files than one lost']],
  size: { users: 50, writes: 3, reads: 6, size: 500, unit: 'KB', write: 'Files changed', read: 'Files opened', writeSays: 'Facts are small and many, bytes are few and heavy. Keep them apart.', readSays: 'Most opens come from the copy on the laptop.' },
  system: sketch({
    label: 'Architecture of a file drive. Press a box to read what it does.',
    map: ['laptop gate meta db', 'blocks . queue .', 'phone notify share clean'],
    tall: ['laptop . phone', 'gate blocks notify', 'meta queue share', 'db . clean'],
    boxes: {
      laptop: ['client:Laptop', 'A small program watches the folder, cuts files into blocks and compares.'], phone: ['client:Phone', 'Loads files only when you open them.'], gate: ['edge:Gateway', 'Login and limits. The bytes do not come through here.'],
      meta: ['service:Files', 'Names, folders, versions and which blocks belong to them.'], db: ['store:File data', 'SQL, split by the owner of the drive. A new version is one transaction.'],
      blocks: ['store:Blocks', 'Object storage. The name of a block is its hash, so equal blocks exist only once.'], queue: ['queue:Changes', 'What has changed, in order for each drive.'],
      notify: ['edge:Live connection', 'Tells devices "something is new". Not what.'], share: ['service:Sharing', 'Who may read or write which folder.'], clean: ['service:Cleaner', 'Deletes blocks that no version needs any more.'],
    },
    wires: 'laptop-gate gate-meta meta-db meta-queue queue-notify phone-notify laptop-blocks phone-blocks meta-share ?notify-laptop ?phone-gate ?clean-blocks ?clean-db',
    flows: [
      { name: 'Change a file', steps: [
        ['A file was saved', 'The program cuts it into blocks and makes a hash of each. Only block 3 is new.', '', 'laptop ok 1 of 250 new'],
        ['Which ones do you need?', 'Send only the hashes.', 'laptop>gate>meta>gate>laptop=250 hashes', 'meta ok only h3x'],
        ['Upload one block', 'Straight to storage with a signed link: 4 MB and not 1 GB.', 'laptop>blocks=h3x, 4 MB', 'blocks ok stored'],
        ['Now the new version counts', 'One transaction: version 8 consists of these 250 blocks.', 'laptop>gate>meta>db=version 8', 'db ok version 8'],
        ['Tell the others', 'Only "there is news".', 'meta>queue>notify>phone=news', 'phone ok will ask'],
      ] },
      { name: 'Another device', steps: [
        ['The phone hears that there is news', 'Or it comes back from a flight and asks by itself.', 'notify>phone=news', 'phone wait asks'],
        ['What is new since 1,041?', 'Each drive has a running number. The phone remembers how far it is.', 'phone>gate>meta>db=since 1041', 'db ok 2 changes'],
        ['Get the missing blocks', 'It has 249 of the 250 already.', 'blocks>phone=h3x, 4 MB', 'phone ok version 8, at 1043'],
      ] },
      { name: 'Two people at once', steps: [
        ['The laptop was offline', 'It changed version 7. Meanwhile someone else saved version 8.', '', 'laptop wait based on 7; db ok version 8'],
        ['It wants to save', 'It says which version it started from.', 'laptop>gate>meta>db=new, from 7', 'db wait 7 is not the newest'],
        ['No', 'Saving would remove the work of the other person.', '!meta>gate>laptop=409 conflict', 'laptop bad conflict'],
        ['Keep both', 'The laptop saves its version as "plan (copy of Asha)". Nothing is lost, and people decide.', 'laptop>gate>meta>db=second file', 'laptop ok two files; db ok both safe'],
      ] },
    ],
    faults: [
      { name: 'The line breaks', steps: [
        ['Upload stops at block 180', 'The train goes into a tunnel.', '!laptop>blocks=lost', 'laptop wait 180 of 250'],
        ['Ask again what is missing', '180 are there, so only 70 are left.', '~laptop>gate>meta>gate>laptop=missing?', 'meta ok 70 missing'],
        ['Go on', 'Until the last block is there, the others see the old version. Never a half file.', 'laptop>blocks=70 blocks', 'blocks ok complete; laptop ok'],
      ] },
      { name: 'Live connection dies', steps: [
        ['No more news', 'The phone does not notice at once.', '!notify>phone=...', 'notify down'],
        ['It asks by itself', 'Every few minutes, and whenever it is opened.', '~phone>gate>meta=since 1043?', 'phone ok a bit later'],
      ] },
      { name: 'Deleted by mistake', steps: [
        ['A folder is gone', 'And the deletion is synced to all devices.', 'laptop>gate>meta>db=delete', 'laptop bad oh no; db wait marked'],
        ['It was only marked', 'Blocks stay for 30 days.', 'clean>db=30 days old?', 'clean - not yet'],
        ['Bring it back', 'Take away the mark. All blocks are still there.', 'laptop>gate>meta>db=restore', 'db ok back; laptop ok'],
      ] },
    ],
  }),
  board: {
    load: 'About 5,000 files changed and 31,000 opened a second at the busiest time. 27 PB of new data a year.',
    map: [
      'disk laptop gate files filedb',
      'note1 laptop links share filedb',
      'note2 blocks blocks queue tree',
      'phone sock sock queue note3',
      'cache thumbs scan clean old',
    ],
    zones: { 'On the laptop': ['green', 'disk laptop note1'], 'Facts': ['blue', 'files filedb share'], 'In the background': ['violet', 'thumbs scan clean old'] },
    boxes: {
      disk: ['store:Local list', 'SQLite', 'What is here, and "I know up to 1,041"'], laptop: ['client:Laptop program', 'Watches the folder', 'Cuts files into blocks of 4 MB, makes a hash of each block and sends only those that are new.'], phone: ['client:Phone', 'Shows names first', 'Loads a file when you open it'],
      gate: ['edge:API gateway', 'Login, limits', 'Only facts, no bytes'], links: ['service:Block links', 'Signed, 15 minutes', 'Which of these blocks are missing?'], files: ['service:File service', 'Names, folders, versions', 'Saves only if you know the newest'],
      filedb: ['store:File data', 'PostgreSQL, split by drive', 'Files, versions, and a list of block hashes for each version. A new version and its line in the change list are one transaction.'], share: ['service:Sharing', 'Who may read or write', 'Asked on every call'],
      blocks: ['store:Blocks', 'Object storage. The name of a block is its hash', 'The same block is saved only once, even if a thousand people have it. Blocks never change.'], tree: ['cache:Hot folders', 'Redis', 'Lists of folders people open often'], queue: ['queue:Changes', 'Kafka, by drive', 'In order for each drive. Everyone who has to know listens here.'],
      sock: ['edge:Live connections', 'WebSocket, one for each device', 'Says only "something is new". The device then asks for everything after its own number.'], cache: ['client:Offline files', 'On the phone', 'The ones you have marked'],
      thumbs: ['service:Previews', 'Small pictures', 'After the upload'], scan: ['service:Virus check', 'Before sharing', 'Marks bad files'], clean: ['service:Cleaner', 'Every night', 'Blocks without any version, 30 days later'], old: ['store:Old blocks', 'Cheaper storage', 'Not read for months'],
    },
    notes: { note1: ['The trick', 'Change one word in a 1 GB file, and only 4 MB travel.'], note2: ['Bytes and facts', 'Bytes are heavy and never change. Facts are small and must be exact.'], note3: ['Two at once', 'The second gets a 409 and keeps both files. Nothing is overwritten.'] },
    lines: ['laptop>disk=remember', 'laptop>gate=version 8', 'gate>files=save', 'files>filedb=if newest', 'laptop>links=missing?', 'laptop>blocks=1 new block', 'links>blocks=signed links', '~files>share=may I?', '.filedb>queue=change 1,042', '.queue>sock=drive 5', '.sock>phone=news', '~blocks>phone=missing blocks', '~phone>cache=keep', '~files>tree=folder list', '.queue>scan=new file', '.queue>thumbs=new file', '.clean>old=rarely read'],
    draw: [
      ['On the laptop', 'A small program watches the folder and cuts files into blocks. It knows what has changed without asking anyone.', 'laptop disk note1'],
      ['Upload', 'I ask which blocks are missing and send only those, straight to storage.', 'links blocks note2'],
      ['Save the version', 'A version is a list of blocks. It counts only if you knew the newest one. If not, both files are kept.', 'gate files filedb share tree note3'],
      ['Tell the others', 'The change goes into a list for each drive. Devices hear "something is new" and ask for all after their own number.', 'queue sock phone cache'],
      ['In the background', 'Previews, virus check and cleaning up. None of them holds up a save.', 'thumbs scan clean old'],
    ],
  },
  ideas: [['A file is a list of blocks', 'So you send only what changed, go on after a break, and load blocks side by side.'], ['The hash is the name', 'Two equal blocks have the same name and are stored once. And you can check that nothing was damaged.'], ['Blocks first, then the version', 'The version appears only when all its blocks are there. Nobody ever sees half a file.'], ['Tell them that, not what', 'A device gets "there is news" and asks from its own place. A lost message then does no harm.']],
  hard: sketch({
    label: 'What is sent when a file of five blocks changes',
    map: ['laptop send server', 'old . have', 'new . .'],
    tall: ['laptop . server', '. send .', '. old .', '. new .', '. have .'],
    boxes: { laptop: 'client:Laptop', send: ['cells:Sent =', 'What goes over the line.'], server: 'store:Blocks', old: ['cells:Version 7 =', 'The file before the change.'], new: ['cells:Version 8 =', 'The file after it.'], have: ['cells:Stored =', 'What the server already has.'] },
    wires: 'laptop-send send-server laptop-old old-new server-have',
    flows: [
      { name: 'Whole file', steps: [
        ['One word is changed', 'In the third part.', '', 'old = A B C D E; new = A B *X D E; have = A B C D E'],
        ['Send all of it', '1 GB for one word.', '!laptop>send>server=1 GB', 'send = !A !B X !D !E; laptop bad 13 minutes'],
      ] },
      { name: 'Fixed blocks', steps: [
        ['Compare the hashes', 'Only the third is different.', '', 'old = A B C D E; new = A B *X D E; have = A B C D E'],
        ['Send one', '4 MB.', 'laptop>send>server=4 MB', 'send = *X; have = A B C D E *X; laptop ok 3 seconds'],
        ['But: a word is put in at the front', 'Everything moves a little, and all blocks look new.', '!laptop>send>server=1 GB', 'old = A B C D E; new = !P !Q !R !S !T; send = !P !Q !R !S !T'],
      ] },
      { name: 'Cut by content', steps: [
        ['Cut where the content says so', 'For example wherever a rolling hash ends in zeros. The cuts move together with the text.', '', 'old = A B C D E; have = A B C D E'],
        ['A word is put in at the front', 'Only the first block changes. The other cuts are at the same places in the text.', 'laptop>send>server=4 MB', 'new = *P B C D E; send = *P; have = A B C D E *P; laptop ok 3 seconds'],
      ] },
    ],
  }),
  options: [['Cut by content', 'Finds what is equal, also when things move', 'More work on the laptop', 'Backups and large files that change in the middle'], ['Fixed blocks', 'Very simple and fast', 'Putting something in at the front makes all blocks new', 'A good start, and media files that never change'], ['Whole file', 'Nothing to build', 'A lot of traffic', 'Small files only']],
  apis: [
    { verb: 'POST', path: '/v1/files/{id}/check', title: 'What is missing?', why: 'Before each upload.', via: ['Gateway', 'Files'], ask: `{ "blocks": ["a91f...", "77c0...", "h3x9..."] }`, get: `200 OK
{ "missing": [{ "hash": "h3x9...", "upload": "https://blocks.../signed" }] }`, rules: ['Links are good for some minutes.', 'Only says "we have it" for blocks this person can already read. Otherwise people could find out what others store.'] },
    { verb: 'POST', path: '/v1/files/{id}/versions', title: 'Save a version', why: 'The moment when the change counts.', via: ['Gateway', 'Files', 'File data'], ask: `{ "based_on": 7, "blocks": ["a91f...", "77c0...", "h3x9..."], "size": 1048576000 }`, get: `201 Created
{ "version": 8 }`, rules: ['If version 7 is not the newest: 409 with the newest number.', 'If a block is missing: 422, and nothing is saved.'] },
    { verb: 'GET', path: '/v1/changes', title: 'What is new?', why: 'How a device catches up.', via: ['Gateway', 'Files'], ask: 'GET /v1/changes?since=1041', get: `200 OK
{ "now": 1043, "changes": [{ "file": "f_7", "version": 8 }, { "file": "f_9", "deleted": true }] }`, rules: ['One running number for each drive.', 'Works the same after 5 seconds or after 5 weeks offline.'] },
    { verb: 'PUT', path: '/v1/folders/{id}/members/{user}', title: 'Share', why: 'Safe to repeat.', via: ['Gateway', 'Sharing'], ask: `{ "role": "editor" }`, get: '204 No Content', rules: ['Rights go down to everything in the folder.', 'Taking them away works at once, also for signed links after some minutes.'] },
  ],
  tables: [
    { name: 'files', cols: [['id', 'uuid', 'PK'], ['drive_id', 'bigint'], ['folder_id', 'uuid', 'files'], ['name', 'text'], ['version', 'int'], ['deleted_at', 'timestamptz']], note: 'Folders are rows too. Renaming a folder changes one row.' },
    { name: 'versions', cols: [['file_id', 'uuid', 'files'], ['version', 'int'], ['blocks', 'text[]'], ['size', 'bigint'], ['by', 'bigint']], note: 'A version never changes. The list of hashes is the file.' },
    { name: 'blocks', cols: [['hash', 'text', 'PK'], ['size', 'int'], ['last_used', 'timestamptz']], note: 'Which ones exist. The bytes are in object storage.' },
    { name: 'changes', cols: [['drive_id', 'bigint'], ['number', 'bigint'], ['file_id', 'uuid', 'files'], ['kind', 'text']], note: 'Key is (drive_id, number). Devices read from their last number on.' },
  ],
  stores: [['PostgreSQL, split by drive', 'Names, versions, changes', 'A new version and its change number belong in one transaction'], ['Object storage', 'Blocks', 'Cheap, very safe, never changed'], ['Kafka', 'Changes', 'News for devices, search and previews'], ['SQLite on the laptop', 'What is here, and how far am I', 'So it works without a network']],
  pitch: 'A file is a list of blocks, and each block is named by its hash. The laptop asks which blocks are missing, uploads only those straight to object storage, and then saves a new version in one transaction. Other devices hear that there is news and ask for all changes since their last number. If two people changed the same version, we keep both as separate files.',
  tradeoffs: [['Keep both on a conflict', 'The last one wins', 'People must sometimes join two files by hand'], ['Blocks of 4 MB', 'Smaller ones', 'A bit more traffic, but far fewer hashes to handle'], ['Old versions for 30 days', 'Delete at once', 'More storage, and saved evenings'], ['Equal blocks stored once', 'Each their own', 'You must know when nobody needs a block any more']],
  how: [
    ['Start with a folder on a server', 'Upload a whole file, download a whole file. A table keeps names and owners.'],
    ['Files are large', 'Move the bytes to object storage with signed links. Your servers only keep the facts.'],
    ['The upload breaks at 95%', 'Cut files into blocks of 4 MB. Only the missing ones are sent again.'],
    ['One word changed, and 1 GB is sent', 'Name each block by its hash. Compare the names and send only what is new.'],
    ['The other laptop must know', 'Keep a list of changes with a running number. A device says "I am at 1041" and gets the rest. An open connection says when it is worth asking.'],
    ['Two people change the same file', 'Every save says which version it is based on. If that is not the newest, keep both.'],
  ],
  oops: [
    ['Sending files through the API servers', 'They would carry all the bytes. Signed links, straight to storage.'],
    ['"The last one wins" for conflicts', 'Someone loses an afternoon of work and is not even told. Keep both.'],
    ['Putting the change itself into the notification', 'If one message is lost, the device is wrong for ever. Send only "there is news" and let it ask from its number.'],
  ],
  quiz: [
    ['A file of 1 GB has 250 blocks, and one changed. How much is sent?', ['About 4 MB', '1 GB', '250 MB'], 'Only the block with the new hash.'],
    ['A phone was off for three weeks. How does it catch up?', ['It asks for all changes since its last number', 'It loads everything again', 'It waits for the next message'], 'The same call as after five seconds.'],
    ['When do others see the new version?', ['When all blocks are there and the version is saved', 'After the first block', 'When the upload starts'], 'So nobody ever opens half a file.'],
  ],
  remember: ['A file is a list of blocks named by their hash.', 'Blocks first, then the version.', 'Devices ask "what is new since my number?"'],
  questions: [
    ['When may a block be deleted?', 'When no version uses it. Counting users of each block is easy to get wrong, so a cleaner looks from time to time which blocks are still used, and only deletes those that have been unused for some days, because an upload may be going on.'],
    ['Is it safe to store equal blocks of different people once?', 'It saves space, but someone could test whether a certain file exists. Many only do it inside one drive or one company. With end to end encryption it is not possible across people at all.'],
    ['How do you make previews and search?', 'Both listen to the changes in the queue, load the file and store their result elsewhere. If they are late, the file is still there.'],
    ['How do you handle a folder with 100,000 files?', 'Load the list in pages and show files as names first. Load the bytes only when someone opens a file.'],
    ['How would two people write in one document at the same time?', 'That is another design: the document is not a file but a stream of small changes, joined with OT or CRDT. Say that you would build it as its own service.'],
  ],
  more: ['object-storage', 'realtime', 'youtube', 'file-system'],
});
