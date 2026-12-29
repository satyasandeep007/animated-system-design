lesson({
  id: 'ticket-sale', title: 'Ticket sale', line: 'Two million people want 50,000 seats at 10:00',
  idea: 'Let people in slowly. Then hold each seat for a few minutes, so it can only be sold once.',
  problem: 'Two fans click on the same seat',
  facts: [['2 million', 'people open the page at 10:00. An assumption that shapes the design'], ['50,000', 'seats, so 39 of 40 people get nothing. Be fair and honest'], ['8 minutes', 'to pay before the seat is free again']],
  needs: [['Must have', 'See the seats', 'A map with free and taken seats.'], ['Must have', 'Hold', 'Pick up to 4 seats and keep them while paying.'], ['Must have', 'Buy', 'Pay and get the tickets.'], ['Must have', 'Fair order', 'First come, first served, and people see their place.'], ['Later', 'Resale', 'Give a ticket back or sell it.'], ['Not now', 'Suggestions', 'Which other show you may like.']],
  targets: [['Correctness', 'A seat is never sold twice', 'Two people at one chair, in front of a full hall'], ['Peak', '2 million people within a minute', 'It is quiet all week, and then this'], ['Fairness', 'Nobody jumps the queue', 'Bots try exactly that'], ['Speed', 'Hold a seat in under 1 second', 'Once you are inside, it must feel quick']],
  size: { users: 2, writes: 0.05, reads: 60, size: 300, unit: 'bytes', write: 'Seats held', read: 'Page and map views', writeSays: 'Tiny over a day. But all of it comes within ten minutes, so plan for that.', readSays: 'Most can come from the CDN.' },
  system: sketch({
    label: 'Architecture of a ticket sale. Press a box to read what it does.',
    map: ['fan cdn wait gate', '. map seats db', 'mail events pay .'],
    tall: ['fan . cdn', 'wait . gate', 'map seats db', 'mail events pay'],
    boxes: {
      fan: ['client:Fan', 'Opens the page some minutes early and presses reload a lot.'], cdn: ['edge:CDN', 'Serves the page, the pictures and the waiting page. It can take millions.'],
      wait: ['queue:Waiting room', 'Gives everyone a number and lets in as many as the shop can handle.'], gate: ['edge:Gateway', 'Only lets people through with a valid pass from the waiting room.'],
      map: ['cache:Seat map', 'A copy of free and taken seats for showing. It may be a second old.'], seats: ['service:Seats', 'The only service that may hold or sell a seat.'], db: ['store:Seat data', 'SQL, one row for each seat of each show. The truth.'],
      pay: ['service:Payments', 'Charges the card, with the hold id as the key.'], events: ['queue:Events', 'Seat held, seat sold, hold ended.'], mail: ['service:Tickets', 'Makes the ticket with its code and sends it.'],
    },
    wires: 'fan-cdn cdn-wait wait-gate gate-seats seats-map seats-db seats-events events-pay events-mail ?mail-fan ?gate-map',
    flows: [
      { name: 'Get in', steps: [
        ['Open the page before 10:00', 'It comes from the CDN. Our servers hear nothing.', 'fan>cdn>fan=page', 'cdn ok 2 million; seats - resting'],
        ['10:00: get a number', 'All who came early are shuffled, so a fast bot has no gain. Later ones go to the end.', 'fan>cdn>wait=let me in', 'wait ok you are 31,204'],
        ['Let in 500 every second', 'As many as the seat service can handle. The others see their place and the time left.', 'wait>fan=your turn', 'wait wait 500 a second; fan ok has a pass'],
        ['Go in with the pass', 'It is signed and good for 10 minutes.', 'fan>cdn>wait>gate=pass', 'gate ok pass is real'],
      ] },
      { name: 'Hold and buy', steps: [
        ['Look at the map', 'From the copy. It may be a second behind.', 'gate>map>gate=seats', 'map ok 41,000 free'],
        ['Hold F7 and F8', 'Both or none.', 'gate>seats>db=hold F7, F8', 'db ok held until 10:14'],
        ['Everyone sees it', 'The copy is updated, and the seats turn grey.', 'seats>map=2 taken', 'map ok 40,998 free'],
        ['Pay', 'The hold goes on while the bank thinks.', 'seats>events>pay=charge', 'pay ok paid'],
        ['Now they are sold', 'Only if the hold is still ours.', 'pay>events>seats>db=sold', 'db ok sold'],
        ['Send the tickets', 'This may take a minute. Nobody is waiting for it.', 'seats>events>mail>fan=2 tickets', 'fan ok going to the show'],
      ] },
      { name: 'Nobody pays', steps: [
        ['Seats are held', 'But the fan closes the browser.', 'gate>seats>db=hold F7', 'db wait held until 10:14; fan - gone'],
        ['10:14', 'Nothing has to happen. A hold whose time is over simply counts as free.', '', 'db ok F7 free'],
        ['The map shows it again', 'A job every few seconds looks for ended holds and updates the copy.', 'db>seats>map=F7 free', 'map ok +1 free'],
      ] },
    ],
    faults: [
      { name: 'The seat map is lost', steps: [
        ['Redis restarts', 'The copy is gone.', '!gate>map=empty', 'map down'],
        ['Build it from the truth', '50,000 rows are read within a second.', 'db>seats>map=all seats', 'map ok full again'],
        ['No seat was sold twice', 'The copy never decides anything.', 'gate>seats>db=hold', 'db ok right all the time'],
      ] },
      { name: 'Payment is slow', steps: [
        ['The bank needs 30 seconds', 'Many are paying at once.', '!events>pay=slow', 'pay bad 30 s'],
        ['Let in fewer people', 'The waiting room slows down by itself. Those inside can finish.', 'wait>gate=100 a second', 'wait wait slower; gate ok calm'],
        ['Holds get more time', 'Someone who is already paying does not lose the seat.', 'seats>db=+5 minutes', 'db ok longer hold'],
      ] },
      { name: 'Paid too late', steps: [
        ['The payment comes at 10:16', 'The hold ended at 10:14, and someone else has the seat.', 'pay>events>seats>db=sold?', 'db bad not yours'],
        ['Give the money back', 'By itself, at once, with a clear message.', 'seats>events>pay=refund', 'pay ok refunded'],
      ] },
    ],
  }),
  board: {
    load: 'The waiting room decides the load: 500 fans a second go in, so about 1,000 writes a second.',
    map: [
      'fans cdn wait pass crowd',
      'door gate seats seatdb copy',
      'truth map holds seatdb .',
      'money pay kafka jobs ends',
      'bank watch tickets mail .',
    ],
    zones: { 'Before the shop': ['green', 'cdn wait pass'], 'The shop': ['blue', 'gate seats map holds'], 'The truth': ['amber', 'seatdb copy'], 'After the sale': ['violet', 'kafka jobs ends tickets mail'] },
    boxes: {
      fans: ['client:Fans', 'Web and app', '2 million at 10:00, most press reload'], cdn: ['edge:CDN', 'Pages and pictures', 'Shows the waiting page, takes the first wave'],
      wait: ['queue:Waiting room', 'Redis, sorted by place', 'Shuffles early fans, then first come first served'], pass: ['service:Pass maker', '500 passes a second', 'Signed, good for 10 minutes, one per account'],
      gate: ['edge:API gateway', 'Pass, login, limits', 'No valid pass, no way in'], seats: ['service:Seat service', '6 copies, no own state', 'The only one that may hold or sell a seat'],
      map: ['cache:Seat map', 'Redis, one bitmap a block', 'For showing. May be a second old'], holds: ['cache:Request keys', 'Redis, 24 hours', 'Same key again gets the same answer'],
      seatdb: ['store:Seat data', 'PostgreSQL, by show', 'One row for each seat of each show. A hold is one conditional update: free, or held_until is in the past.'], copy: ['store:Standby', 'Copy in another zone', 'Written at the same time, takes over in 30 s'],
      kafka: ['queue:Events', 'Kafka, by show', 'held, sold, ended, paid'], pay: ['service:Payments', 'Key is the hold id', 'Paying twice is not possible'], bank: ['client:Card company', 'Outside, slow', 'May need 30 seconds, may be silent'],
      jobs: ['service:Map updater', 'Every second', 'Puts changes into the seat map'], ends: ['service:Hold cleaner', 'Every few seconds', 'Finds ended holds and tells the map'],
      tickets: ['service:Tickets', 'Signed QR code', 'The door can check it offline'], mail: ['service:Mail', 'Own queue, may wait', 'Sends the tickets, tries again'], door: ['client:Door scanner', 'Works offline', 'Has the list of the evening'],
    },
    notes: {
      crowd: ['Why wait?', '39 of 40 get nothing. More servers do not make more seats, so slow the crowd down.'], truth: ['Two kinds of data', 'Show from the copy. Decide only on the SQL row.'],
      money: ['Paid too late?', 'If the hold has ended, check again. Seat gone: give the money back.'], watch: ['Watch on the day', 'Holds a second, paid share, waiting time. Seats sold twice: must be 0.'],
    },
    lines: ['fans>cdn=open page', 'cdn>wait=get in line', 'wait>pass=next 500', '.pass>fans=your turn', 'fans>gate=with pass', 'gate>seats=hold F7, F8', 'seats>seatdb=if free', 'seatdb>copy=same time', 'seats>holds=seen key?', '~gate>map=GET seats', 'seats>kafka=held, sold', 'pay>bank=charge', '.kafka>pay=charge', '.kafka>jobs=changes', '.jobs>map=update', 'ends>seatdb=ended holds', '.kafka>tickets=sold', '.tickets>mail=PDF'],
    draw: [
      ['The crowd', 'First I slow the crowd down. The CDN shows the page, and the waiting room gives everyone a place.', 'fans cdn wait pass crowd'],
      ['The shop', 'Behind the pass it is a normal shop. One service holds seats, and one SQL row for each seat decides.', 'gate seats seatdb copy holds'],
      ['Showing seats', 'The map is read a hundred times more often than seats are sold. So it comes from a copy.', 'map truth'],
      ['Money and tickets', 'Everything after the hold goes through events. Payment may be slow, tickets may come a minute later.', 'kafka pay bank tickets mail door money'],
      ['Cleaning and watching', 'Ended holds free themselves. A small job only tells the map. And I say what I would watch.', 'jobs ends watch'],
    ],
  },
  ideas: [['A waiting room protects everything behind it', 'It turns a wall of two million into a steady 500 a second. Now the rest is a normal shop.'], ['Show from a copy, decide on the truth', 'The map may be a second old. A hold always asks the SQL database.'], ['A hold ends by itself', 'It has an end time, so a crash or a closed browser needs no cleaning up.'], ['Say it when it is over', 'When all seats are held or sold, tell those who wait. Hope that costs an hour is worse than a no.']],
  hard: sketch({
    label: 'Two fans who want the same seat, handled in three ways',
    map: ['asha app seat', 'ben . log'],
    tall: ['asha . ben', '. app .', 'seat . log'],
    boxes: { asha: 'client:Asha', ben: 'client:Ben', app: ['service:Seats', 'Many copies of this service run at the same time.'], seat: ['store:Seat F7', 'One row.'], log: ['state:Result', 'What the two are told.'] },
    wires: 'asha-app ben-app app-seat app-log',
    flows: [
      { name: 'Look, then save', steps: [
        ['Both look at F7', 'Both see "free".', 'asha>app>seat>app=free? | ben>app=free?', 'seat ok free'],
        ['Asha saves', 'F7 is hers.', 'asha>app>seat=mine', 'seat ok Asha'],
        ['Ben saves as well', 'He looked before Asha saved, so he writes over it.', '!ben>app>seat=mine', 'seat bad Ben'],
        ['Both were told yes', 'And both pay.', '!app>log=2 x yes', 'log bad sold twice'],
      ] },
      { name: 'Lock the row', steps: [
        ['Asha locks F7', 'SELECT ... FOR UPDATE.', 'asha>app>seat=lock', 'seat wait locked by Asha'],
        ['Ben waits', 'So do 300 others who clicked on the front row. Each holds a database connection.', '!ben>app>seat=lock?', 'ben wait waiting; app bad 300 waiting'],
        ['Correct, but slow', 'All connections are used up, also for people who want other seats.', 'app>log=1 x yes', 'log wait right, but slow'],
      ] },
      { name: 'One conditional step', steps: [
        ['Asha: hold F7 if it is free', 'One UPDATE with the condition inside.', 'asha>app>seat=if free: mine', 'seat ok Asha, 10:14'],
        ['Ben: the same', 'The condition is not true any more. No row was changed.', '!ben>app>seat=if free: mine', 'ben wait 0 rows'],
        ['Ben hears no at once', 'He picks another seat. Nobody waited.', 'app>log=1 yes, 1 no', 'log ok one sale; ben ok picks F9'],
      ] },
    ],
  }),
  options: [['One conditional update', 'Correct, and nobody waits', 'A hold for 4 seats must be all or none', 'Seats, rooms, any single thing'], ['Lock the row', 'Correct and easy to read', 'Waiting people use up connections', 'Few people want the same row'], ['Look, then save', 'Nothing good', 'Sells twice', 'Never']],
  apis: [
    { verb: 'POST', path: '/v1/queue/{show_id}', title: 'Get in line', why: 'Served by the waiting room, not by the shop.', via: ['CDN', 'Waiting room'], ask: 'POST /v1/queue/s_77', get: `200 OK
{ "ticket": "q_31204", "ahead": 31203, "wait_seconds": 62 }`, rules: ['Asking again with the same cookie gives the same number.', 'When it is your turn, the answer holds a signed pass.'] },
    { verb: 'GET', path: '/v1/shows/{id}/seats', title: 'Seat map', why: 'For showing only.', via: ['Gateway', 'Seat map'], ask: 'GET /v1/shows/s_77/seats?block=F', get: `200 OK
{ "as_of": "10:06:01", "free": ["F1", "F7", "F8"] }`, rules: ['May be a second old, and says so.', 'Loaded block by block, not all 50,000 at once.'] },
    { verb: 'POST', path: '/v1/holds', title: 'Hold seats', why: 'The one call that must be exact.', via: ['Gateway', 'Seats', 'Seat data'], ask: `X-Pass: eyJ...
Idempotency-Key: 5f1c...

{ "show": "s_77", "seats": ["F7", "F8"] }`, get: `201 Created
{ "hold": "h_9", "until": "10:14:00", "price": 18000 }`, rules: ['All seats or none. If one is gone: 409 with the names of the taken ones.', 'At most 4 for each person.'] },
    { verb: 'POST', path: '/v1/holds/{id}/pay', title: 'Buy', why: 'Turns a hold into tickets.', via: ['Gateway', 'Seats', 'Payments'], ask: `{ "card_token": "tok_..." }`, get: `202 Accepted
{ "status": "processing" }`, rules: ['The hold id is the key, so paying twice is not possible.', 'If the hold has ended, the answer is 410 and nothing is charged.'] },
  ],
  tables: [
    { name: 'show_seats', cols: [['show_id', 'bigint', 'shows'], ['seat', 'text'], ['state', 'text'], ['hold_id', 'uuid', 'holds'], ['held_until', 'timestamptz']], note: 'Key is (show_id, seat). One row for each seat of each show.' },
    { name: 'holds', cols: [['id', 'uuid', 'PK'], ['user_id', 'bigint'], ['show_id', 'bigint', 'shows'], ['until', 'timestamptz'], ['state', 'text']], note: 'open, paid or ended.' },
    { name: 'shows', cols: [['id', 'bigint', 'PK'], ['name', 'text'], ['starts_at', 'timestamptz'], ['sale_at', 'timestamptz']], note: 'When it happens and when the sale starts.' },
    { name: 'tickets', cols: [['id', 'uuid', 'PK'], ['hold_id', 'uuid', 'holds'], ['seat', 'text'], ['code', 'text']], note: 'code is signed, so the door can check it without the internet.' },
  ],
  stores: [['PostgreSQL', 'Seats, holds, tickets', 'One row can only be changed by one at a time, and that is the whole point'], ['Redis', 'Waiting room and seat map', 'Quick counters and a copy that can be built again'], ['Kafka', 'Sold, ended, paid', 'Mail, map and reports each listen'], ['CDN', 'All pages before the sale', 'Takes the wall of visitors']],
  pitch: 'The crowd is the first problem, so a waiting room on the CDN gives numbers and lets in 500 people a second. Inside it is a normal shop. The seat map comes from a copy, but a hold is one conditional update in SQL, all seats or none, with an end time. After the payment the seats become sold, if the hold is still valid. If not, the money goes back.',
  tradeoffs: [['A waiting room', 'Let everyone in and add servers', 'People wait, but nothing breaks'], ['Holds of 8 minutes', 'Sell on the first click', 'Some seats are blocked for a while for nothing'], ['A map that is a second old', 'Exact and live for all', 'Now and then someone clicks on a taken seat'], ['SQL as the truth', 'Only Redis', 'Fewer holds a second, but none is ever lost']],
  how: [
    ['Start with one server and one table', 'A row for each seat, and "buy" sets it to sold. For the theatre around the corner this is enough.'],
    ['Two people click on the same seat', 'Do not look first and save later. One step: UPDATE ... SET state = held WHERE seat = F7 AND state = free. One wins, and the other hears it at once.'],
    ['Paying takes minutes', 'Between free and sold there is now "held until 10:14". If nobody pays, the time runs out and the seat is free.'],
    ['A star comes to town', '2 million people at 10:00. No shop can handle that, and it need not: there are only 50,000 seats. Put a waiting room in front.'],
    ['The map is loaded 100 times more often than seats are sold', 'Show it from a copy in Redis. Only the hold goes to SQL.'],
    ['Bots come', 'Shuffle those who came early, one place per account, a limit of 4, and a check for suspicious ones in the waiting room, where it costs nothing.'],
  ],
  oops: [
    ['Only talking about more servers', 'More servers do not make more seats. Say early that the crowd has to be slowed down.'],
    ['Holding seats in the memory of a server', 'It crashes, and nobody knows who has what. The hold belongs in the database.'],
    ['Selling when the payment starts', 'Many payments fail. Hold first, sell after the money is there.'],
  ],
  words: [
    ['Virtual waiting room', 'A line in front of the shop that lets in only as many people as the system can serve.'],
    ['Seat hold', 'A seat kept for one person for some minutes. Also called a temporary lock.'],
    ['Overselling', 'Selling more than there is.'],
    ['Hot row', 'One row that very many people want to change at the same moment.'],
    ['Conditional update', 'Change the row only if it still looks as expected. Also called compare and set.'],
  ],
  quiz: [
    ['What is the waiting room for?', ['It lets in only as many as the shop can handle', 'It makes more seats', 'It checks the cards'], 'Everything behind it then sees a calm, steady stream.'],
    ['The map shows F7 as free, but holding it fails. Is that a bug?', ['No, the map is a copy and the database decides', 'Yes, the map must be exact', 'Yes, the seat is broken'], 'Someone was a second faster. Show a kind message and refresh the map.'],
    ['How can a seat become free again without any job?', ['The hold has an end time, and an ended hold counts as free', 'The user must click on "cancel"', 'The server restarts'], 'The condition is: free, or held_until is in the past.'],
  ],
  remember: ['Slow down the crowd first.', 'One conditional update decides who gets the seat.', 'Free, held until, sold.'],
  questions: [
    ['How do you hold four seats, all or none?', 'One UPDATE for all four inside a transaction, then count the changed rows. If it is not 4, roll back and tell which ones are gone. Always in the order of seat names, so there is no deadlock.'],
    ['What about standing places without numbers?', 'Then one counter would be a hot row. Split the 20,000 places into 100 rows of 200 and take from a random one. Or give each place its own row and use SKIP LOCKED to take any free one.'],
    ['Can one SQL database handle this?', 'Yes. 500 people a second who hold seats are perhaps 1,000 writes a second. One good server can do that. The waiting room is what makes it possible.'],
    ['How do you stop bots?', 'You cannot stop them all, but you can take away the gain: a shuffled start, a limit per account and card, names on tickets, and checks for strange behaviour while people wait.'],
    ['What do you watch on the day?', 'Holds per second, share of holds that get paid, waiting time, payment errors, and one alarm above all: seats sold more than once must be zero.'],
  ],
  pushback: [
    ['The sale is 10 times bigger than planned. What breaks?', 'The waiting room is built for this, so the risk moves to the edge: the CDN, login and the queue itself. Make the waiting room a static page with a signed token, and let the backend admit a fixed number per second whatever the crowd.'],
    ['Bots buy half the tickets. What do you do?', 'Limits per account and per card, a check when people join the queue, a cap on tickets per person, and tickets in the name of a person. Measure the share of buyers that look automated after every sale.'],
    ['The seat database fails during the sale. What happens?', 'Stop admitting people, so nobody holds a seat that cannot be saved. Fail over to the standby with no lost writes, which is why the seat store has a synchronous copy. Holds that ran out during the break are free again because of their end time.'],
    ['How do you test this before the big day?', 'A load test against a copy of production with the real number of users, including the waiting room and a fake payment company. Then a game day where you switch off a database or a zone while the test runs.'],
  ],
  more: ['movie-tickets', 'airbnb', 'transactions', 'rate-limiting'],
});
