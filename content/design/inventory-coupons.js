lesson({
  id: 'inventory-coupons', title: 'Inventory and coupons', line: 'Ten phones left, a thousand buyers, and a coupon that works only once',
  idea: 'Stock and coupons are both "only so many". Reserve with a hold that ends by itself, let one conditional update decide, and use a unique key so a coupon can be redeemed once.',
  problem: 'Selling stock you do not have',
  facts: [['10 minutes', 'is a common hold while the buyer pays'], ['1 statement', 'decides: take one if at least one is left'], ['1 unique row', 'per coupon redemption, so the database refuses a second use']],
  needs: [['Must have', 'Reserve stock', 'At checkout, held for a few minutes.'], ['Must have', 'Confirm or release', 'Paid means sold. Timeout or cancel means back on the shelf.'], ['Must have', 'Apply a coupon', 'Check the rules, use it once.'], ['Must have', 'No overselling', 'Even in a flash sale.'], ['Later', 'Many warehouses', 'Pick the nearest one with stock.'], ['Not now', 'Personal prices', 'A pricing service.']],
  targets: [['Correct', 'Never sell more than the stock, never use a single-use coupon twice', 'Refunds and angry buyers cost more than lost sales'], ['Fast', 'Reserve in under 100 ms', 'It sits inside checkout'], ['Fair', 'Held stock returns on time', 'Buyers who walk away must not block it'], ['Sale-proof', '50,000 tries a second on one product', 'Flash sales are the hard day']],
  size: { users: 10, writes: 1, reads: 20, size: 500, unit: 'bytes', write: 'Reservations', read: 'Stock and coupon reads', writeSays: 'Normally small, but a flash sale puts them all on one row.', readSays: 'Product pages show stock, from a cache.' },
  system: sketch({
    label: 'Architecture of inventory and coupons. Press a box to read what it does.',
    map: ['buyer checkout stock', 'coupons reserve db', 'sweeper events cache'],
    tall: ['buyer checkout', 'coupons reserve', 'db stock', 'sweeper events', 'cache .'],
    boxes: {
      buyer: ['client:Buyer', 'Presses Buy.'], checkout: ['service:Checkout', 'Reserves stock, applies the coupon, then asks for payment.'], stock: ['client:Product page', 'Shows "only 3 left" from the cache.'],
      coupons: ['service:Coupons', 'Checks the rules and records a redemption with a unique key.'], reserve: ['service:Inventory', 'One conditional update decides each reservation.'], db: ['store:Stock rows', 'Per product and warehouse: on hand, reserved.'],
      sweeper: ['service:Sweeper', 'Releases holds whose time is up.'], events: ['queue:Events', 'Reserved, sold, released.'], cache: ['cache:Stock cache', 'Rough counts for pages. Never used to decide.'],
    },
    wires: 'buyer-checkout checkout-reserve checkout-coupons reserve-db coupons-db sweeper-db ?db-events events-cache cache-stock',
    flows: [
      { name: 'Buy with a coupon', steps: [
        ['Buy one phone with SAVE10', 'Checkout starts.', 'buyer>checkout=buy, SAVE10', 'checkout wait'],
        ['Reserve one', 'UPDATE stock SET reserved = reserved + 1 WHERE sku = 9 AND on_hand - reserved >= 1. One row changed: yes.', 'checkout>reserve>db=take 1 if left', 'db ok 9 left'],
        ['Use the coupon', 'Rules pass. Insert a redemption row. The unique key stops a second use.', 'checkout>coupons>db=redeem SAVE10', 'db ok used once'],
        ['Paid, so sold', 'On hand and reserved both go down by one. The hold row is closed.', 'checkout>reserve>db=confirm', 'db ok sold'],
      ] },
      { name: 'Walk away', steps: [
        ['Reserved, never paid', 'The buyer closes the tab.', 'buyer>checkout>reserve>db=hold 10 min', 'db wait held'],
        ['Time is up', 'The sweeper finds holds past their end and gives the stock back. The coupon row is removed too.', 'sweeper>db=release', 'db ok back on shelf'],
        ['Pages catch up', 'An event updates the cache a moment later.', 'db>events>cache>stock=10 left', 'stock ok'],
      ] },
    ],
    faults: [
      { name: 'Payment after the hold ended', steps: [
        ['The bank took 12 minutes', 'The hold ended at 10.', '!checkout>reserve=confirm late', 'reserve wait'],
        ['Try to take it again', 'If stock is still there, it is sold. If not, refund at once and say sorry.', 'reserve>db=take 1 if left', 'db bad none left; checkout bad refund'],
      ] },
      { name: 'Cache is wrong', steps: [
        ['The page says 3 left', 'There are really 0.', '~cache>stock=3 left', 'stock wait stale'],
        ['Checkout still decides on the row', 'The buyer gets "sold out" at checkout, never a sale that cannot ship.', '!checkout>reserve>db=take 1', 'db ok refused'],
      ] },
    ],
  }),
  board: {
    load: 'Normally hundreds of reservations a second. In a flash sale, 50,000 tries a second on one product.',
    map: [
      'buyer queue checkout reserve stockdb',
      'page cache checkout coupons coupondb',
      'note1 events sweeper holds note2',
    ],
    boxes: {
      buyer: ['client:Buyer', 'Buy, with a coupon', 'One key per checkout'], queue: ['edge:Waiting room', 'Flash sales only', 'Lets in what can be sold'], checkout: ['service:Checkout', 'Order of steps', 'Reserve stock, redeem the coupon, then pay. Undo both if payment fails.'],
      reserve: ['service:Inventory', 'Conditional update', 'One row decides'], stockdb: ['store:Stock rows', 'PostgreSQL', 'on_hand, reserved'], coupons: ['service:Coupons', 'Rules and limits', 'Per user, per day'], coupondb: ['store:Redemptions', 'Unique key', 'coupon plus user, or coupon alone'],
      holds: ['store:Holds', 'Ends at a time', 'Index on end time'], sweeper: ['service:Sweeper', 'Every 30 s', 'Releases ended holds'], events: ['queue:Events', 'Reserved, released', 'Updates caches'], cache: ['cache:Stock cache', 'For pages', 'Never decides'], page: ['client:Product page', 'Only 3 left', 'Rough is fine'],
    },
    notes: { note1: ['Hot product', 'Split stock into 10 buckets and pick one at random, so 10 rows share the load.'], note2: ['Single use', 'A UNIQUE constraint on the redemption makes a double use impossible.'] },
    lines: ['buyer>queue=sale', 'queue>checkout=let in', 'checkout>reserve=take 1', 'reserve>stockdb=if left', 'checkout>coupons=redeem', 'coupons>coupondb=insert', 'reserve>holds=end time', '.sweeper>holds=ended?', '.holds>events=released', '.events>cache=count', '.cache>page=show'],
    draw: [
      ['Slow the crowd for a sale', 'A waiting room lets in about as many buyers as there is stock to sell.', 'buyer queue checkout'],
      ['One statement decides stock', 'A conditional update takes one only if one is left. For one very hot product, split its stock into buckets.', 'reserve stockdb note1'],
      ['Coupons once', 'Rules are checked, then a redemption row is inserted. A unique constraint refuses a second use.', 'coupons coupondb note2'],
      ['Holds end by themselves', 'Each hold has an end time. A sweeper returns ended holds, and events update the rough counts on pages.', 'holds sweeper events cache page'],
    ],
  },
  ideas: [['Reserve, then confirm', 'A hold with an end time keeps the item for the payer and frees it for others when they leave.'], ['The database decides', 'One conditional update or a unique key, never a check in code followed by a write.'], ['Caches only show', 'Pages may be a little wrong. Checkout always asks the row.'], ['Split hot stock', 'Many buckets for one product turn one hot row into ten cooler ones.']],
  hard: sketch({
    label: 'Two buyers and the last phone',
    map: ['b1 svc row', 'b2 . .'],
    tall: ['b1 b2', 'svc row'],
    boxes: { b1: 'client:Buyer 1', b2: 'client:Buyer 2', svc: 'service:Inventory', row: ['cells:Stock = 1', ''] },
    wires: 'b1-svc b2-svc svc-row',
    flows: [
      { name: 'Check, then write', steps: [
        ['Both ask "any left?"', 'Both read 1.', 'b1>svc>row=left? | b2>svc>row=left?', 'row = 1'],
        ['Both buy', 'Both write 0. Two phones sold, one on the shelf.', '!svc>row=0 | !svc>row=0', 'row = -1'],
      ] },
      { name: 'One conditional update', steps: [
        ['Both send "take one if left"', 'The database runs them one after the other on this row.', 'b1>svc>row=take if >= 1 | b2>svc>row=take if >= 1', 'row = 1'],
        ['One row changed, one not', 'Buyer 2 sees "sold out".', 'row>svc>b1=yours | !row>svc>b2=sold out', 'row = 0'],
      ] },
    ],
  }),
  options: [['Conditional update on the row', 'Simple and always right', 'One hot row in big sales', 'Most products'], ['Split stock into buckets', 'Spreads a hot product', 'May say sold out while another bucket has one', 'Flash sales'], ['Counter in Redis', 'Very fast', 'Can lose writes on failover, so may oversell', 'Only in front of the database, as a first filter']],
  pick: 0,
  apis: [
    { verb: 'POST', path: '/v1/reservations', title: 'Reserve', why: 'Hold stock while the buyer pays.', via: ['Checkout', 'Inventory', 'Stock rows'], ask: `Idempotency-Key: co-551

{ "sku": "phone-9", "qty": 1, "hold_seconds": 600 }`, get: `201 Created
{ "id": "rs_12", "until": "..." }

409 Conflict
{ "error": "sold_out" }`, rules: ['The same key returns the same reservation.'] },
    { verb: 'POST', path: '/v1/reservations/{id}/confirm', title: 'Confirm', why: 'Payment succeeded.', via: ['Checkout', 'Inventory'], ask: 'POST /v1/reservations/rs_12/confirm', get: `200 OK
{ "status": "sold" }`, rules: ['If the hold has ended, try to take the stock again, or refuse so checkout can refund.'] },
    { verb: 'POST', path: '/v1/coupons/{code}/redeem', title: 'Redeem a coupon', why: 'Checks rules and uses it.', via: ['Checkout', 'Coupons', 'Redemptions'], ask: `{ "user": "u_7", "order": "o_88", "cart_total": 59900 }`, get: `200 OK
{ "discount": 5990 }

409 Conflict
{ "error": "already_used" }`, rules: ['The redemption is undone if the order is cancelled or the hold ends.', 'Limits per user are counted in the same transaction.'] },
  ],
  tables: [
    { name: 'stock', cols: [['sku', 'text', 'PK'], ['warehouse', 'text'], ['on_hand', 'int'], ['reserved', 'int']], note: 'CHECK (reserved <= on_hand AND reserved >= 0).' },
    { name: 'holds', cols: [['id', 'bigint', 'PK'], ['sku', 'text', 'stock'], ['qty', 'int'], ['until', 'timestamp'], ['status', 'text']], note: 'Index on until where status is held, for the sweeper.' },
    { name: 'coupons', cols: [['code', 'text', 'PK'], ['kind', 'text'], ['value', 'int'], ['max_uses', 'int'], ['per_user', 'int'], ['ends_at', 'timestamp']] },
    { name: 'redemptions', cols: [['id', 'bigint', 'PK'], ['code', 'text', 'coupons'], ['user_id', 'bigint'], ['order_id', 'bigint'], ['status', 'text']], note: 'UNIQUE (code) for single-use coupons, UNIQUE (code, user_id) for once per user.' },
  ],
  stores: [['PostgreSQL', 'Stock, holds, coupons, redemptions', 'Conditional updates, CHECK and UNIQUE do the hard work'], ['Redis', 'Stock counts for pages', 'Fast and rough, never decides'], ['Events through an outbox', 'Reserved, sold, released', 'Search and caches stay close to the truth']],
  pitch: 'Checkout reserves stock with one conditional update, so a row changes only if enough is left, and writes a hold with an end time. A coupon is redeemed by inserting a row whose unique key refuses a second use. Payment confirms the hold. A sweeper returns ended holds and their coupon uses. Pages read rough counts from a cache, but only the row decides. For a flash sale, a waiting room and stock split into buckets keep one row from melting.',
  tradeoffs: [['Holds with an end time', 'Sell on payment only', 'Some stock is held by people who leave'], ['Rough counts on pages', 'Exact counts everywhere', 'A buyer may see "3 left" and get "sold out"'], ['Buckets for hot products', 'One row', 'Sold out can show a little early'], ['Unique key for coupons', 'Checking uses in code', 'An undo step when orders are cancelled']],
  how: [
    ['Check, then sell', 'Read the count and write it back. Two buyers both get the last phone.'],
    ['Let the database decide', 'One conditional update. One buyer wins, the other sees sold out.'],
    ['Hold while paying', 'Reserved stock with an end time, released by a sweeper.'],
    ['Coupons once', 'A redemption row with a unique key, undone if the order fails.'],
    ['Survive the flash sale', 'A waiting room in front and stock split into buckets.'],
  ],
  oops: [
    ['Deciding from a cache', 'The cache is a copy. Checkout must ask the row.'],
    ['Holds without an end time', 'A buyer who leaves blocks stock for ever.'],
    ['Counting coupon uses in code', 'Two orders at once both see "unused". Let a UNIQUE constraint decide.'],
  ],
  words: [
    ['Reservation', 'Stock held for one buyer for a short time.'],
    ['Overselling', 'Selling more than you have.'],
    ['Conditional update', 'An UPDATE with a WHERE that checks the rule, so it only changes a row when the rule holds.'],
    ['Redemption', 'One use of a coupon, saved as its own row.'],
  ],
  quiz: [
    ['Two buyers want the last phone at once. What decides?', ['A conditional update on the stock row', 'The product page cache', 'Whoever clicked first in the browser'], 'The database applies them one after the other.'],
    ['How do you make a coupon usable once?', ['A UNIQUE constraint on its redemption', 'A flag in the cache', 'Checking in code before writing'], 'The database refuses the second insert.'],
    ['The buyer paid after the hold ended. What now?', ['Take the stock again if it is there, else refund', 'Ship anyway', 'Ignore the payment'], 'The hold is gone, so check again.'],
  ],
  remember: ['Hold with an end time, confirm on payment.', 'A conditional update for stock, a unique key for coupons.', 'Caches show, rows decide.'],
  questions: [
    ['One product gets 50,000 tries a second. What do you do?', 'A waiting room in front that lets in roughly as many buyers as there is stock, and stock split into buckets so the updates spread over several rows.'],
    ['How do you stack several coupons?', 'Rules say which kinds may combine and in which order. Redeem all in one transaction, so either all are used or none.'],
    ['How do you keep many warehouses?', 'One row per product and warehouse. Reserve from the nearest one with stock, and move to the next if its update changes no row.'],
  ],
  pushback: [
    ['Orders grow 10 times. What breaks first?', 'Hot products and the sweeper. Buckets for hot rows, and a sweeper that works in small batches by end time so it never locks many rows at once.'],
    ['Which numbers do you alert on?', 'Any row where reserved is above on hand, which must never happen, the share of checkouts that end in sold out, and holds older than their end time that the sweeper missed.'],
    ['Marketing wants a coupon for the first 1,000 users only. How?', 'Set max uses to 1,000 and count uses in the same transaction as the insert, or pre-create 1,000 single-use codes. Either way the database, not the code, stops number 1,001.'],
  ],
  more: ['ticket-sale', 'transactions', 'idempotency', 'cache-stampede'],
});
