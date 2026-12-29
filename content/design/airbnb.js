// The one lesson with a hand-made layout: its own hero picture and custom drawn boxes.
{
  // ---------- The system, used by the Architecture and Failures tabs ----------
  const system = {
    label: 'Architecture diagram. Press a box to read what it does.',
    size: [[960, 520], [390, 606]], grid: true,
    nodes: {
      guest: { name: 'Guest app', kind: 'client', at: [72, 152], tall: [60, 40], about: 'Web and mobile. It keeps one idempotency key per booking attempt, so a double tap or a retry can never create two bookings.' },
      host: { name: 'Host app', kind: 'client', at: [72, 372], tall: [330, 40], about: 'Where hosts add homes, set prices and open or block nights.' },
      cdn: { name: 'CDN', kind: 'edgebox', at: [240, 72], tall: [195, 40], about: 'Serves photos and static files from a location near the guest. Photos are most of the bytes, so this takes most of the load off the origin.' },
      gateway: { name: 'API gateway', kind: 'edgebox', at: [240, 262], tall: [195, 126], about: 'Checks the login, applies rate limits and sends each request to the right service. It holds no business rules.' },
      user: { name: 'User', kind: 'service', at: [425, 72], tall: [60, 212], about: 'Accounts, profiles and trust checks for guests and hosts.' },
      listing: { name: 'Listing', kind: 'service', at: [425, 152], tall: [195, 212], about: 'Home details, house rules and photo references. Also serves the calendar a guest sees on the home page.' },
      search: { name: 'Search', kind: 'service', at: [425, 232], tall: [330, 212], about: 'Finds and ranks homes by place, dates, price and filters. It is allowed to be a few seconds behind.' },
      booking: { name: 'Booking', kind: 'service', at: [425, 312], tall: [195, 294], about: 'The only service that may change whether a night is free. Every rule against double booking lives here and in its database.' },
      payment: { name: 'Payment', kind: 'service', at: [425, 392], tall: [60, 294], about: 'Talks to the payment provider: authorise, capture, void and refund. Every call carries an idempotency key.' },
      photos: { name: 'Photo storage', kind: 'store', at: [872, 72], tall: [60, 386], about: 'Object storage for the original photos and the resized copies. The database keeps only the file key.' },
      es: { name: 'Elasticsearch', kind: 'store', at: [872, 152], tall: [330, 386], about: 'The search index: text, map area, price and a copy of which nights are open. It can always be rebuilt from the SQL database.' },
      redis: { name: 'Redis', kind: 'cache', at: [872, 232], tall: [330, 466], about: 'Short-lived copies of popular searches and home details. Losing it makes pages slower, never wrong.' },
      calendar: { name: 'Calendar copy', kind: 'store', at: [872, 312], tall: [60, 466], about: 'A fast read copy of open nights for the home page. Good enough to show, never used to decide a booking.' },
      sql: { name: 'SQL database', kind: 'store', at: [872, 392], tall: [195, 386], about: 'The one source of truth for bookings, nights and homes. Holding the nights and the booking in the same database is what lets one transaction protect both.' },
      kafka: { name: 'Kafka', kind: 'queue', at: [872, 472], tall: [195, 466], about: 'Carries events such as booking-created, booking-cancelled and listing-updated to everything that needs to know.' },
      workers: { name: 'Workers', kind: 'service', at: [650, 472], tall: [195, 556], about: 'Read events and update the copies: search index, calendar and cache. Each event can arrive twice, so every update is safe to repeat.' },
      notify: { name: 'Notifications', kind: 'service', at: [425, 472], tall: [60, 556], about: 'Email, SMS and app messages. It runs after the booking is saved, so a slow email provider never slows a booking.' },
    },
    edges: [
      { a: 'guest', b: 'cdn' }, { a: 'photos', b: 'cdn', lane: 20, quietTall: true }, { a: 'guest', b: 'gateway' }, { a: 'host', b: 'gateway' },
      ...['user', 'listing', 'search', 'booking', 'payment'].map(b => ({ a: 'gateway', b })).slice(0, 4),
      { a: 'listing', b: 'photos' }, { a: 'listing', b: 'redis', quiet: true }, { a: 'listing', b: 'calendar', quiet: true }, { a: 'listing', b: 'sql', quiet: true },
      { a: 'search', b: 'es' }, { a: 'search', b: 'redis' }, { a: 'booking', b: 'payment' }, { a: 'booking', b: 'sql' },
      { a: 'sql', b: 'kafka' }, { a: 'kafka', b: 'workers' }, { a: 'workers', b: 'notify' },
      { a: 'workers', b: 'es', quietTall: true }, { a: 'workers', b: 'redis', quietTall: true }, { a: 'workers', b: 'calendar' },
      { a: 'notify', b: 'guest', quiet: true }, { a: 'notify', b: 'host', quiet: true }, { a: 'host', b: 'photos', quiet: true },
    ],
  };

  const requests = [
    // Most searches were asked a moment ago, so they go from step 2 straight to step 5
    { name: 'Search for a home', often: 3, colour: 'wait', skip: [[2, 5, .6, 'found']], steps: [
      { title: 'The guest searches', say: 'Goa, 12 to 15 January, two guests. The phone sends the map area, dates and filters.', path: ['guest', 'gateway', 'search'], label: 'GET /search' },
      { title: 'Try the cache first', say: 'Popular searches repeat all day. If the same search was answered a minute ago, it comes straight back from Redis.', path: ['search', 'redis'], label: 'same search?', set: { redis: { note: 'not found' } } },
      { title: 'Ask the search index', say: 'Elasticsearch filters by map area, price and its own copy of open nights, then ranks what is left.', path: ['search', 'es'], label: 'filter and rank', set: { es: { tone: 'ok' } } },
      { title: 'Keep the answer for a minute', say: 'The result goes into Redis with a short expiry, so the next guest with the same search gets it faster.', path: ['es', 'search', 'redis'], label: '20 homes', set: { redis: { tone: 'ok', note: 'kept 60 s' } } },
      { title: 'Send back one page', say: 'Twenty homes and a cursor for the next page. No total count, because counting everything is slow and nobody needs the exact number.', path: ['search', 'gateway', 'guest'], label: '20 homes', set: { guest: { tone: 'ok' } } },
      { title: 'Photos take a different road', say: 'Images come from the CDN close to the guest. It goes back to photo storage only the first time it sees a photo.', path: ['photos', 'cdn', 'guest'], label: 'photos' },
    ] },
    { name: 'Book it', colour: 'blue', steps: [
      { title: 'The guest presses Reserve', say: 'The phone sends the home, the dates and an idempotency key it made up for this attempt.', path: ['guest', 'gateway', 'booking'], label: 'POST /bookings' },
      { title: 'Lock the nights and hold them', say: 'One short transaction locks the three night rows, checks all three are open, marks them held for 10 minutes and saves a pending booking.', path: ['booking', 'sql'], label: 'lock 3 nights', set: { sql: { tone: 'wait', note: 'held 10 min' } } },
      { title: 'Authorise the card', say: 'The transaction is already closed here. A bank can take seconds to answer, and a database lock should never wait for a bank.', path: ['booking', 'payment'], label: 'authorise', set: { payment: { tone: 'wait', note: 'asking bank' } } },
      { title: 'The bank says yes', say: 'The money is reserved on the card but not taken yet.', path: ['payment', 'booking'], label: 'approved', set: { payment: { tone: 'ok', note: 'approved' } } },
      { title: 'Confirm in one transaction', say: 'The booking becomes confirmed, the nights become booked, and a booking-created event is written to an outbox table. All three save together or not at all.', path: ['booking', 'sql'], label: 'confirm', set: { sql: { tone: 'ok', note: 'booked' } } },
      { title: 'Tell the guest', say: 'The app has been asking for the booking status and now sees "confirmed". Everything after this happens in the background.', path: ['booking', 'gateway', 'guest'], label: 'confirmed', set: { guest: { tone: 'ok' } } },
    ] },
    { name: 'After the booking', colour: 'violet', steps: [
      { title: 'The event leaves the outbox', say: 'A small relay reads the outbox table and publishes each row to Kafka. Because the row was saved with the booking, the event cannot be lost.', path: ['sql', 'kafka'], label: 'booking-created' },
      { title: 'Workers pick it up', say: 'Several groups of workers read the same event, each at its own speed.', path: ['kafka', 'workers'], label: 'booking-created' },
      { title: 'Guest and host get a message', say: 'If the email provider is slow, only this branch waits.', moves: [{ path: ['workers', 'notify', 'guest'], label: 'you are booked' }, { path: ['workers', 'notify', 'host'], label: 'new guest' }], set: { guest: { tone: 'ok' }, host: { tone: 'ok' } } },
      { title: 'The copies catch up', say: 'Those three nights leave the search index, the calendar copy and the cache.', moves: [{ path: ['workers', 'es'], label: 'close nights' }, { path: ['workers', 'calendar'] }, { path: ['workers', 'redis'] }], set: { es: { tone: 'ok' }, calendar: { tone: 'ok' }, redis: { tone: 'ok' } } },
      { title: 'A few seconds behind is fine', say: 'Until the copies catch up, someone may still see the home in search. They cannot book it, because booking always asks the SQL database.', path: ['booking', 'sql'], label: 'the real check', set: { sql: { tone: 'ok', note: 'truth' } } },
    ] },
    { name: 'Add a home', often: .6, colour: 'green', steps: [
      { title: 'The host fills in the form', say: 'Title, place, price and how many guests can stay.', path: ['host', 'gateway', 'listing'], label: 'POST /listings' },
      { title: 'Save a draft', say: 'The home is saved as a draft together with a listing-updated event.', path: ['listing', 'sql'], label: 'draft', set: { sql: { tone: 'ok' } } },
      { title: 'Give the host an upload link', say: 'The service returns a signed link that works for a few minutes and only for this file.', path: ['listing', 'gateway', 'host'], label: 'upload link' },
      { title: 'Photos go straight to storage', say: 'Large files skip the API completely, so uploads never use up the web servers.', path: ['host', 'photos'], label: 'photos', set: { photos: { tone: 'ok' } } },
      { title: 'The home becomes searchable', say: 'Once it is published, the event reaches the workers and they add the home to the index.', path: ['sql', 'kafka', 'workers', 'es'], label: 'listing-updated', set: { es: { tone: 'ok' } } },
    ] },
  ];

  const faults = [
    { name: 'Redis goes down', steps: [
      { title: 'The cache stops answering', say: 'Every search now misses. The call gives up after a few milliseconds instead of hanging.', path: ['search', 'redis'], label: 'timeout', tone: 'bad', set: { redis: { tone: 'down', note: 'down' } } },
      { title: 'Go to the index directly', say: 'Search still works, only slower. The risk is that Elasticsearch suddenly gets all the traffic.', path: ['search', 'es'], label: 'every search', set: { es: { tone: 'wait', note: 'busy' } } },
      { title: 'Protect the index', say: 'Identical searches that arrive together share one query, and the gateway slows the heaviest callers.', path: ['guest', 'gateway'], label: 'slow down', tone: 'wait', set: { gateway: { note: 'limits on' } } },
      { title: 'Booking does not notice', say: 'It never trusted the cache, so guests who found a home can still book it.', path: ['booking', 'sql'], label: 'book', set: { sql: { tone: 'ok' }, booking: { tone: 'ok' } } },
    ] },
    { name: 'The payment call times out', steps: [
      { title: 'Nights are held, payment is asked', say: 'So far this is a normal booking.', path: ['booking', 'payment'], label: 'authorise', set: { sql: { tone: 'wait', note: 'held 10 min' } } },
      { title: 'No answer comes back', say: 'The dangerous part: we do not know if the card was charged. Assuming "no" could charge twice. Assuming "yes" could give a free stay.', path: ['payment', 'booking'], label: 'timeout', tone: 'bad', set: { payment: { tone: 'bad', note: 'unknown' } } },
      { title: 'Ask again with the same key', say: 'The provider recognises the idempotency key and returns the first result instead of charging again.', path: ['booking', 'payment'], label: 'same key', set: { payment: { tone: 'ok', note: 'approved once' } } },
      { title: 'If it never answers, let go', say: 'When the hold runs out, the nights open again and a cleanup job voids any authorisation it finds later.', path: ['booking', 'sql'], label: 'release', tone: 'wait', set: { sql: { tone: '', note: 'open again' } } },
    ] },
    { name: 'Kafka goes down', steps: [
      { title: 'A booking is confirmed', say: 'Booking and event are saved together in SQL, so this step does not need Kafka at all.', path: ['booking', 'sql'], label: 'confirm', set: { sql: { tone: 'ok', note: 'booked' }, kafka: { tone: 'down', note: 'down' } } },
      { title: 'The event cannot leave yet', say: 'The relay fails and tries again later. The outbox row waits safely.', path: ['sql', 'kafka'], label: 'retry later', tone: 'bad', set: { sql: { note: '1 waiting' } } },
      { title: 'Copies are old for a while', say: 'Emails are late and booked nights stay visible in search. Annoying, but nobody can double book.', path: ['search', 'es'], label: 'old result', tone: 'wait', set: { es: { tone: 'wait', note: 'behind' } } },
      { title: 'Kafka returns and everything drains', say: 'The waiting events go out, in order for each home because the home is the Kafka key. Workers ignore any they have already handled.', path: ['sql', 'kafka', 'workers', 'es'], label: 'catching up', set: { kafka: { tone: 'ok', note: 'back' }, es: { tone: 'ok', note: '' }, sql: { note: '0 waiting' } } },
    ] },
    { name: 'Crash after payment', steps: [
      { title: 'The bank approves', say: 'The card is authorised and the booking is still pending.', path: ['payment', 'booking'], label: 'approved', set: { payment: { tone: 'ok', note: 'approved' }, sql: { tone: 'wait', note: 'pending' } } },
      { title: 'The server dies', say: 'It stops before it can write "confirmed". Money is reserved, but the booking is stuck at pending.', set: { booking: { tone: 'down', note: 'crashed' } } },
      { title: 'A cleanup job finds it', say: 'Every minute a job on a healthy server looks for pending bookings that are older than expected and asks Payment what really happened.', path: ['booking', 'payment'], label: 'what happened?', set: { booking: { tone: '', note: 'new server' } } },
      { title: 'Finish it or undo it', say: 'If the hold is still valid, confirm the booking. If the nights are gone, void the authorisation and tell the guest.', path: ['booking', 'sql'], label: 'confirm', set: { sql: { tone: 'ok', note: 'booked' } } },
    ] },
    { name: 'Search shows a taken home', steps: [
      { title: 'The index is a few seconds old', say: 'Someone booked these nights a moment ago and the index has not heard yet.', path: ['es', 'search', 'gateway', 'guest'], label: 'looks free', tone: 'wait', set: { es: { tone: 'wait', note: '4 s behind' } } },
      { title: 'The guest tries to book', say: 'The request goes to Booking, which never reads the index.', path: ['guest', 'gateway', 'booking'], label: 'POST /bookings' },
      { title: 'SQL has the real answer', say: 'The rows say booked, so the transaction stops here.', path: ['booking', 'sql'], label: 'open?', set: { sql: { tone: 'bad', note: 'taken' } } },
      { title: 'Say no kindly', say: 'A 409 comes back, and the app offers similar homes for the same dates instead of a dead end.', path: ['booking', 'gateway', 'guest'], label: '409 taken', tone: 'bad' },
    ] },
  ];

  // ---------- Two guests, one home ----------
  const NIGHT = { open: ['var(--raised)', 'var(--edge)', 'var(--ink)', 'open'], held: ['var(--wait-soft)', 'var(--wait)', 'var(--ink)', 'held'], booked: ['var(--ok-soft)', 'var(--ok)', 'var(--ink)', 'booked'], double: ['var(--bad-soft)', 'var(--bad)', 'var(--ink)', 'sold twice'] };
  const calendar = (s, tall) => {
    const [w, h] = tall ? [366, 258] : [440, 286], [fill, line, ink, word] = NIGHT[s.nights], cw = (w - 48) / 3, ch = tall ? 70 : 92, top = -h / 2 + 46;
    const cell = (d, i) => { const x = -w / 2 + 16 + i * (cw + 8); return `<rect x="${x}" y="${top}" width="${cw}" height="${ch}" rx="10" fill="${fill}" stroke="${line}" stroke-width="2"/><text x="${x + cw / 2}" y="${top + ch * .5}" font-size="${tall ? 26 : 34}" style="fill:${ink}">${d}</text><text x="${x + cw / 2}" y="${top + ch * .82}" font-size="13" style="fill:${ink}">${word}</text>`; };
    const y = top + ch + 12, lock = s.lock ? `<rect x="${-w / 2 + 16}" y="${y}" width="${w - 32}" height="30" rx="15" fill="var(--sun)"/><g transform="translate(${-w / 2 + 38} ${y + 15})" fill="none" stroke="#1c2447" stroke-width="2.4"><rect x="-7" y="-2" width="14" height="10" rx="2" fill="#1c2447"/><path d="M-4 -2V-5A4 4 0 0 1 4 -5V-2"/></g><text x="8" y="${y + 20}" font-size="14" style="fill:#1c2447">${s.lock}</text>` : s.info ? `<text x="0" y="${y + 20}" font-size="14" style="fill:var(--mute)">${s.info}</text>` : '';
    const ry = y + 44, row = (r, i) => `<rect x="${-w / 2 + 16}" y="${ry + i * 38}" width="${w - 32}" height="32" rx="8" fill="${r ? (r[2] ? 'var(--bad-soft)' : 'var(--ok-soft)') : 'none'}" stroke="${r ? 'none' : 'var(--edge)'}" stroke-dasharray="${r ? '' : '5 5'}"/>` + (r ? `<text x="${-w / 2 + 30}" y="${ry + i * 38 + 21}" font-size="14" style="text-anchor:start">${r[0]}</text><text x="${w / 2 - 30}" y="${ry + i * 38 + 21}" font-size="14" style="text-anchor:end">${r[1]}</text>` : '');
    return `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="18" fill="var(--panel)" stroke="var(--wait)" stroke-width="1.8"/><text x="0" y="${-h / 2 + 29}" font-size="15">Goa home, nights of January</text>${[12, 13, 14].map(cell).join('')}${lock}${[0, 1].map(i => row(s.rows[i], i)).join('')}`;
  };
  const race = {
    label: 'Two guests booking the same three nights at the same moment',
    size: [[960, 392], [390, 484]],
    nodes: {
      asha: { name: 'Asha', kind: 'client', at: [80, 106], tall: [92, 34] },
      ben: { name: 'Ben', kind: 'client', at: [80, 286], tall: [298, 34] },
      s1: { name: 'Booking server 1', kind: 'service', at: [300, 106], tall: [92, 126], size: [[146, 50], [130, 42]] },
      s2: { name: 'Booking server 2', kind: 'service', at: [300, 286], tall: [298, 126], size: [[146, 50], [130, 42]] },
      db: { name: 'SQL database', at: [712, 196], tall: [195, 338], size: [[440, 286], [366, 258]], start: { nights: 'open', rows: [] }, draw: calendar },
    },
    edges: [{ a: 'asha', b: 's1' }, { a: 'ben', b: 's2' }, { a: 's1', b: 'db', port: -90, portTall: -103 }, { a: 's2', b: 'db', port: 90, portTall: 103 }],
    flows: [
      { name: 'No protection', steps: [
        { title: 'Both press Reserve', say: 'Same home, same nights, same second. The load balancer sends them to different servers.', moves: [{ path: ['asha', 's1'], label: 'book' }, { path: ['ben', 's2'], label: 'book' }] },
        { title: 'Both check the nights', say: 'Each server reads the calendar before the other has written anything.', moves: [{ path: ['s1', 'db'], label: 'open?' }, { path: ['s2', 'db'], label: 'open?' }] },
        { title: 'Both are told yes', say: 'The answer is true for both of them, and it is already out of date.', moves: [{ path: ['db', 's1'], label: 'yes' }, { path: ['db', 's2'], label: 'yes' }], set: { s1: { note: 'looks open' }, s2: { note: 'looks open' } } },
        { title: 'Asha is saved', say: 'Server 1 writes her booking.', path: ['s1', 'db'], label: 'insert', set: { db: { nights: 'booked', rows: [['Asha', 'confirmed']] } } },
        { title: 'Ben is saved too', say: 'Nothing stops server 2. One home, two families at the door. Checking first and writing later leaves a gap, and the gap is the bug.', path: ['s2', 'db'], label: 'insert', tone: 'bad', set: { db: { nights: 'double', rows: [['Asha', 'confirmed'], ['Ben', 'confirmed', 1]] } } },
      ], code: { title: 'The bug', text: `-- read and write are two separate moments
SELECT status FROM availability_slot WHERE ...;   -- both see 'open'
INSERT INTO booking ...;                          -- both succeed` } },
      { name: 'Lock the rows (our pick)', steps: [
        { title: 'Both press Reserve', say: 'Same start: two servers, one home.', moves: [{ path: ['asha', 's1'], label: 'book' }, { path: ['ben', 's2'], label: 'book' }] },
        { title: 'Asha gets the lock', say: 'Her request reaches the database first and locks the three night rows.', path: ['s1', 'db'], label: 'FOR UPDATE', set: { db: { lock: 'Locked by Asha' } } },
        { title: 'Ben has to wait', say: 'His request asks for the same rows. The database makes it queue for a few milliseconds.', path: ['s2', 'db'], label: 'FOR UPDATE', tone: 'wait', set: { s2: { tone: 'wait', note: 'waiting' } } },
        { title: 'Asha holds the nights', say: 'All three are open, so they become held for 10 minutes and her booking is saved. The commit releases the lock.', path: ['s1', 'db'], label: 'hold + commit', set: { db: { nights: 'held', lock: null, info: 'held for 10 minutes', rows: [['Asha', 'pending payment']] }, s1: { tone: 'ok' } } },
        { title: 'Ben reads the new truth', say: 'His lock is granted now, but the rows say held. His transaction rolls back and changes nothing.', path: ['db', 's2'], label: 'held', tone: 'bad', set: { s2: { tone: 'bad', note: 'roll back' } } },
        { title: 'One yes, one kind no', say: 'Asha goes on to pay. Ben gets a 409 and three similar homes for the same dates.', moves: [{ path: ['s1', 'asha'], label: 'pay now' }, { path: ['s2', 'ben'], label: '409 taken', tone: 'bad' }], set: { asha: { tone: 'ok' }, ben: { tone: 'bad' } } },
      ], code: { title: 'One short transaction (PostgreSQL)', text: `BEGIN;
SELECT stay_date, status, held_until
  FROM availability_slot
 WHERE listing_id = :listing
   AND stay_date >= :check_in AND stay_date < :check_out
 ORDER BY stay_date          -- same order every time, so no deadlocks
   FOR UPDATE;               -- the second guest waits here

-- the app checks: one row per night, each open or with an expired hold.
-- if not: ROLLBACK and return 409

INSERT INTO booking (booking_id, listing_id, guest_user_id, check_in, check_out,
                     status, total_minor, currency, idempotency_key)
VALUES (:booking, :listing, :guest, :check_in, :check_out,
        'pending', :total, :currency, :key);
UPDATE availability_slot
   SET status = 'held', booking_id = :booking,
       held_until = now() + interval '10 minutes'
 WHERE listing_id = :listing
   AND stay_date >= :check_in AND stay_date < :check_out;
COMMIT;` } },
      { name: 'Check a version', steps: [
        { title: 'Both read version 7', say: 'Nobody locks anything. Each server remembers the version number it saw.', moves: [{ path: ['db', 's1'], label: 'open, v7' }, { path: ['db', 's2'], label: 'open, v7' }], set: { s1: { note: 'saw v7' }, s2: { note: 'saw v7' }, db: { info: 'version 7' } } },
        { title: 'Asha writes first', say: 'Her update says "only if it is still version 7". It is, so it works and the version becomes 8.', path: ['s1', 'db'], label: 'if v7', set: { db: { nights: 'held', info: 'version 8', rows: [['Asha', 'pending payment']] }, s1: { tone: 'ok' } } },
        { title: 'Ben updates nothing', say: 'His update also asks for version 7. No row matches, so the database reports 0 rows changed.', path: ['s2', 'db'], label: 'if v7', tone: 'bad', set: { s2: { tone: 'bad', note: '0 rows' } } },
        { title: 'Ben is told no', say: 'It works well when clashes are rare. For a very popular home, many guests do the work and then fail.', path: ['s2', 'ben'], label: '409 taken', tone: 'bad', set: { asha: { tone: 'ok' }, ben: { tone: 'bad' } } },
      ], code: { title: 'Compare and update', text: `UPDATE listing_calendar
   SET version = version + 1
 WHERE listing_id = :listing AND version = 7;
-- 1 row changed: carry on and hold the nights in this transaction
-- 0 rows changed: someone was faster, read again or return 409` } },
      { name: 'Let a unique key decide', steps: [
        { title: 'Both try to insert', say: 'Every booked night is its own row, and the pair of home and date must be unique.', moves: [{ path: ['s1', 'db'], label: 'insert nights' }, { path: ['s2', 'db'], label: 'insert nights' }], set: { db: { info: 'unique: home + date' } } },
        { title: 'The first insert wins', say: 'Asha now owns the rows for the 12th, 13th and 14th.', path: ['db', 's1'], label: 'saved', set: { db: { nights: 'held', rows: [['Asha', 'pending payment']] }, s1: { tone: 'ok' } } },
        { title: 'The second one breaks the rule', say: 'The database refuses a duplicate even if the application code has a bug. That makes it a great safety net.', path: ['db', 's2'], label: 'duplicate', tone: 'bad', set: { s2: { tone: 'bad', note: 'refused' }, asha: { tone: 'ok' } } },
      ], code: { title: 'The rule lives in the table', text: `CREATE TABLE booked_night (
  listing_id  text NOT NULL,
  stay_date   date NOT NULL,
  booking_id  text NOT NULL,
  PRIMARY KEY (listing_id, stay_date)   -- one home, one night, one booking
);
-- cancelling or an expired hold deletes these rows` } },
    ],
  };

  // ---------- Life of a booking ----------
  const state = (name, at, tall) => ({ name, at, tall, kind: 'state', size: [[150, 52], [112, 44]] });
  const life = {
    label: 'States of a booking',
    size: [[960, 300], [390, 400]],
    nodes: { pending: state('Pending', [140, 150], [195, 50]), confirmed: state('Confirmed', [480, 150], [195, 200]), completed: state('Completed', [820, 60], [120, 350]), declined: state('Declined', [480, 50], [62, 200]), expired: state('Expired', [480, 250], [328, 200]), cancelled: state('Cancelled', [820, 240], [280, 350]) },
    edges: [{ a: 'pending', b: 'confirmed' }, { a: 'pending', b: 'declined' }, { a: 'pending', b: 'expired' }, { a: 'confirmed', b: 'completed' }, { a: 'confirmed', b: 'cancelled' }],
    flows: [
      { name: 'A normal stay', steps: [
        { title: 'Pending', say: 'The nights are held for 10 minutes while the guest pays.', set: { pending: { tone: 'wait' } } },
        { title: 'Confirmed', say: 'Payment is authorised, so the nights become booked and the event goes out.', path: ['pending', 'confirmed'], label: 'paid', set: { pending: { tone: '' }, confirmed: { tone: 'ok' } } },
        { title: 'Completed', say: 'After check-out the host is paid and reviews open.', path: ['confirmed', 'completed'], label: 'checked out', set: { confirmed: { tone: '' }, completed: { tone: 'ok' } } },
      ] },
      { name: 'Card declined', steps: [
        { title: 'Pending', say: 'The nights are held.', set: { pending: { tone: 'wait' } } },
        { title: 'Declined', say: 'The hold is released at once, so another guest can book.', path: ['pending', 'declined'], label: 'bank said no', tone: 'bad', set: { pending: { tone: '' }, declined: { tone: 'bad' } } },
      ] },
      { name: 'Guest walks away', steps: [
        { title: 'Pending', say: 'The guest closes the app on the payment screen.', set: { pending: { tone: 'wait' } } },
        { title: 'Expired', say: 'Ten minutes pass. The next booking may take the nights as soon as held_until is in the past, even before the cleanup job runs.', path: ['pending', 'expired'], label: '10 minutes', tone: 'wait', set: { pending: { tone: '' }, expired: { tone: 'wait' } } },
      ] },
      { name: 'Plans change', steps: [
        { title: 'Confirmed', say: 'The booking is paid and the nights are taken.', path: ['pending', 'confirmed'], label: 'paid', set: { confirmed: { tone: 'ok' } } },
        { title: 'Cancelled', say: 'One transaction cancels the booking and opens the nights. The refund follows the policy and runs in the background.', path: ['confirmed', 'cancelled'], label: 'cancel', tone: 'bad', set: { confirmed: { tone: '' }, cancelled: { tone: 'bad' } } },
      ] },
    ],
  };

  const short = n => n >= 1e12 ? +(n / 1e12).toFixed(1) + ' trillion' : n >= 1e9 ? +(n / 1e9).toFixed(1) + ' billion' : n >= 1e6 ? +(n / 1e6).toFixed(1) + ' million' : n >= 1e4 ? Math.round(n / 1e3) + ',000' : n >= 10 ? Math.round(n).toLocaleString('en-US') : String(+n.toFixed(1));
  const size = b => b >= 1e15 ? +(b / 1e15).toFixed(1) + ' PB' : b >= 1e12 ? +(b / 1e12).toFixed(1) + ' TB' : Math.round(b / 1e9) + ' GB';

  lesson({
    id: 'airbnb', title: 'Airbnb', line: 'Two guests, one home, the same nights. Only one booking may win.',
    idea: 'Search may be a few seconds old. A booking must be right the first time.',
    foot: 'A study design with example numbers. Not affiliated with Airbnb, and not a description of its real systems.',
    how: [
      ['Start with one server and one SQL database', 'Tables for homes, users, nights and bookings. Search with a WHERE on place and dates. For a few thousand homes this is a real product, and you should say so.'],
      ['Photos slow everything down', 'They are most of the bytes. Move them to object storage, put a CDN in front, and let hosts upload with signed links.'],
      ['Search outgrows SQL', 'Map area, dates, price, filters and ranking in one query is too much. Copy homes into a search index and accept that it runs a few seconds behind.'],
      ['Two people want the same night', 'One row for each home and night with a unique key. A short transaction locks the nights and holds them for 10 minutes. This part must never use a copy.'],
      ['Paying takes time', 'Never keep a database lock while the bank thinks. Hold the nights, ask the bank, then confirm in a second short transaction.'],
      ['Everybody else has to know', 'An outbox row is saved with the booking and goes to Kafka. Workers update the search index, the calendar copy and the cache, and send the messages.'],
    ],
    oops: [
      ['Checking free nights in the search index', 'It can be seconds old. Show with the index, but decide with the SQL database.'],
      ['One big transaction with the card payment inside', 'The rows stay locked for seconds. Use a hold with an end time and two short transactions.'],
      ['Saving a booking only as start and end date', 'Then no unique key can stop two that overlap. One row per night can, or an exclusion rule in Postgres.'],
    ],
    words: [
      ['Double booking', 'Two people get the same nights. The one thing this system must never allow.'],
      ['Reservation with expiry', 'The nights are kept for some minutes while the guest pays.'],
      ['Unique constraint', 'A rule in the database: a row for one home and one night can exist only once.'],
      ['Search index', 'A copy of the data made for searching. It may be a little behind the truth.'],
    ],
    quiz: [
      ['Search shows a home as free, but it was booked 2 seconds ago. Is that a bug?', ['No, booking checks the real database', 'Yes, search must always be exact', 'Yes, the cache is broken'], 'The copy may be late. The decision never uses the copy.'],
      ['What stops two guests from booking the same night?', ['One row per home and night, changed in a transaction', 'A fast search index', 'The CDN'], 'Only one of the two transactions can change the row from open to held.'],
      ['The guest closes the app while paying. What happens to the nights?', ['The hold ends after 10 minutes and they are free again', 'They stay blocked for ever', 'They are sold'], 'A hold has an end time, so nothing has to be cleaned up by hand.'],
    ],
    remember: ['Search may be late, booking must be exact.', 'Hold, pay, confirm: two short transactions.', 'One row per night makes double booking impossible.'],
    board: {
      load: 'About 9,000 searches a second at the busiest time, but only 30 bookings. So one exact database is enough for booking.',
      map: [
        'guest gate search redis es',
        'note1 gate listing caldb es',
        'host cdn photos note2 updater',
        'note3 book sql sql kafka',
        'pay book clean outbox mail',
      ],
      zones: { 'Search, a few seconds old': ['green', 'search redis es listing caldb'], 'Booking, always exact': ['rose', 'book sql clean outbox'] },
      boxes: {
        guest: ['client:Guest app', 'Web and phone', 'Searches a lot, books rarely'], host: ['client:Host app', 'Web and phone', 'Adds homes, opens nights'], gate: ['edge:API gateway', 'Login, limits, routing', 'Search and booking go to different services, so a busy search never slows a booking.'],
        search: ['service:Search service', 'Place, dates, price', 'Results are a suggestion, not a promise'], redis: ['cache:Hot searches', 'Redis, one minute', 'Same filters, same answer'], es: ['store:Search index', 'Elasticsearch', 'A copy of all homes, for text, map and filters together. Can be built again from SQL.'],
        listing: ['service:Listing service', 'Homes, prices, photos', 'Changes are rare'], caldb: ['store:Calendar copy', 'Open nights by home', 'So browsing never reads the booking rows'], cdn: ['edge:CDN', 'Photos', 'Close to the guest'], photos: ['store:Photo storage', 'Object storage', 'Uploaded directly by the host'],
        book: ['service:Booking service', 'Every night or none', 'Locks one row for each night, always in the order of dates. Then it holds the nights for 10 minutes.'], sql: ['store:Booking data', 'PostgreSQL, one main copy and a standby', 'One row for each home and night: open, held or booked. A unique key is the safety net.'],
        pay: ['client:Card company', 'Outside', 'Gets the booking id as its key'], clean: ['service:Hold cleaner', 'Every minute', 'Opens nights nobody paid for'], outbox: ['store:Outbox', 'Same transaction', 'A booking always has its event'],
        kafka: ['queue:Events', 'Kafka, by home', 'booked, cancelled, changed'], updater: ['service:Copy updater', 'Seconds behind', 'Index and calendar copy'], mail: ['service:Messages', 'Email, SMS, app', 'May be a minute late'],
      },
      notes: { note1: ['Two speeds', 'Search reads fast copies. Booking reads the truth.'], note2: ['Just taken?', 'The index can be behind. The booking says no kindly and shows other homes.'], note3: ['Bank is silent?', 'Ask again with the same key. No answer after 10 minutes: open the nights.'] },
      lines: ['~guest>gate=search', '~gate>search=GET /search', '~search>redis=first here', '~redis>es=if missing', '~gate>listing=one home', '~listing>caldb=open nights', 'host>gate=add a home', '~cdn>photos=if missing', 'gate>book=POST /bookings', 'book>sql=lock nights', 'book>pay=authorise', 'clean>sql=end of hold', '.sql>outbox=same time', '.outbox>kafka=booked', '.kafka>updater=booked', '.updater>es=not open', '.updater>caldb=closed', '.kafka>mail=booked'],
      draw: [
        ['Search', 'Searching happens 320 times more often than booking. So it reads from copies: an index, a calendar copy and a cache.', 'guest gate search redis es listing caldb note1'],
        ['Homes and photos', 'Hosts add homes. Photos go straight to storage and come back through the CDN.', 'host cdn photos'],
        ['Book', 'This must be exact. One SQL transaction locks a row for each night and holds the nights for 10 minutes.', 'book sql pay note3'],
        ['Tell the others', 'The event is saved in the same transaction. Then the index, the calendar copy and the emails follow.', 'outbox kafka updater mail note2'],
        ['Clean up', 'If nobody pays, a job opens the nights again.', 'clean'],
      ],
    },
    pushback: [
      ['Bookings grow 10 times. What do you shard by?', 'By home id. All nights of one home then live on one shard, so a booking locks rows in one place and never needs a transaction across shards. A page that lists all bookings of one guest reads from a copy built from events.'],
      ['How do you move from one booking database to shards without downtime?', 'Copy existing homes to the new shards, write new bookings to both, and compare. Then move homes a few at a time, each with a short write pause for that home only. Keep the old database as the way back until the counts match for a week.'],
      ['Hosts also list on other sites and get double booked. What do you do?', 'Other sites share calendars as files that are polled, so there is always a gap. Poll busy homes more often, block nights at once when our own booking is made, and when a clash still happens, have a clear rule and pay for the guest to stay elsewhere. Count how often it happens per 10,000 bookings.'],
      ['Which team owns which part?', 'Search owns the index and may be a few seconds behind. Booking owns the night rows and is the only one that says yes. Payments owns money. They talk through events and one booking API, so each team can release on its own day.'],
    ],
    tabs: [
      { id: 'overview', name: 'Overview', blocks: [
        { type: 'hero', src: '../../content/design/airbnb.svg', alt: 'Two travellers want the same home for the same three nights. One gets the nights and walks in. The other is offered the home next door.' },
        { type: 'facts', items: [['Never twice', 'Two guests must not get the same night'], ['Two speeds', 'Search reads fast copies, booking reads the truth'], ['About 320 to 1', 'Searches for every booking, with the example numbers'], ['10 minutes', 'How long nights are held while the guest pays']] },
        { type: 'contents', title: 'What is in each tab' },
      ] },
      { id: 'scope', name: 'Scope', line: 'What we build, what we leave out, and how big it gets', blocks: [
        { type: 'cards', title: 'What we are building', items: [
          { tag: 'Guest', title: 'Find a home', text: 'Search by place, dates, guests, price and amenities.' },
          { tag: 'Guest', title: 'Book and pay', text: 'Reserve nights, pay, see the booking, cancel it.' },
          { tag: 'Host', title: 'List a home', text: 'Add details and photos, set prices, open and block nights.' },
          { tag: 'Both', title: 'Stay informed', text: 'Email, SMS and app messages when a booking changes.' },
          { tag: 'Left out', title: 'Say it early', text: 'Reviews, chat, host payouts, pricing advice and fraud checks. Name them, then move on.' },
        ] },
        { type: 'table', title: 'What "good" means here', head: ['Quality', 'Target', 'Why'], rows: [
          ['Booking correctness', 'Zero double bookings', 'A wrong "yes" ruins a holiday. A slow "yes" does not.'],
          ['Search speed', 'Under 300 ms for 95% of searches', 'Guests change filters again and again.'],
          ['Search freshness', 'A few seconds behind is fine', 'The booking step checks the truth anyway.'],
          ['Availability', 'Search 99.99%, booking 99.95%', 'If booking must choose, it prefers an error over a wrong answer.'],
          ['Durability', 'Never lose a confirmed booking', 'Copy to another zone before saying "confirmed".'],
        ] },
        { type: 'calc', title: 'How big is it?', lead: 'Move the sliders. The starting values are assumptions for practice, not Airbnb figures. The gold dot is one booking and every other dot is a search.', inputs: [
          { id: 'users', name: 'People using it per day', min: 1, max: 100, step: 1, value: 20, show: v => v + ' million' },
          { id: 'searches', name: 'Searches per person', min: 1, max: 30, step: 1, value: 8, show: v => String(v) },
          { id: 'book', name: 'People who book that day', min: .5, max: 10, step: .5, value: 2.5, show: v => v + '%' },
          { id: 'homes', name: 'Homes listed', min: 1, max: 20, step: 1, value: 8, show: v => v + ' million' },
          { id: 'peak', name: 'Busiest hour compared to average', min: 1, max: 10, step: 1, value: 5, show: v => v + 'x' },
        ], work: v => {
          const s = v.users * 1e6 * v.searches, b = v.users * 1e6 * v.book / 100, ratio = Math.round(s / b), nights = v.homes * 1e6 * 365;
          return { ratio, caption: `${ratio.toLocaleString('en-US')} searches for every booking${ratio > 599 ? ' (599 shown)' : ''}. That gap is why the two paths are built differently.`, facts: [
            [short(s / 86400 * v.peak) + ' / s', 'searches at the busiest time: needs an index and a cache'],
            [short(b / 86400 * v.peak) + ' / s', 'bookings at the busiest time: SQL can handle this with row locks'],
            [short(nights), `night rows for one year, about ${size(nights * 100)} at 100 bytes each`],
            [size(v.homes * 1e6 * 20 * 2e6), 'of photos at 20 per home and 2 MB each: object storage and a CDN'],
          ] };
        } },
      ] },
      { id: 'architecture', name: 'Architecture', line: 'Watch a search, a booking and a new home move through the system', blocks: [
        { type: 'stage', traffic: true, title: 'Follow a request', lead: 'Requests keep coming, all at once. Pick one kind to follow it, or press a box to read what it does and why it is there.', ...system, flows: requests },
        { type: 'cards', title: 'Four ideas hold it together', items: [
          { title: 'One truth, many copies', text: 'SQL decides who has the night. The index, the calendar copy and the cache only help guests browse.' },
          { title: 'Save first, tell others later', text: 'The booking commits on its own. Emails and index updates follow through Kafka.' },
          { title: 'The outbox', text: 'The event is saved in the same transaction as the booking, so there is never one without the other.' },
          { title: 'Safe to repeat', text: 'Networks retry. Idempotency keys make the second attempt return the first result.' },
        ] },
      ] },
      { id: 'race', name: 'Double booking', line: 'Two guests, the same nights, and four ways to handle it', blocks: [
        { type: 'stage', title: 'Two guests press Reserve together', lead: 'Start with the bug, then see how each fix changes the ending.', ...race },
        { type: 'table', title: 'Which one to pick', pick: 0, head: ['Option', 'Good at', 'Costs you', 'Use it when'], rows: [
          ['Lock the rows', 'Simple to reason about, the loser fails early', 'Short waits on very popular homes', 'Your default for a booking'],
          ['Check a version', 'No waiting at all', 'Work is wasted when guests clash', 'Clashes are rare, such as a host editing prices'],
          ['Unique key', 'Correct even when the code is wrong', 'Holds and expiry need extra care', 'As a safety net under either of the others'],
          ['Lock in Redis', 'Fast, and works across databases', 'A lock can expire while you still work', 'To reduce load, never as the only guard'],
        ] },
      ] },
      { id: 'apis', name: 'APIs', line: 'Every endpoint with its request, response and rules', blocks: [
        { type: 'api', title: 'The contract', lead: 'Pick an endpoint to see what it asks for, what it returns and which parts it touches. Money is always in minor units, so 1200000 means 12,000.00 rupees.', first: 3, items: [
          { verb: 'GET', path: '/v1/search/listings', title: 'Search homes', why: 'The busiest endpoint. Everything about it is built to be cached.', via: ['Gateway', 'Search', 'Redis', 'Elasticsearch'], ask: `GET /api/v1/search/listings
  ?place=goa&check_in=2027-01-12
  &check_out=2027-01-15&guests=2
  &max_price=500000&limit=20`, get: `200 OK
{
  "items": [
    { "listing_id": "lst_88",
      "title": "House near the beach",
      "nightly_minor": 400000,
      "currency": "INR" }
  ],
  "next_cursor": "eyJzIjo0Mn0"
}`, rules: ['Cursor pages, not page numbers, so results do not jump when homes are added.', 'Cached for about a minute. The key is the filters in a fixed order.', 'Results are a suggestion. Only a booking request can promise the nights.'] },
          { verb: 'GET', path: '/v1/listings/:listingId', title: 'Open one home', why: 'Details that change rarely, so they cache well.', via: ['Gateway', 'Listing', 'Redis', 'SQL'], ask: `GET /api/v1/listings/lst_88
If-None-Match: "v31"`, get: `200 OK
ETag: "v32"
{
  "listing_id": "lst_88",
  "title": "House near the beach",
  "max_guests": 4,
  "photos": [
    "https://cdn.example.com/p/1.webp"
  ]
}`, rules: ['Returns 304 when the phone already has the newest version.', 'Photo links point to the CDN, never to this API.', 'A home that is not published returns 404 to everyone but its host.'] },
          { verb: 'GET', path: '/v1/listings/:listingId/availability', title: 'See the calendar', why: 'Reads the fast calendar copy, so browsing never touches the booking tables.', via: ['Gateway', 'Listing', 'Calendar copy'], ask: `GET /api/v1/listings/lst_88/availability
  ?from=2027-01-01&to=2027-02-01`, get: `200 OK
{
  "as_of": "2026-12-28T10:15:04Z",
  "nights": [
    { "date": "2027-01-12",
      "open": true,
      "price_minor": 400000 }
  ]
}`, rules: ['Includes as_of, so the app knows how old the answer is.', 'Limited to a few months for each call.', 'Dates belong to the home and have no time zone.'] },
          { verb: 'POST', path: '/v1/bookings', title: 'Reserve the nights', why: 'The most important endpoint in the system. It either holds every night or none of them.', via: ['Gateway', 'Booking', 'SQL', 'Payment'], ask: `POST /api/v1/bookings
Idempotency-Key: 5f0c-91ab
{
  "listing_id": "lst_88",
  "check_in": "2027-01-12",
  "check_out": "2027-01-15",
  "guests": 2,
  "expected_total_minor": 1200000,
  "currency": "INR",
  "payment_token": "tok_test"
}`, get: `202 Accepted
{
  "booking_id": "bkg_501",
  "status": "pending",
  "hold_expires_at":
    "2026-12-28T10:25:04Z"
}

409 Conflict
{ "error": "nights_unavailable" }`, rules: ['Same key and same body: return the first booking again. Same key and a different body: 422.', 'The server works out the price. If it differs from expected_total_minor, return 409 so the guest can agree to the new price.', 'Check-out day is not a booked night, so another guest can arrive that day.', 'The card itself never reaches this API, only a token from the payment provider.'] },
          { verb: 'GET', path: '/v1/bookings/:bookingId', title: 'Check a booking', why: 'The app asks this while the payment is being confirmed.', via: ['Gateway', 'Booking', 'SQL'], ask: `GET /api/v1/bookings/bkg_501`, get: `200 OK
{
  "booking_id": "bkg_501",
  "status": "confirmed",
  "check_in": "2027-01-12",
  "check_out": "2027-01-15",
  "total_minor": 1200000,
  "currency": "INR"
}`, rules: ['Only the guest and the host of this booking may read it. Everyone else gets 404.', 'Reads the main database, not a copy, so a guest always sees their own booking.'] },
          { verb: 'POST', path: '/v1/bookings/:bookingId/cancel', title: 'Cancel a booking', why: 'Opens the nights again at once and refunds in the background.', via: ['Gateway', 'Booking', 'SQL', 'Kafka'], ask: `POST /api/v1/bookings/bkg_501/cancel
Idempotency-Key: 77de-02c4
{ "reason": "plans_changed" }`, get: `200 OK
{
  "status": "cancelled",
  "refund": {
    "amount_minor": 1200000,
    "status": "processing"
  }
}`, rules: ['Calling it twice gives the same answer and only one refund.', 'The refund amount comes from the policy saved with the booking, not the policy of today.'] },
          { verb: 'POST', path: '/v1/payments/authorize', title: 'Authorise a payment', why: 'Internal. The Booking service calls it, never the phone.', via: ['Booking', 'Payment', 'Provider'], ask: `POST /api/v1/payments/authorize
Idempotency-Key: bkg_501:authorize
{
  "booking_id": "bkg_501",
  "amount_minor": 1200000,
  "currency": "INR",
  "payment_token": "tok_test"
}`, get: `200 OK
{
  "payment_id": "pay_310",
  "status": "authorized"
}`, rules: ['The key comes from the booking, so a retry after a crash uses the same one.', 'A timeout means "unknown", not "failed". Ask again with the same key.'] },
          { verb: 'POST', path: '/v1/listings', title: 'Add a home', why: 'Creates a draft and hands back links for the photos.', via: ['Gateway', 'Listing', 'SQL', 'Kafka'], ask: `POST /api/v1/listings
Idempotency-Key: 19aa-7730
{
  "title": "House near the beach",
  "city": "Goa",
  "max_guests": 4,
  "photo_count": 2
}`, get: `201 Created
{
  "listing_id": "lst_88",
  "status": "draft",
  "upload_urls": [
    "https://uploads.example.com/a",
    "https://uploads.example.com/b"
  ]
}`, rules: ['Upload links expire after a few minutes.', 'The home appears in search a few seconds after it is published.'] },
        ] },
      ] },
      { id: 'data', name: 'Data', line: 'Tables, stores and the life of a booking', blocks: [
        { type: 'schema', title: 'The tables', lead: 'Press an underlined name to jump to the table it points to.', tables: [
          { name: 'user_account', cols: [['user_id', 'text', 'PK'], ['role', 'text'], ['name', 'text'], ['email', 'text'], ['created_at', 'time']] },
          { name: 'listing', cols: [['listing_id', 'text', 'PK'], ['host_user_id', 'text', 'user_account'], ['title', 'text'], ['city', 'text'], ['max_guests', 'number'], ['status', 'text']] },
          { name: 'availability_slot', cols: [['listing_id', 'text', 'PK'], ['stay_date', 'date', 'PK'], ['status', 'open, held, booked'], ['booking_id', 'text', 'booking'], ['held_until', 'time'], ['nightly_minor', 'number']], note: 'One row for each home and night. This is the row that gets locked.' },
          { name: 'booking', cols: [['booking_id', 'text', 'PK'], ['listing_id', 'text', 'listing'], ['guest_user_id', 'text', 'user_account'], ['check_in', 'date'], ['check_out', 'date'], ['status', 'text'], ['total_minor', 'number'], ['currency', 'text'], ['idempotency_key', 'unique per guest']] },
          { name: 'payment', cols: [['payment_id', 'text', 'PK'], ['booking_id', 'text', 'booking'], ['amount_minor', 'number'], ['payment_status', 'text'], ['created_at', 'time']] },
          { name: 'outbox', cols: [['event_id', 'text', 'PK'], ['event_type', 'text'], ['booking_id', 'text', 'booking'], ['body', 'json'], ['published_at', 'time']], note: 'Saved with the booking, sent to Kafka afterwards.' },
        ] },
        { type: 'stage', title: 'The life of a booking', lead: 'Only these moves are allowed. Each one is a single update that also checks the current state.', ...life },
        { type: 'table', title: 'Why five stores', head: ['Store', 'Holds', 'Why this one', 'If you lost it'], rows: [
          ['SQL', 'Bookings, nights, homes, payments', 'Transactions across several rows', 'Real damage: keep copies in other zones and test the backups'],
          ['Elasticsearch', 'Searchable copy of homes', 'Text, map and filters together', 'Rebuild it from SQL'],
          ['Calendar copy', 'Open nights by home', 'Fast reads by key', 'Rebuild it from SQL'],
          ['Redis', 'Hot searches and home details', 'Answers in about a millisecond', 'Slower pages until it warms up'],
          ['Object storage', 'Photos', 'Cheap space for large files', 'Originals are gone: turn on versioning'],
        ] },
        { type: 'cards', title: 'When one database is not enough', items: [
          { title: 'Split by listing_id', text: 'All nights and bookings of one home stay together, so a booking still needs only one shard.' },
          { title: 'Bookings of one guest', text: 'These sit on many shards. Keep a small lookup table by guest, filled from events.' },
          { title: 'Very popular homes', text: 'A lock lasts milliseconds, so the queue moves fast. Limit repeat attempts for each guest.' },
        ] },
      ] },
      { id: 'failures', name: 'Failures', line: 'Break a part and see what guests notice', blocks: [
        { type: 'stage', title: 'Break something', lead: 'Pick a failure. The question is always the same: can a guest still book, and is the booking still right?', ...system, label: 'Architecture diagram with a failing part', flows: faults },
        { type: 'table', title: 'What to watch in production', head: ['Signal', 'Warn when', 'It usually means'], rows: [
          ['Nights with two bookings', 'More than 0', 'A bug in the lock path. Wake someone up.'],
          ['Pending bookings past their hold', 'Growing for 5 minutes', 'The cleanup job stopped'],
          ['Oldest unsent outbox row', 'Over 30 seconds', 'The relay or Kafka is stuck'],
          ['409 rate on bookings', 'Twice the normal level', 'The search index is behind'],
          ['Payment calls with no answer', 'Over 1%', 'Trouble at the provider'],
        ] },
      ] },
      { id: 'interview', name: 'Interview', line: 'A plan for 45 minutes, the pitch and the follow-up questions', blocks: [
        { type: 'clock', title: 'How to spend 45 minutes', items: [[5, 'Scope', 'Features and what is left out'], [5, 'Numbers', 'Searches against bookings'], [12, 'Big picture', 'Two paths, one truth'], [15, 'Double booking', 'Locks, holds, payment'], [5, 'Failures', 'Pick two'], [3, 'Wrap up', 'One tradeoff']] },
        { type: 'pitch', title: 'The 30-second pitch', text: 'I split the system into two paths. Search is huge and may be a few seconds old, so it reads from Elasticsearch and Redis. Booking is small and must be exact, so it runs in one SQL transaction that locks a row for each night, holds the nights for 10 minutes and confirms after payment. An outbox sends events to Kafka to update search and send emails. The tradeoff: a guest may sometimes see a home that was just taken, but nobody can ever book it twice.' },
        { type: 'table', title: 'The tradeoffs to say out loud', head: ['We chose', 'Instead of', 'And we accept'], rows: [
          ['SQL for bookings', 'A key-value store', 'More work to shard later'],
          ['One row for each night', 'A start and end date only', 'Billions of small rows, but simple locks'],
          ['A 10-minute hold', 'First to pay wins', 'Some nights are blocked by people who leave'],
          ['Search a few seconds behind', 'Search that is always exact', 'A few guests see "just taken"'],
          ['Events through Kafka', 'Direct calls to each service', 'One more system to run'],
        ] },
        { type: 'questions', title: 'Questions you will get', items: [
          ['Why not lock the nights in Redis?', 'A Redis lock can expire while your server is paused, and then two servers think they own it. It is fine for reducing load. The final guard has to be in the database that stores the booking.'],
          ['What if two guests want dates that only partly overlap?', 'They still share at least one night row. Locking rows in date order means the second guest waits on the first shared night, and they cannot deadlock.'],
          ['Why not keep the transaction open during payment?', 'A bank can take seconds. Open transactions hold locks and connections, so one slow bank would slow every booking. The hold does the same job with a timestamp.'],
          ['The payment succeeds just after the hold expires. What now?', 'Before confirming, check that the nights still belong to this booking. If they do, confirm. If someone else has them, void the authorisation and offer similar homes.'],
          ['How does search know which nights are open?', 'Each home in the index carries its open nights. Workers update it from booking events, and a nightly job compares it with SQL and repairs differences.'],
          ['How do you handle time zones?', 'A stay is a list of calendar dates at the home, so dates are stored without a time. Only moments such as held_until are stored in UTC.'],
          ['How would you run this in several regions?', 'Search runs everywhere from local copies. Each home has one home region for its bookings, so its rows are always locked in one place.'],
          ['What if a host blocks a night while a guest is booking it?', 'Both changes go through the same row lock. Whoever gets it first wins, and the other sees the new state.'],
        ] },
      ] },
    ],
  });
}
