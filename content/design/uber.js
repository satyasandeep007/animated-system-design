lesson({
  id: 'uber', title: 'Uber', line: 'Two riders, one driver nearby. Only one may get the car',
  idea: 'Positions change every few seconds and may be lost. A match must be made exactly once.',
  problem: 'One driver, two riders',
  facts: [['Every 4 s', 'a driver sends a position. An assumption that sets the write load'], ['1 driver', 'can have one trip at a time'], ['15 s', 'for a driver to answer before we ask the next']],
  needs: [['Must have', 'Request a ride', 'Price and waiting time first, then a car.'], ['Must have', 'Match', 'Offer the trip to a good driver nearby.'], ['Must have', 'Follow the car', 'See it move on the map.'], ['Must have', 'Finish and pay', 'Work out the fare and charge it.'], ['Later', 'Shared rides', 'Two riders on one route.'], ['Not now', 'Driver sign-up', 'Papers and background checks.']],
  targets: [['Matching', 'A driver in under 30 s in a city', 'People give up after that'], ['Correctness', 'A driver has at most one trip', 'Two riders waiting for one car is the worst outcome'], ['Positions', 'A few seconds old is fine', 'The next one is already on its way'], ['Availability', 'Each city keeps working alone', 'A problem in one must not stop the others']],
  size: { users: 5, writes: 150, reads: 1, size: 100, unit: 'bytes', write: 'Position updates', read: 'Map reads', writeSays: 'Far too many for one SQL database, so they stay in memory.', readSays: 'Riders who look at the map.' },
  system: sketch({
    label: 'Architecture of a ride app. Press a box to read what it does.',
    map: ['rider gateway trip tripdb', '. match events pay', 'driver socket geo .'],
    tall: ['rider . driver', 'gateway . socket', 'trip match geo', 'tripdb events pay'],
    boxes: {
      rider: ['client:Rider app', 'Asks for a price and a ride, then follows the car.'], driver: ['client:Driver app', 'Sends its position and receives offers.'], gateway: ['edge:Gateway', 'Login and rate limits.'],
      socket: ['edge:Live connection', 'Open WebSockets. Positions come in, offers and car movements go out.'], geo: ['cache:Driver map', 'Map square to the drivers in it. Kept in memory and split by city.'],
      match: ['service:Matching', 'Finds good drivers and offers the trip to one after another.'], trip: ['service:Trips', 'The states of a trip. The only service that may change them.'], tripdb: ['store:Trip data', 'SQL, split by city. Trips and who has which driver.'],
      events: ['queue:Events', 'Trip started, trip finished.'], pay: ['service:Payments', 'Charges after the trip. It can take its time.'],
    },
    wires: 'rider-gateway gateway-trip trip-tripdb trip-match match-geo driver-socket socket-geo match-socket trip-events events-pay ?socket-rider',
    flows: [
      { name: 'Request a ride', steps: [
        ['Ask for a ride', 'The price was shown before. It is saved with the request.', 'rider>gateway>trip>tripdb=ride', 'tripdb ok looking'],
        ['Who is close?', 'Take the square of the rider and those around it, then sort by travel time.', 'trip>match>geo>match=near me?', 'match ok 4 drivers'],
        ['Offer it to the best one', 'One at a time, with 15 seconds to answer.', 'match>socket>driver=trip?', 'driver wait 15 s'],
        ['The driver accepts', 'Trips changes the state only if both the trip and the driver are still free.', 'driver>socket>match>trip>tripdb=yes', 'tripdb ok matched; driver ok on the way'],
        ['Tell the rider', 'Name, car, plate and arrival time.', 'trip>gateway>rider=3 min away', 'rider ok 3 min'],
      ] },
      { name: 'Follow the car', steps: [
        ['The driver sends a position', 'Every 4 seconds over the open connection.', 'driver>socket>geo=position', 'geo ok updated'],
        ['Send it on to the rider', 'Only the one rider of this trip gets it.', 'socket>rider=position', 'rider ok car moves'],
        ['Not into the trip database', 'It goes to cheap storage in groups, for the receipt and for disputes.', '', 'tripdb - not involved'],
      ] },
      { name: 'Finish', steps: [
        ['The driver ends the trip', 'Its state changes to finished and the driver is free again.', 'driver>socket>match>trip>tripdb=done', 'tripdb ok finished; driver ok free'],
        ['The rest is an event', 'The rider can walk away.', 'trip>events>pay=finished', 'pay wait charging'],
        ['Pay', 'With the trip id as the idempotency key, so it is charged once.', '', 'pay ok charged; rider ok receipt'],
      ] },
    ],
    faults: [
      { name: 'Driver goes offline', steps: [
        ['A tunnel', 'No more positions arrive.', '!driver>socket=lost', 'driver down no signal'],
        ['During an offer', 'After 15 seconds the next driver gets it.', '~match>socket=next driver', 'match ok next one'],
        ['During a trip', 'The trip goes on. The app saves positions and sends them when it is back.', 'driver>socket>geo=saved points', 'driver ok back; geo ok gap filled'],
      ] },
      { name: 'Driver map is lost', steps: [
        ['A memory server restarts', 'All positions of one city are gone.', '!match>geo=empty', 'geo down'],
        ['It fills itself', 'Every driver sends a new position within 4 seconds. No backup is needed.', 'driver>socket>geo=positions', 'geo ok full in 4 s; match ok'],
      ] },
      { name: 'Payment is down', steps: [
        ['The card company does not answer', 'The trip is over, so nobody has to wait.', '!events>pay=no answer', 'pay down'],
        ['The event stays in the queue', 'We try again later with the same key.', 'events>pay=again', 'pay ok charged once'],
      ] },
    ],
  }),
  board: {
    load: '100,000 drivers send a position every 4 seconds: 25,000 small writes a second. Trips are few beside that.',
    map: [
      'rider gate price maps note1',
      'note2 gate trips trips tripdb',
      'driver sock match lock tripdb',
      'note3 sock geo track outbox',
      'pay bank bill events history',
    ],
    zones: { 'Matching': ['blue', 'match lock geo track'], 'The truth': ['amber', 'tripdb outbox'], 'After the trip': ['violet', 'bill events history'] },
    boxes: {
      rider: ['client:Rider app', 'iOS and Android', 'Asks for a price and a ride'], driver: ['client:Driver app', 'Position every 4 seconds', 'Gets offers, says yes or no'],
      gate: ['edge:API gateway', 'Login, limits, routing', 'Normal requests. Sends each one to the right city.'], sock: ['edge:Live connections', 'WebSocket, 50,000 each', 'Positions come in. Offers and car movements go out. Knows which phone is on which server.'],
      price: ['service:Price', 'Distance, time, demand', 'The price is fixed for 5 minutes'], maps: ['service:Routes', 'Roads and traffic', 'Minutes to arrive, not only distance'],
      trips: ['service:Trip service', 'The only one that changes a trip', 'asked, offered, accepted, on the way, driving, finished, cancelled'], tripdb: ['store:Trip data', 'PostgreSQL, one per city', 'Trips, and which driver has which trip. A driver row can hold only one active trip.'],
      match: ['service:Matching', 'One city each', 'Best 5 drivers, asked one after another'], lock: ['cache:Offers', 'Redis, 15 seconds', 'A driver sees one offer at a time'], geo: ['cache:Driver map', 'Redis, by map square', 'Square to drivers. Only the newest position.'], track: ['queue:Positions', 'Kafka, by driver', 'For history and for traffic'],
      outbox: ['store:Outbox', 'Same transaction', 'No event is lost'], events: ['queue:Trip events', 'Kafka, by trip', 'started, finished, cancelled'], bill: ['service:Billing', 'Key is the trip id', 'Final price, receipt, driver share'], bank: ['client:Card company', 'Outside', 'May be slow or silent'], pay: ['client:Receipt', 'Email and app', 'Some minutes later is fine'], history: ['store:Old routes', 'Object storage', 'Cheap, for questions and for learning'],
    },
    notes: { note1: ['The numbers', 'Many thousands of positions a second. They live in memory, never in SQL.'], note2: ['Two kinds of data', 'A position may be lost, the next one comes in 4 seconds. A trip may not.'], note3: ['Why by city?', 'Nobody in Delhi gets a driver from Mumbai. A failure stays in one city.'] },
    lines: ['rider>gate=POST /trips', '~gate>price=how much?', '~price>maps=route', 'gate>trips=new trip', 'trips>tripdb=save state', 'trips>match=find a driver', '~match>geo=who is near?', 'match>lock=hold driver', 'match>sock=offer', 'sock>driver=trip offer', 'driver>sock=position', 'sock>geo=newest', '.geo>track=copy', '.tripdb>outbox=same time', '.outbox>events=finished', '.events>bill=finished', 'bill>bank=charge', '.track>history=routes', '.bill>pay=receipt'],
    draw: [
      ['Ask for a ride', 'The rider gets a fixed price and asks for a trip. The trip service saves it. It is the only one that may change a trip.', 'rider gate price maps trips tripdb'],
      ['Where are the drivers?', 'Drivers send a position every 4 seconds over an open connection. Only the newest is kept, in memory, by map square.', 'driver sock geo note1 note2 note3'],
      ['Match', 'Take the best five and ask one after another. Two guards: a 15 second hold, and one active trip for each driver in SQL.', 'match lock'],
      ['After the trip', 'The end of a trip is an event. Payment, receipt and history follow, and nobody waits in the car.', 'outbox events bill bank pay track history'],
    ],
  },
  ideas: [['Two kinds of data', 'Positions are fast and may be lost. Trips are slow and must be right. They live in different stores.'], ['Split by city', 'A rider in Pune never needs a driver in Paris. Each city can fail or grow alone.'], ['A trip is a state machine', 'Looking, matched, arrived, driving, finished, cancelled. Each move is checked.'], ['Open connections', 'Offers must reach a driver in a second, so the phone keeps a line open.']],
  hard: sketch({
    label: 'Two riders asking for the same driver',
    map: ['asha m1 .', '. . d7', 'ben m2 .'],
    tall: ['asha . ben', 'm1 . m2', '. d7 .'],
    boxes: { asha: 'client:Asha', ben: 'client:Ben', m1: 'service:Matcher 1', m2: 'service:Matcher 2', d7: ['store:Driver 7', 'One row: free, offered or on a trip, and for which trip.'] },
    wires: 'asha-m1 ben-m2 m1-d7 m2-d7',
    flows: [
      { name: 'No protection', steps: [
        ['Both ask at the same time', 'Two matchers work side by side.', 'asha>m1 | ben>m2', 'd7 - free'],
        ['Both see driver 7 as free', 'It is the closest car for both.', 'd7>m1=free | d7>m2=free', 'm1 wait take 7; m2 wait take 7'],
        ['Both promise the car', 'The second write replaces the first.', 'm1>d7=trip A | !m2>d7=trip B', 'd7 bad trip B'],
        ['Asha waits for nobody', 'Her app shows a car that is driving to Ben.', '!m1>asha=on the way', 'asha bad no car; ben ok'],
      ] },
      { name: 'Claim, then offer', steps: [
        ['Claim the driver first', 'UPDATE ... SET offered WHERE id = 7 AND status = free.', 'm1>d7=claim | ~m2>d7=claim', 'd7 wait offered to A'],
        ['One row changed for A, none for B', 'The database puts the two updates in order. The second finds "free" no longer true.', 'd7>m1=1 row | !d7>m2=0 rows', 'm1 ok has 7; m2 wait next driver'],
        ['Only then ask the driver', 'The driver sees one offer. Ben gets the next best car.', 'm1>asha=found', 'asha ok driver 7; ben wait looking'],
        ['The claim ends by itself', 'No answer in 15 seconds? The driver counts as free again, also if the matcher has crashed.', '', 'd7 - free after 15 s'],
      ] },
      { name: 'Match in groups', steps: [
        ['Collect requests for 2 seconds', 'One matcher per area, so no two of them compete.', 'asha>m1 | ben>m2', 'm1 wait collecting'],
        ['Look at all of them together', 'Asha is 2 minutes from car 7 and 3 from car 9. Ben is 3 from car 7 and 12 from car 9.', 'm1>d7=who gets 7?', 'd7 wait'],
        ['The best total wins', 'Ben gets 7 and Asha 9: 6 minutes together, not 14. Everyone waits 2 seconds more.', 'd7>m1>asha=car 9 | d7>m2>ben=car 7', 'asha ok 3 min; ben ok 3 min; d7 ok trip B'],
      ] },
    ],
  }),
  options: [['Claim, then offer', 'Simple and always correct', 'Takes the best car for each rider, not for all', 'The start, and most cities'], ['Match in groups', 'Less waiting in total', 'A delay for everyone, and more work', 'Busy areas with many requests'], ['Offer to many at once', 'A quick answer', 'Drivers tap and hear "too late"', 'Few drivers, such as at night']],
  pick: 0,
  apis: [
    { verb: 'POST', path: '/v1/estimates', title: 'Get a price', why: 'The rider sees the price before asking for a car.', via: ['Gateway', 'Trips', 'Driver map'], ask: `{
  "from": { "lat": 17.44, "lng": 78.35 },
  "to":   { "lat": 17.24, "lng": 78.43 }
}`, get: `200 OK
{
  "estimate_id": "est_81",
  "price": 64000,          // paise
  "pickup_seconds": 180,
  "valid_until": "2027-01-04T10:05:00Z"
}`, rules: ['The price is kept for a few minutes, so it cannot jump while someone is reading.', 'Money is a whole number in the smallest unit.'] },
    { verb: 'POST', path: '/v1/trips', title: 'Request a ride', why: 'Creates the trip. Matching happens after the answer.', via: ['Gateway', 'Trips', 'Trip data', 'Matching'], ask: `Idempotency-Key: 5d1e...

{ "estimate_id": "est_81" }`, get: `202 Accepted
{
  "trip_id": "trip_9",
  "status": "looking"
}`, rules: ['The same key returns the same trip, so a double tap does not order two cars.', 'A rider can have one open trip.'] },
    { verb: 'POST', path: '/v1/offers/{id}/accept', title: 'Driver accepts', why: 'The moment when the match becomes real.', via: ['Live connection', 'Trips', 'Trip data'], ask: 'POST /v1/offers/off_3/accept', get: `200 OK
{ "trip_id": "trip_9", "status": "matched" }

409 Conflict
{ "error": "offer_ended" }`, rules: ['Works only while the claim is still valid.', 'Sending it twice gives the same answer.'] },
    { verb: 'WS', path: '/v1/live', title: 'Live connection', why: 'Positions go up, offers and movements come down.', via: ['Live connection', 'Driver map'], ask: `// driver sends
{ "type": "position", "lat": 17.44, "lng": 78.35, "seq": 812 }`, get: `// rider receives
{ "type": "car", "lat": 17.441, "lng": 78.351, "eta_seconds": 95 }`, rules: ['seq goes up, so an old position that arrives late is ignored.', 'After a reconnect the app asks for the state of the trip again.'] },
  ],
  tables: [
    { name: 'trips', cols: [['id', 'bigint', 'PK'], ['rider_id', 'bigint'], ['driver_id', 'bigint', 'drivers'], ['status', 'text'], ['price', 'bigint'], ['requested_at', 'timestamp']], note: 'Unique on driver_id while the trip is open: the last line of defence.' },
    { name: 'drivers', cols: [['id', 'bigint', 'PK'], ['city_id', 'int'], ['status', 'text'], ['offer_trip_id', 'bigint', 'trips'], ['offer_until', 'timestamp']], note: 'The row that a matcher claims.' },
    { name: 'trip_events', cols: [['id', 'bigint', 'PK'], ['trip_id', 'bigint', 'trips'], ['status', 'text'], ['at', 'timestamp']], note: 'Every change, for support and disputes.' },
    { name: 'payments', cols: [['trip_id', 'bigint', 'trips'], ['amount', 'bigint'], ['status', 'text']], note: 'The trip id is unique here, so a trip is paid once.' },
  ],
  stores: [['Postgres, one per city group', 'Trips and drivers', 'A claim needs a transaction'], ['Redis', 'Positions by map square', 'Many small writes that may be lost'], ['Kafka', 'Trip events and positions', 'Payments, receipts and analysis read at their own speed'], ['Object storage', 'Old routes', 'Cheap, and rarely read']],
  pitch: 'I separate positions from trips. Positions go over an open connection into a map in memory, split by city, and may be lost. A match claims the driver row with a conditional update that ends after 15 seconds, so one driver can never have two trips. Then the driver gets the offer. Payment happens after the trip, through a queue, with the trip id as the key.',
  tradeoffs: [['Positions in memory', 'A database', 'A restart loses them for a few seconds'], ['One offer at a time', 'Ask everyone', 'A slow driver costs up to 15 seconds'], ['Split by city', 'One global system', 'Trips between two regions need special care'], ['Correct matches', 'Always available', 'If the city database is down, no new trips start']],
  how: [
    ['Start with one city and one server', 'Drivers send their position, and it is saved in a table. A rider asks, and you search the table for the nearest.'],
    ['Positions flood the database', '100,000 drivers every 4 seconds are 25,000 writes a second. Each is worthless after 4 seconds. So keep only the latest in memory.'],
    ['Finding the nearest is slow', 'Cut the map into squares. Look in the square of the rider and those around it.'],
    ['Phones need news at once', 'Asking every second wastes battery. Keep one open connection for offers and car movements.'],
    ['Two riders get the same driver', 'Claim first: UPDATE drivers SET trip = 7 WHERE id = 4 AND trip IS NULL. Only one request changes a row. Then send the offer.'],
    ['More cities', 'Split everything by city. Trouble in one is not felt in another.'],
  ],
  oops: [
    ['Saving every position in SQL', 'Say early that positions and trips are different kinds of data. This is what the interviewer waits for.'],
    ['The straight distance as "nearest"', 'A driver across the river is close on the map and 20 minutes away. Use squares to find a few, then the travel time to choose.'],
    ['Charging the card before the trip can end', 'Payment is an event after the trip. The rider can leave the car even if the card company is down.'],
  ],
  words: [
    ['Geohash', 'The earth cut into squares, each with a short name. Squares near each other often share the first letters.'],
    ['Geospatial index', 'A store that can answer "who is near this point?" quickly.'],
    ['ETA', 'Estimated time of arrival. Better for matching than the distance in a straight line.'],
    ['State machine', 'The steps a trip may take, and which step may follow which.'],
    ['Surge pricing', 'Higher prices where many people ask and few drivers are free.'],
  ],
  quiz: [
    ['The memory with all positions is lost. How bad is it?', ['It is full again after a few seconds', 'All trips are lost', 'Drivers must log in again'], 'Every driver sends a new position every 4 seconds.'],
    ['What makes sure a driver has only one trip?', ['A conditional update of the driver row', 'The map squares', 'The open connection'], 'WHERE trip IS NULL can only be true for one of the two.'],
    ['A driver does not answer the offer. What next?', ['After 15 seconds the claim ends and the next one is asked', 'The rider waits for ever', 'The trip is cancelled'], 'A claim always has an end.'],
  ],
  remember: ['Positions: fast, in memory, may be lost.', 'Trips: slow, in SQL, must be right.', 'Claim the driver first, then offer.'],
  questions: [
    ['How do you work out the arrival time?', 'Take the few closest by straight line, then ask a road service that knows the traffic. Correct it with what past trips on that road really took.'],
    ['How do higher prices at busy times work?', 'Count requests and free drivers per map square every minute. When there are too few drivers, raise the price there. The price that was shown stays valid for the rider.'],
    ['What if both cancel at the same time?', 'Both go through the state machine of the trip. The first change wins and the second hears that it is already cancelled.'],
    ['Why not Kafka for finding drivers?', 'A log is good for history and for passing on events. To ask "who is near here now" you need an index by place.'],
    ['How do you test a new matching rule?', 'Replay old requests against it, then use it in one city or for a few hours at a time, and compare waiting times and cancellations.'],
  ],
  pushback: [
    ['New Year\'s Eve brings 10 times the ride requests in one city. What breaks?', 'Location writes and matching in the busiest map squares. Split hot squares into smaller ones, let drivers on a trip send their position less often, and queue requests per square so matching works through them in order instead of all fighting for the same drivers.'],
    ['One region goes down. Can people still take rides?', 'Trips in progress must finish. Keep trip state in a store copied to a second region, and let the apps keep the trip on the phone and send it again later. New requests can move to the other region, because driver positions are rebuilt from new pings within seconds.'],
    ['The payment at the end of a trip sometimes fails. How do you design for that?', 'Hold the expected amount on the card when the trip starts, take the real amount at the end with the trip id as the idempotency key, and if it fails, keep the trip finished and retry later. The rider owes money, but the driver is paid either way.'],
    ['Which numbers do you alert on?', 'Time from request to match, the share of requests with no driver, and how old driver positions are. If positions get older than a few seconds, matching works with a wrong map even though nothing is down.'],
  ],
  more: ['geo-index', 'realtime', 'distributed-locks', 'elevator'],
});
