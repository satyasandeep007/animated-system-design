lesson({
  id: 'otp', title: 'OTP service', line: 'A six-digit code that arrives in seconds and cannot be guessed',
  idea: 'Six digits are only safe because guesses are limited. Store a hash of the code with a short life, count tries, limit resends, and make the code good for one use only.',
  problem: 'An attacker guesses the code',
  facts: [['1 in a million', 'chance to guess six digits once. Unlimited tries make it certain'], ['5 minutes', 'is a common life for a code'], ['5 tries', 'then the code is dead and a new one must be asked for']],
  needs: [['Must have', 'Send a code', 'By SMS, email or a call, for login or for a payment step.'], ['Must have', 'Check a code', 'Right code, in time, once.'], ['Must have', 'Resend', 'With a waiting time between tries.'], ['Must have', 'Limits', 'Per phone, per user and per IP.'], ['Later', 'App codes', 'Codes from an authenticator app.'], ['Not now', 'Voice calls everywhere', 'Only where SMS is weak.']],
  targets: [['Fast', '95% of SMS codes arrive within 10 seconds', 'The person waits on the screen'], ['Safe', 'No code can be guessed or used twice', 'It guards logins and money'], ['Cheap', 'No SMS bombing of strangers', 'Every SMS costs money'], ['Up', '99.95%', 'No code, no login']],
  size: { users: 10, writes: 1, reads: 1.2, size: 200, unit: 'bytes', write: 'Codes sent', read: 'Checks', writeSays: 'Spikes at sale times and after app updates log people out.', readSays: 'About one check per code, a few more when people mistype.' },
  system: sketch({
    label: 'Architecture of an OTP service. Press a box to read what it does.',
    map: ['app api store', 'limits queue sms', '. . phone'],
    tall: ['app api', 'limits store', 'queue sms', '. phone'],
    boxes: {
      app: ['client:App', 'Asks for a code for one purpose, like login or a payment.'], api: ['edge:OTP API', 'Makes the code, checks it, and never logs it.'], store: ['cache:Code store', 'Redis. A hash of the code, tries left, and an expiry.'],
      limits: ['cache:Limits', 'Counts per phone, user and IP.'], queue: ['queue:Urgent sends', 'Its own lane. Never waits behind marketing.'], sms: ['service:SMS senders', 'Two companies. Switch when one is slow.'], phone: ['client:Phone', 'Gets the text.'],
    },
    wires: 'app-api api-store api-limits api-queue queue-sms sms-phone',
    flows: [
      { name: 'Send', steps: [
        ['Send me a code', 'For login, on phone ending 42.', 'app>api=send, login', 'api wait'],
        ['Allowed?', 'At most 3 codes in 10 minutes for this phone, and a limit per IP.', 'api>limits>api=1 of 3', 'limits ok'],
        ['Make and store a hash', 'A random code from a secure source. Only its hash is kept, for 5 minutes, with 5 tries.', 'api>store=hash, 5 min, 5 tries', 'store ok'],
        ['Send it fast', 'In the urgent lane.', 'api>queue>sms>phone=481 902', 'phone ok 3 s'],
      ] },
      { name: 'Check', steps: [
        ['The person types 481 902', 'Together with the purpose and the session.', 'app>api=481902', 'api wait'],
        ['Compare and use up', 'One step: take a try, compare the hash, delete the code if it matches.', 'api>store>api=match', 'store - deleted'],
        ['Done', 'The code can never be used again.', 'api>app=ok', 'app ok logged in'],
      ] },
    ],
    faults: [
      { name: 'Someone guesses', steps: [
        ['Wrong code, again and again', 'Each wrong try takes one from the five.', '!app>api>store=000000', 'store bad 4 tries left'],
        ['Five wrong, code is dead', 'A new code is needed, and resends are limited too.', '!api>app=ask for a new code', 'store - deleted; limits wait 2 of 3'],
      ] },
      { name: 'SMS company is slow', steps: [
        ['No delivery after 10 seconds', 'The person waits.', '~queue>sms=slow', 'sms wait company 1'],
        ['Resend goes another way', 'The resend uses the second company, with the same code still valid.', 'queue>sms>phone=company 2', 'phone ok'],
      ] },
    ],
  }),
  board: {
    load: 'About 300 codes a second at the busiest time. Small, but every one is someone waiting.',
    map: [
      'app api api store',
      'note1 limits risk queue',
      'note2 senders senders phone',
    ],
    boxes: {
      app: ['client:App', 'Purpose and session', 'Login, payment, change'], api: ['edge:OTP API', 'Make and check', 'Secure random, store only a hash, never log the code, compare in constant time.'], store: ['cache:Code store', 'Redis, 5 min TTL', 'Hash, tries, purpose'],
      limits: ['cache:Limits', 'Per phone, user, IP', 'Resend wait 30 s'], risk: ['service:Risk', 'New device, odd country', 'Can ask for more'], queue: ['queue:Urgent lane', 'Own workers', 'Never behind bulk'],
      senders: ['service:SMS senders', 'Two companies', 'Switch on slow delivery, cheaper route per country.'], phone: ['client:Phone', 'Code arrives', 'Auto-fill on phones'],
    },
    notes: { note1: ['One use, one purpose', 'A login code cannot approve a payment. Delete it on success.'], note2: ['SMS pumping', 'Fake numbers that cost us money. Limit per IP and country.'] },
    lines: ['app>api=send', 'api>limits=allowed?', 'api>risk=odd?', 'api>store=hash', 'api>queue=send', 'queue>senders=code', 'senders>phone=SMS'],
    draw: [
      ['Ask for a code', 'Every code has a purpose. The API checks limits per phone, user and IP before anything costs money.', 'app api limits risk'],
      ['Store only a hash', 'With a five-minute life and five tries. A leak of the store gives away no codes.', 'store note1'],
      ['Send fast', 'An urgent lane with two SMS companies, so one slow company does not block logins.', 'queue senders phone note2'],
    ],
  },
  ideas: [['Limited guesses', 'Six digits are safe only because a code dies after a few wrong tries.'], ['Hash, not the code', 'The store keeps a hash, so a leak or a log line does not give codes away.'], ['One use, one purpose', 'Delete on success. A code for login cannot approve a transfer.'], ['Check and use up together', 'One step in Redis, so two quick checks cannot both pass.']],
  hard: sketch({
    label: 'An attacker with a script and a known phone number',
    map: ['bot api', '. store'],
    tall: ['bot api', 'store .'],
    boxes: { bot: ['client:Attacker', 'Tries codes as fast as possible.'], api: 'edge:OTP API', store: ['cells:Tries left = 5', ''] },
    wires: 'bot-api api-store',
    flows: [
      { name: 'No limits', steps: [
        ['Try 000000 to 999999', 'A million tries at 1,000 a second.', '!bot>api=all codes', 'store = 5'],
        ['Found in under 17 minutes', 'The code had a 5-minute life, so it needs a few rounds, but it gets in.', '!api>bot=ok', 'api bad account taken'],
      ] },
      { name: 'Tries and resends limited', steps: [
        ['Five wrong tries', 'Each takes one.', '!bot>api>store=guess', 'store = 4 3 2 1 0'],
        ['The code is dead', 'A new one is needed, and only 3 an hour can be asked for.', '!api>bot=ask again', 'store = 0'],
        ['The odds stay tiny', '15 guesses an hour out of a million.', '', 'api ok safe'],
      ] },
    ],
  }),
  options: [['Limit tries per code and codes per hour', 'Guessing becomes hopeless', 'A real person who mistypes waits', 'Always'], ['Longer codes', 'More to guess', 'Harder to type', 'As well as limits, for high-value steps'], ['No limits, short life', 'Nothing to build', 'Guessable in minutes', 'Never']],
  pick: 0,
  apis: [
    { verb: 'POST', path: '/v1/otp', title: 'Send a code', why: 'Starts a check for one purpose.', via: ['OTP API', 'Limits', 'Code store', 'SMS senders'], ask: `{ "channel": "sms", "to": "+91-xxxxx-xx42", "purpose": "login", "session": "s_8" }`, get: `202 Accepted
{ "otp_id": "o_51", "resend_after": 30, "expires_in": 300 }`, rules: ['429 when a limit is reached.', 'The same answer whether the number is known or not, so the API does not tell who has an account.'] },
    { verb: 'POST', path: '/v1/otp/{id}/verify', title: 'Check a code', why: 'One use only.', via: ['OTP API', 'Code store'], ask: `{ "code": "481902", "session": "s_8" }`, get: `200 OK
{ "ok": true }

400 Bad Request
{ "ok": false, "tries_left": 3 }`, rules: ['Check, count and delete in one step.', 'Must match the purpose and session it was made for.'] },
  ],
  tables: [
    { name: 'redis otp:o_51', cols: [['hash', 'text'], ['purpose', 'text'], ['session', 'text'], ['tries_left', 'int']], note: 'Expires after 5 minutes by itself.' },
    { name: 'redis limit keys', cols: [['otp:phone:42', 'counter'], ['otp:ip:1.2.3.4', 'counter'], ['otp:user:7', 'counter']], note: 'Each with its own window, for example 3 per 10 minutes per phone.' },
    { name: 'otp_audit', cols: [['id', 'bigint', 'PK'], ['user_id', 'bigint'], ['purpose', 'text'], ['result', 'text'], ['at', 'timestamp']], note: 'Never the code itself. For support and fraud checks.' },
  ],
  stores: [['Redis', 'Codes and limits', 'Expiry built in, and a script can check and delete in one step'], ['A database table', 'Audit of sends and checks', 'Kept longer, never with codes']],
  pitch: 'A code is made from a secure random source for one purpose and session. Only its hash is stored in Redis with a five-minute life and five tries. Sends are limited per phone, user and IP, and go through an urgent lane with two SMS companies. Checking takes a try, compares the hash and deletes the code in one step, so it works once. Wrong guesses kill the code, which makes guessing hopeless.',
  tradeoffs: [['Five tries, then a new code', 'Unlimited tries', 'A person who mistypes a lot must ask again'], ['Hash in Redis', 'Plain code', 'Cannot show the code to support, which is the point'], ['Two SMS companies', 'One', 'More setup and cost'], ['Same answer for known and unknown numbers', 'Helpful errors', 'Less helpful to real users who typed a wrong number']],
  how: [
    ['Store the code', 'A table with the code and an expiry. It works, and anyone can guess it with a script.'],
    ['Limit guesses', 'Five tries per code, then it is dead.'],
    ['Limit sends', 'Per phone, user and IP, with a wait before a resend. This also stops SMS bombing and fake-number fraud.'],
    ['Hide the code', 'Store a hash, never log the code, and use it once.'],
    ['Make it fast', 'An urgent lane and two SMS companies, with a switch when one is slow.'],
  ],
  oops: [
    ['Using Math.random for codes', 'It can be predicted. Use a secure random source.'],
    ['Logging the request body', 'The code ends up in logs. Strip it before logging.'],
    ['Saying "this number has no account"', 'That tells attackers who has one. Answer the same way for both.'],
  ],
  words: [
    ['OTP', 'One-time password. A short code that works once, for a short time.'],
    ['SMS pumping', 'Fraud where bots ask for codes to expensive numbers, so someone earns on our SMS bill.'],
    ['Constant-time compare', 'A comparison that takes the same time whether the first digit is wrong or the last.'],
    ['TOTP', 'A code made from a shared secret and the time, as in authenticator apps.'],
  ],
  quiz: [
    ['What makes six digits safe?', ['A small limit on tries per code', 'A long expiry', 'Sending by SMS'], 'Without a limit, a script finds it quickly.'],
    ['Why store a hash of the code?', ['A leaked store or log gives no codes away', 'It is faster', 'Redis needs it'], 'Like a password, the service only needs to compare.'],
    ['A login code is used to approve a payment. What should happen?', ['It is refused, because the purpose differs', 'It works', 'It works if it is still fresh'], 'Each code is for one purpose and one session.'],
  ],
  remember: ['Limit tries per code and sends per hour.', 'Store a hash, use once, delete on success.', 'An urgent lane and two SMS companies.'],
  questions: [
    ['SMS is slow in one country. What do you do?', 'Measure delivery time per country and company, send there through the faster company, and offer a voice call or email after 30 seconds.'],
    ['How do you stop SMS pumping?', 'Limits per IP and per number range, a block on countries you do not serve, a bot check before sending, and an alert when sends to one country jump.'],
    ['Why not just use an authenticator app?', 'It is safer and free, so offer it. Many users do not have one, so SMS stays as a fallback.'],
  ],
  pushback: [
    ['A sale brings 10 times the logins. What breaks first?', 'The SMS companies\' rate limits. Keep the urgent lane, spread across both companies, and let logged-in sessions last longer that day so fewer codes are needed.'],
    ['Which numbers do you alert on?', 'Delivery time per country and company, the share of codes that are typed in, and sends per minute against normal. A sudden jump in sends to one country is usually fraud.'],
    ['What do security reviewers ask?', 'Secure random codes, hashes only, no codes in logs, one use, purpose binding, limits that stop guessing and bombing, and the same answer for known and unknown numbers.'],
  ],
  more: ['notifications', 'rate-limiting', 'authentication', 'encryption'],
});
