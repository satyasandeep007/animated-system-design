lesson({
  id: 'whatsapp', title: 'WhatsApp', line: 'The phone was offline for a day. Every message still arrives, once',
  idea: 'Save the message first, then deliver it. The phone confirms what it has, and the server keeps the rest.',
  problem: 'Every message arrives once and in order',
  facts: [['3 ticks', 'sent, delivered, read. Each is a small message going back'], ['Per chat', 'is where order matters, not across all chats'], ['Only the phones', 'can read the text. The server sees a locked box']],
  needs: [['Must have', 'One to one chat', 'Text that arrives in a moment.'], ['Must have', 'Groups', 'Up to about a thousand people.'], ['Must have', 'Offline', 'Messages wait until the phone is back.'], ['Must have', 'Ticks', 'Sent, delivered and read.'], ['Later', 'Photos and calls', 'Files go another way than messages.'], ['Not now', 'Search on the server', 'It cannot read the messages.']],
  targets: [['Speed', 'Under 200 ms when both are online', 'It should feel like talking'], ['Safety', 'No message is lost once it has one tick', 'That tick is a promise'], ['Order', 'The same for everybody in a chat', 'Answers must come after questions'], ['Privacy', 'End to end encrypted', 'The server stores what it cannot read']],
  size: { users: 200, writes: 40, reads: 2, size: 200, unit: 'bytes', write: 'Messages sent', read: 'Deliveries', writeSays: 'Many small writes, always by chat. A wide column store fits.', readSays: 'More with large groups.' },
  system: sketch({
    label: 'Architecture of a chat app. Press a box to read what it does.',
    map: ['asha g1 chat msgs', '. sessions queue push', 'ben g2 group media'],
    tall: ['asha . ben', 'g1 sessions g2', 'chat queue group', 'msgs push media'],
    boxes: {
      asha: ['client:Asha', 'Encrypts on the phone.'], ben: ['client:Ben', 'Decrypts on the phone.'], g1: ['edge:Connection 1', 'Holds open WebSockets for many thousands of phones.'], g2: 'edge:Connection 2',
      sessions: ['cache:Who is where', 'User to connection server. Without it we would not know where Ben is.'], chat: ['service:Chat', 'Gives the message its number, saves it and sends it on.'], msgs: ['store:Messages', 'Split by chat, sorted by number.'],
      queue: ['queue:To deliver', 'Messages on their way to people.'], push: ['service:Push', 'Wakes up a sleeping phone through Apple or Google.'], group: ['service:Groups', 'Who is in which group.'], media: ['store:Files', 'Encrypted photos in object storage. The message holds only the link and the key.'],
    },
    wires: 'asha-g1 ben-g2 g1-chat chat-msgs chat-queue queue-g2 queue-push ?push-ben g1-sessions g2-sessions chat-group ?asha-media ?ben-media ?chat-sessions ?ben-g1',
    flows: [
      { name: 'Both online', steps: [
        ['Asha writes "hi"', 'Her phone encrypts it and gives it its own id, m-71.', 'asha>g1>chat=m-71', 'chat wait number?'],
        ['Number it and save it', 'It is message 58 in this chat.', 'chat>msgs=58', 'msgs ok 58 saved'],
        ['One tick', 'Only now. From here on we are responsible.', 'chat>g1>asha=sent', 'asha ok 1 tick'],
        ['Where is Ben?', 'On connection server 2.', 'chat>queue>g2>ben=58', 'ben ok hi'],
        ['Two ticks', 'His phone confirms that it has 58. That travels back like a message.', 'ben>g2>queue>chat>g1>asha=has 58', 'asha ok 2 ticks'],
      ] },
      { name: 'Ben is offline', steps: [
        ['Asha sends three messages', 'Saved as 58, 59 and 60.', 'asha>g1>chat>msgs=3 messages', 'msgs ok 58 to 60; ben off offline'],
        ['Wake him up', 'A push without the text, because we cannot read it.', 'chat>queue>push>ben=new message', 'push ok sent; ben wait asleep'],
        ['Ben comes back', 'His phone says: the last one I have is 57.', 'ben>g2>queue>chat=I have 57', 'ben wait loading'],
        ['Send everything after 57', 'In order, with no gap.', 'msgs>chat>queue>g2>ben=58, 59, 60', 'ben ok all 3; asha ok 2 ticks'],
      ] },
      { name: 'A group', steps: [
        ['One message to 200 people', 'It is saved once, under the group.', 'asha>g1>chat>msgs=group, 12', 'msgs ok saved once'],
        ['Who is in the group?', 'The list is cached, because it rarely changes.', 'chat>group>chat=200 people', 'group ok 200'],
        ['Send a note to each', 'Online phones get it now, the others when they return.', 'chat>queue>g2>ben=12 | chat>queue>push=80 asleep', 'ben ok 12; push ok 80'],
      ] },
      { name: 'A photo', steps: [
        ['Encrypt and upload', 'Straight to storage with a signed link. The chat servers never carry it.', 'asha>media=2 MB', 'media ok stored'],
        ['Send the link and the key', 'Inside a normal encrypted message.', 'asha>g1>chat>queue>g2>ben=link + key', 'ben wait small preview'],
        ['Ben opens it', 'He downloads the file and unlocks it on his phone.', 'media>ben=2 MB', 'ben ok photo'],
      ] },
    ],
    faults: [
      { name: 'Connection server dies', steps: [
        ['Server 2 is gone', 'All its phones lose their line.', '!ben>g2=lost', 'g2 down; ben bad no line'],
        ['They reconnect elsewhere', 'Each after a short random wait, so they do not all come at once.', 'ben>g1>sessions=I am here now', 'ben ok on server 1; sessions ok updated'],
        ['And ask what they missed', 'No message lived only in the dead server.', 'ben>g1>chat>msgs=I have 60', 'msgs ok nothing lost'],
      ] },
      { name: 'The reply is lost', steps: [
        ['Asha sends m-71', 'It is saved, but the tick never reaches her.', 'asha>g1>chat>msgs=m-71', 'msgs ok 58 saved'],
        ['Her phone sends it again', 'With the same id.', '~asha>g1>chat=m-71 again', 'asha wait clock icon'],
        ['Already saved', 'm-71 is unique in this chat, so we answer with number 58 and do not save a copy.', 'chat>g1>asha=sent', 'asha ok 1 tick; chat ok known id'],
      ] },
      { name: 'Message store is slow', steps: [
        ['Saving takes too long', 'No save, no tick.', '!asha>g1>chat>msgs=timeout', 'msgs bad slow; asha wait clock icon'],
        ['The phone keeps it and tries again', 'The user sees a clock, which is honest.', '~asha>g1>chat>msgs=again', 'msgs ok saved; asha ok 1 tick'],
      ] },
    ],
  }),
  board: {
    load: 'About 280,000 messages a second at the busiest time, and each goes to about two phones.',
    map: [
      'asha g1 where g2 ben',
      'note1 g1 chat g2 note2',
      'media chatdb chat queue push',
      'upload chatdb group queue apple',
      'note3 keys userdb clean note4',
    ],
    zones: { 'Phones that sleep': ['violet', 'queue push apple'], 'Files': ['green', 'media upload'] },
    boxes: {
      asha: ['client:Asha', 'Has the keys', 'Encrypts before anything is sent'], ben: ['client:Ben', 'Has the keys', 'Decrypts and says "I have it"'],
      g1: ['edge:Connections 1', 'WebSocket, 100,000 each', 'Holds the line open. Takes messages in and gives ticks back.'], g2: ['edge:Connections 2', 'WebSocket, 100,000 each', 'Delivers to Ben as soon as he is there.'],
      where: ['cache:Who is where', 'Redis, 60 seconds', 'Ben is on server 2. Renewed by a heartbeat.'],
      chat: ['service:Chat service', 'Number, save, send', 'Gives the next number in this chat, saves the message, answers with one tick, then sends it on.'], chatdb: ['store:Messages', 'Cassandra, by chat', 'Sorted by number. Save first, deliver later. The server sees only a locked text.'],
      queue: ['queue:To deliver', 'One line for each device', 'Stays here until the phone confirms. Sending twice is fine, the phone drops the second.'], group: ['service:Groups', 'Up to 1,000 members', 'Saved once, a small note for each member'], push: ['service:Push', 'For phones that sleep', 'Says only "new message"'], apple: ['client:Apple and Google', 'Outside', 'Wakes up the phone'],
      upload: ['service:Upload links', 'Signed, some minutes', 'The bytes skip our servers'], media: ['store:Locked files', 'Object storage', 'Photos and videos, already encrypted'], keys: ['service:Public keys', 'One set for each device', 'Needed to start a new chat'], userdb: ['store:People, groups', 'PostgreSQL', 'Accounts, devices, members'], clean: ['service:Cleaner', 'Every night', 'Deletes what all devices have'],
    },
    notes: { note1: ['Three ticks', '1: the server has it. 2: the phone has it. Blue: it was read.'], note2: ['Ben was offline?', 'He says "I have 57" and gets all after 57. No list of missed ones is needed.'], note3: ['Order', 'Numbers are for each chat. No order across chats is needed.'], note4: ['A server dies', '100,000 phones connect again. Each waits a random time first.'] },
    lines: ['asha>g1=message', 'g1>chat=m-71', 'chat>chatdb=save as 58', '~chat>where=where is Ben?', 'chat>queue=58 for Ben', 'queue>g2=deliver', 'g2>ben=58', '~chat>group=members', '~group>userdb=who', '.queue>push=no answer', 'push>apple=new message', '.apple>ben=wake up', 'asha>upload=photo?', 'upload>media=signed link', '.g2>where=heartbeat', '.clean>chatdb=delete', '~keys>userdb=devices'],
    draw: [
      ['Open lines', 'Every phone keeps one connection open. A small table in memory says who is on which server.', 'asha g1 where g2 ben'],
      ['Save, then deliver', 'The message gets a number and is saved. Only then Asha sees the first tick. After that it is delivered.', 'chat chatdb queue note1 note3'],
      ['Offline and groups', 'If Ben is away, the message waits and a push wakes his phone. For a group we save once and send a note to each member.', 'push apple group userdb note2'],
      ['Photos and keys', 'Files are locked on the phone and go straight to object storage. The message holds only the link and the key.', 'media upload keys'],
      ['When a server dies', 'Nothing is lost, because it was saved first. The phones come back slowly, one after another.', 'clean note4'],
    ],
  },
  ideas: [['Save, then tick', 'The first tick means "we have it on disk". Deliver only after that.'], ['A number per chat', 'It gives the order and shows gaps. "I have up to 57" is enough to catch up.'], ['The phone names the message', 'Its own id makes a retry harmless.'], ['Connections are separate', 'The servers with open lines do nothing else, so chat logic can be released without cutting anyone off.']],
  hard: sketch({
    label: 'Messages reaching a phone in three ways',
    map: ['asha server ben', '. log screen'],
    tall: ['asha . ben', '. server .', 'log . screen'],
    boxes: { asha: 'client:Asha', ben: 'client:Ben', server: 'service:Chat server', log: ['cells:Saved =', 'The chat, in the order the server gave.'], screen: ['cells:Ben sees =', 'What is on his screen.'] },
    wires: 'asha-server server-ben server-log ?ben-screen',
    flows: [
      { name: 'Send and hope', steps: [
        ['Message 1 arrives', 'Good.', 'asha>server>ben=1', 'screen = 1; ben ok'],
        ['Ben enters a tunnel', 'Message 2 is sent into the void.', '!asha>server>ben=2', 'ben down; screen = 1'],
        ['Message 3 arrives', 'Nobody knows that 2 is missing.', 'asha>server>ben=3', 'ben ok; screen = 1 !_ 3'],
      ] },
      { name: 'Retry', steps: [
        ['Send until it is confirmed', 'Message 2 is received, but the confirmation is lost.', 'asha>server>ben=2 | !ben>server=lost', 'screen = 1 2; server wait no answer'],
        ['Send it again', 'Now nothing is lost, but it comes twice.', '~server>ben=2 again', 'screen = 1 2 !2'],
        ['And 3 may overtake 2', 'Retries break the order.', '~server>ben=3, then 2', 'screen = 1 !3 !2'],
      ] },
      { name: 'Number and confirm', steps: [
        ['Save with a number', 'One place per chat hands out 1, 2, 3.', 'asha>server>log=1, 2, 3', 'log = 1 2 3; asha ok 1 tick'],
        ['Ben gets 1 and 3', '2 was lost on the way.', 'server>ben=1, 3', 'screen = *1 _ ~3'],
        ['His phone sees the gap', 'It holds 3 back and asks.', '~ben>server=2 please', 'ben wait 2 is missing'],
        ['The gap is filled', 'A message that comes twice has a number he already knows, so it is ignored.', 'log>server>ben=2', 'screen = *1 *2 *3; ben ok has 3'],
        ['Confirm once for all', '"I have up to 3."', 'ben>server=up to 3', 'server ok 2 ticks'],
      ] },
    ],
  }),
  options: [['Send and hope', 'Fast and simple', 'Loses messages', 'Typing signs and "last seen"'], ['Retry only', 'Nothing is lost', 'Copies and wrong order', 'Jobs where neither matters'], ['Number and confirm', 'Nothing lost, no copies, right order', 'One place per chat must give out the numbers', 'Messages']],
  pick: 2,
  apis: [
    { verb: 'WS', path: '/v1/connect', title: 'Open the line', why: 'Nearly everything happens over this one connection.', via: ['Connection server', 'Who is where'], ask: `{
  "type": "hello",
  "device": "d-9",
  "have": { "chat_7": 57, "chat_12": 310 }
}`, get: `{
  "type": "messages",
  "chat": "chat_7",
  "items": [{ "seq": 58, "from": "asha", "body": "<encrypted>" }]
}`, rules: ['"have" is all the server needs to find what was missed.', 'A small ping every 30 seconds or so shows that the line is alive.'] },
    { verb: 'WS', path: 'send', title: 'Send a message', why: 'The phone gives the id, the server gives the number.', via: ['Connection server', 'Chat', 'Messages'], ask: `{
  "type": "send",
  "id": "m-71",
  "chat": "chat_7",
  "body": "<encrypted>"
}`, get: `{
  "type": "sent",
  "id": "m-71",
  "seq": 58
}`, rules: ['The same id is saved only once.', 'The answer comes after the save, never before it.'] },
    { verb: 'WS', path: 'have', title: 'Confirm', why: 'Makes the second and third tick.', via: ['Connection server', 'Chat'], ask: `{
  "type": "have",
  "chat": "chat_7",
  "delivered": 58,
  "read": 57
}`, get: `// Asha receives
{ "type": "ticks", "chat": "chat_7", "delivered": 58, "read": 57 }`, rules: ['One number covers everything before it.', 'People can switch "read" off.'] },
    { verb: 'POST', path: '/v1/uploads', title: 'Upload a file', why: 'Files do not go through the chat servers.', via: ['Gateway', 'Files'], ask: '{ "size": 2100000 }', get: `201 Created
{
  "upload_url": "https://files.example/...",
  "file_id": "f_88"
}`, rules: ['The file is encrypted on the phone first.', 'Deleted from the server after some weeks, or when everyone has it.'] },
  ],
  tables: [
    { name: 'messages', cols: [['chat_id', 'bigint', 'chats'], ['seq', 'bigint'], ['message_id', 'text'], ['sender_id', 'bigint'], ['body', 'bytes'], ['sent_at', 'timestamp']], note: 'Key is (chat_id, seq). All messages of a chat sit together, in order.' },
    { name: 'chats', cols: [['id', 'bigint', 'PK'], ['is_group', 'bool'], ['last_seq', 'bigint']] },
    { name: 'members', cols: [['chat_id', 'bigint', 'chats'], ['user_id', 'bigint'], ['delivered_seq', 'bigint'], ['read_seq', 'bigint']], note: 'Two numbers per person replace a row for each tick.' },
    { name: 'devices', cols: [['id', 'text', 'PK'], ['user_id', 'bigint'], ['push_token', 'text'], ['public_key', 'bytes']], note: 'Each device has its own key.' },
  ],
  stores: [['Cassandra or ScyllaDB', 'Messages', 'Very many writes, always read by chat and number'], ['Redis', 'Which server a user is on', 'Changes all the time and can be rebuilt'], ['Postgres', 'Users, groups, members', 'Small, connected, and must be right'], ['Object storage', 'Encrypted files', 'Large and cheap']],
  pitch: 'Phones keep a WebSocket open to a connection server, and a map tells us who is where. A message is saved under its chat with the next number before the sender gets a tick. Then we deliver it, or send a push if the phone is asleep. On reconnect the phone says the last number it has and gets the rest. The message id from the phone makes retries safe.',
  tradeoffs: [['Order per chat', 'Order across all chats', 'Two chats may show messages in a different order of arrival'], ['Save, then tick', 'Tick at once', 'A few milliseconds more'], ['End to end encryption', 'Search and backup on the server', 'The phones must do that work'], ['Saved once per group', 'A copy for each member', 'Reading needs the group list']],
  how: [
    ['Start with one server', 'Both phones hold an open connection to it. Asha sends, the server passes it on to Ben. A nice demo in 50 lines.'],
    ['Ben is offline', 'So save every message before you do anything else. When he comes back, he gets what he missed.'],
    ['What did he miss?', 'Give each message a number inside its chat. "I have up to 57" is all the phone must say.'],
    ['The reply gets lost and the phone sends again', 'The phone gives each message its own id. The server sees the known id and does not save a copy.'],
    ['One server cannot hold millions of connections', 'Add connection servers. A map in Redis says which one holds Ben. Messages travel to it through a queue.'],
    ['Phones sleep', 'Wake them with a push from Apple or Google, without the text, because the server cannot read it.'],
  ],
  oops: [
    ['Showing "sent" before it is saved', 'One tick is a promise. Save first, then tick.'],
    ['Sorting by the clock of the phone', 'Phone clocks are wrong. Use the number that the server gives inside the chat.'],
    ['Saving one copy per member in large groups', 'Save it once under the group and let each member remember how far they have read.'],
  ],
  words: [
    ['End-to-end encryption', 'Only the two phones can read a message. The server cannot.'],
    ['Presence', 'Who is online now, and when someone was last seen.'],
    ['WebSocket', 'An open connection on which both sides can send at any time.'],
    ['Delivery receipt', 'The ticks: sent, delivered, read.'],
    ['Sequence number', 'A number for each message in a chat, so everybody sees the same order.'],
  ],
  quiz: [
    ['When may the first tick appear?', ['When the message is saved on the server', 'When Ben has read it', 'When Asha presses send'], 'From then on it cannot be lost.'],
    ['Ben has up to number 57 and the chat is at 60. What does he get?', ['58, 59 and 60', 'All 60', 'Only 60'], 'One number is enough to fill the gap.'],
    ['A connection server dies. Which messages are lost?', ['None, they were saved first', 'All of the last hour', 'Those of offline users'], 'It only held connections. Phones connect to another and ask again.'],
  ],
  remember: ['Save, tick, then deliver.', 'A number per chat gives order and shows gaps.', 'The id from the phone makes retries safe.'],
  questions: [
    ['Who gives out the numbers?', 'All messages of one chat go to the same partition, and one owner there counts up. Another way is a conditional write: save as 58 only if 58 does not exist.'],
    ['How do you show "online" and "typing"?', 'These may be lost. Send them straight to people who have the chat open, never save them, and let them end by themselves after a few seconds.'],
    ['How do several devices of one person work?', 'Each device has its own key and its own "I have up to" number. The sender encrypts for every device.'],
    ['What about a group with a million people?', 'That is a channel, not a chat. Do not send to everyone. Save once and let each phone read when it opens the channel.'],
    ['How many connections can one server hold?', 'Hundreds of thousands, because most are quiet. The limits are memory, open files, and how many reconnect at once after a crash.'],
  ],
  pushback: [
    ['Connections grow 10 times. What breaks first?', 'Not the messages but the reconnects. After a network blip millions of phones come back at once. Spread them with random waits, keep sessions in a fast store so any server can take a phone, and limit how fast one server accepts new connections.'],
    ['A chat server dies with 300,000 phones on it. What happens?', 'The phones reconnect to other servers and ask for everything after the number they have. Nothing is lost, because messages were saved before they were sent. Delivery ticks may be a few seconds late.'],
    ['A country says its users\' messages must stay inside the country. What changes?', 'Give each user a home region and store their chats there. A chat between two countries is the hard case: store it where it started, or in both, and let legal decide. Encryption on the phone helps, because the servers never see the text.'],
    ['How do you add message edits without breaking old phones?', 'Old phones must not crash on a type they do not know. Add a new message type with a fallback text such as "this message was edited, update the app". Ship reading it first, wait until most phones have that version, then let phones send it.'],
  ],
  more: ['realtime', 'queues', 'idempotency', 'notifications'],
});
