lesson({
  id: 'card-authorization', title: 'Card authorization', line: 'Say yes or no to a card payment in under a second, and never twice',
  idea: 'When a card is used, the card issuer must answer within a second or two. Hold the amount on the account at once, settle it days later, and treat every timeout as "unknown" until a reversal or the settlement file makes it clear.',
  problem: 'The answer is lost on the way back',
  facts: [['2 steps', 'authorise now and hold the money, capture and settle later in a daily file'], ['About 1 s', 'to answer, or the card network answers for us or declines'], ['1 reversal', 'undoes a hold when an answer was lost or the sale was cancelled']],
  needs: [['Must have', 'Authorise', 'Check the card, the balance and the risk, then hold the amount.'], ['Must have', 'Capture and settle', 'The real charge arrives later, often in a daily file.'], ['Must have', 'Reversals and refunds', 'Undo a hold, give money back.'], ['Must have', 'Limits and controls', 'Per day, per country, card frozen.'], ['Later', 'Tokenised cards in phones', 'Same flow, another way in.'], ['Not now', 'Issuing physical cards', 'A separate process.']],
  targets: [['Fast', 'Answer within 300 ms at p99', 'The network gives us little more than a second'], ['Correct', 'Never spend more than the balance plus holds', 'Overdrawn accounts cost us money'], ['Up', '99.99%', 'A down issuer means every card is declined'], ['Matched', 'Every settled charge matches a hold, or is explained', 'Settlement files are the truth for money']],
  size: { users: 5, writes: 3, reads: 1, size: 1, unit: 'KB', write: 'Authorizations', read: 'Settlement lines', writeSays: 'Peaks at lunch, evenings and sale days. Each one needs an answer in under a second.', readSays: 'Arrive in daily files, in big batches.' },
  system: sketch({
    label: 'Architecture of a card issuer\'s authorization system. Press a box to read what it does.',
    map: ['shop network gateway auth', '. files settle accounts', '. . risk limits'],
    tall: ['shop network', 'gateway auth', 'risk limits', 'accounts settle', 'files .'],
    boxes: {
      shop: ['client:Shop terminal', 'The card is tapped or typed in.'], network: ['client:Card network', 'Routes the request to us and waits about a second.'], gateway: ['edge:Network gateway', 'Speaks the network\'s message format. Answers by itself if we are too slow.'],
      auth: ['service:Authorizer', 'Checks card, controls, risk and balance, then writes a hold.'], accounts: ['store:Accounts', 'Balance and open holds. Available = balance minus holds.'], risk: ['service:Risk score', 'A score in a few milliseconds from past behaviour.'], limits: ['cache:Card controls', 'Frozen, country blocks, daily limits.'],
      files: ['store:Daily files', 'What really got charged, sent by the network every day.'], settle: ['service:Settlement', 'Matches each line to its hold and moves the money.'],
    },
    wires: 'shop-network network-gateway gateway-auth auth-accounts auth-risk auth-limits network-files files-settle settle-accounts',
    flows: [
      { name: 'Authorise', steps: [
        ['A coffee for 250', 'The network sends the request with a unique id.', 'shop>network>gateway>auth=250, id a_77', 'auth wait'],
        ['Allowed?', 'Card not frozen, country allowed, under the daily limit, risk score fine.', 'auth>limits>auth=ok | auth>risk>auth=score 12', 'limits ok; risk ok'],
        ['Hold the money', 'Available goes down by 250 at once. Balance stays the same until settlement.', 'auth>accounts=hold 250', 'accounts ok held'],
        ['Approve', 'All in about 80 ms.', 'auth>gateway>network>shop=approved', 'shop ok paid'],
      ] },
      { name: 'Settle', steps: [
        ['The daily file arrives', 'Line: a_77, 250, captured.', 'network>files>settle=a_77 250', 'settle wait matching'],
        ['Match to the hold', 'Hold goes away, balance goes down by 250, ledger rows are written.', 'settle>accounts=settle a_77', 'accounts ok settled'],
      ] },
      { name: 'Tip added later', steps: [
        ['Restaurant authorised 1,000', 'The guest then adds a tip.', 'shop>network>gateway>auth=1,000', 'accounts ok held 1,000'],
        ['Capture 1,150', 'Within the network\'s allowed tolerance for restaurants, so it settles.', 'network>files>settle=a_81 1,150', 'accounts ok 1,150'],
      ] },
    ],
    faults: [
      { name: 'Our answer is lost', steps: [
        ['We approved and held', 'The answer never reaches the shop.', '!auth>gateway>network=approved', 'accounts wait held; network bad timeout'],
        ['The network sends a reversal', 'For id a_77. We remove the hold.', 'network>gateway>auth>accounts=reverse a_77', 'accounts ok hold gone'],
      ] },
      { name: 'We are too slow', steps: [
        ['Our database is slow', 'No answer in time.', '~auth>accounts=slow', 'accounts wait'],
        ['Stand-in decides', 'The gateway answers with simple rules, for example approve small amounts for good cards, and records it so we can apply it later.', 'gateway>network>shop=stand-in yes', 'shop ok; gateway wait to replay'],
      ] },
    ],
  }),
  board: {
    load: 'About 3,000 authorizations a second at the busiest time, each answered in under 300 ms.',
    map: [
      'shop network gateway auth accounts',
      'note1 standin gateway auth holds',
      'files settle match risk limits',
      'note2 ledger disputes alerts .',
    ],
    zones: { 'Outside': ['rose', 'shop network'], 'Every day': ['violet', 'files settle match'] },
    boxes: {
      shop: ['client:Shop terminal', 'Tap or type', 'Gets yes or no'], network: ['client:Card network', 'Routes, about 1 s', 'Sends reversals and daily settlement files.'], gateway: ['edge:Network gateway', 'Message format', 'Dedupes by id'],
      auth: ['service:Authorizer', 'Under 300 ms', 'Controls, risk and balance checked, then one transaction that writes the hold.'], accounts: ['store:Accounts', 'PostgreSQL', 'Balance and holds'], holds: ['store:Holds', 'By auth id', 'Expire after days'],
      standin: ['service:Stand-in', 'When we are down', 'Simple rules'], risk: ['service:Risk score', 'Few ms', 'Past behaviour'], limits: ['cache:Card controls', 'In memory', 'Frozen, country'],
      files: ['store:Settlement files', 'Daily', 'The truth for money'], settle: ['service:Settlement', 'Batch', 'Match lines to holds'], match: ['service:Unmatched', 'To a person', 'No hold found'],
      ledger: ['store:Ledger', 'Rows only added', 'Two sides'], disputes: ['service:Disputes', 'Chargebacks', 'Weeks later'], alerts: ['service:Notify', 'Spend alerts', 'Push in seconds'],
    },
    notes: { note1: ['Unknown is a state', 'A lost answer leaves a hold. The reversal or the daily file decides.'], note2: ['Hold, then settle', 'Available drops now. Balance drops when the file says so.'] },
    lines: ['shop>network=250', 'network>gateway=a_77', 'gateway>auth=check', 'auth>limits=controls', 'auth>risk=score', 'auth>accounts=hold', 'accounts>holds=a_77', '.gateway>standin=too slow', '.network>files=daily', 'files>settle=lines', 'settle>holds=match', 'settle>ledger=post', '.settle>match=no hold', '.auth>alerts=spent 250', '.ledger>disputes=chargeback'],
    draw: [
      ['The request comes from outside', 'The card network routes it to us with a unique id and waits about a second. The gateway drops copies of the same id.', 'shop network gateway'],
      ['Decide in milliseconds', 'Card controls and limits from memory, a risk score, then one transaction that checks available money and writes a hold.', 'auth limits risk accounts holds'],
      ['When we cannot answer', 'Stand-in rules answer for us, and a lost answer is undone by a reversal.', 'standin note1'],
      ['Settle from the daily file', 'Each line is matched to its hold and posted to the ledger. Lines with no hold go to a person.', 'files settle match ledger note2'],
      ['After the sale', 'Spend alerts in seconds, and disputes weeks later as new ledger rows.', 'alerts disputes'],
    ],
  },
  ideas: [['Hold now, settle later', 'Available money drops at once. The real charge comes from the daily file.'], ['The id dedupes everything', 'Repeats, reversals and settlement lines all carry the authorization id.'], ['A timeout is not a no', 'An approved hold stays until a reversal or the file decides.'], ['Stand-in keeps cards working', 'Simple rules answer when we cannot, and we apply them afterwards.']],
  hard: sketch({
    label: 'An approval whose answer never arrives',
    map: ['shop net auth', '. . acct'],
    tall: ['shop net', 'auth acct'],
    boxes: { shop: 'client:Shop', net: 'client:Card network', auth: 'service:Authorizer', acct: ['cells:Available = 1000', ''] },
    wires: 'shop-net net-auth auth-acct',
    flows: [
      { name: 'Forget about it', steps: [
        ['We approve and hold 250', 'The answer is lost.', 'shop>net>auth>acct=hold 250 | !auth>net=lost', 'acct = 750'],
        ['The shop retries with a new id', 'We hold 250 again.', 'shop>net>auth>acct=hold 250', 'acct = 500'],
        ['500 held for one coffee', 'Until the first hold expires days later.', '', 'auth bad 250 stuck'],
      ] },
      { name: 'Reversal by id', steps: [
        ['We approve and hold 250', 'The answer is lost.', 'shop>net>auth>acct=hold a_77 | !auth>net=lost', 'acct = 750'],
        ['The network sends a reversal', 'For a_77, because it timed out on its side.', 'net>auth>acct=reverse a_77', 'acct = 1000'],
        ['The retry is a fresh decision', 'Only one hold stays.', 'shop>net>auth>acct=hold a_78', 'acct = 750'],
      ] },
    ],
  }),
  options: [['Hold, reverse by id, match the file', 'Right in every case', 'Holds and matching to keep', 'Always'], ['Charge at once, no holds', 'Simple', 'Wrong amounts, tips and cancellations break it', 'Never for cards'], ['Decline whenever unsure', 'No risk of overdraft', 'Angry users at every network hiccup', 'Only for very large amounts']],
  pick: 0,
  apis: [
    { verb: 'MSG', path: 'authorization request', title: 'From the card network', why: 'Sent in the network\'s own message format, shown here as JSON.', via: ['Network gateway', 'Authorizer'], ask: `{
  "auth_id": "a_77",
  "card": "tok_9",            // a token, never the full number here
  "amount": 25000,
  "currency": "INR",
  "merchant": { "category": "5814", "country": "IN" }
}`, get: `{ "auth_id": "a_77", "result": "approved", "code": "00" }`, rules: ['Answer within the time the network allows.', 'The same auth_id twice gets the same answer.'] },
    { verb: 'MSG', path: 'reversal', title: 'Undo a hold', why: 'The answer was lost, or the sale was cancelled.', via: ['Network gateway', 'Authorizer', 'Accounts'], ask: `{ "auth_id": "a_77", "amount": 25000 }`, get: `{ "result": "ok" }`, rules: ['A reversal for an unknown id is saved, in case the authorization arrives late.'] },
    { verb: 'PUT', path: '/v1/cards/{id}/controls', title: 'Card controls', why: 'The user freezes the card or blocks a country.', via: ['App API', 'Card controls'], ask: `{ "frozen": true }`, get: '200 OK', rules: ['Takes effect for the next authorization within a second.'] },
  ],
  tables: [
    { name: 'accounts', cols: [['id', 'bigint', 'PK'], ['balance', 'bigint'], ['held', 'bigint'], ['currency', 'text']], note: 'Available = balance - held. CHECK (balance - held >= -overdraft_limit).' },
    { name: 'holds', cols: [['auth_id', 'text', 'PK'], ['account_id', 'bigint', 'accounts'], ['amount', 'bigint'], ['status', 'text'], ['expires_at', 'timestamp']], note: 'status: held, reversed, settled, expired.' },
    { name: 'settlement_lines', cols: [['id', 'bigint', 'PK'], ['auth_id', 'text'], ['amount', 'bigint'], ['file_date', 'date'], ['matched', 'boolean']] },
  ],
  stores: [['PostgreSQL', 'Accounts, holds, ledger', 'One transaction checks available money and writes the hold'], ['In-memory cache', 'Card controls and limits', 'Checked on every authorization in microseconds'], ['Object storage', 'Raw settlement files', 'Kept as proof']],
  pitch: 'The card network sends each authorization with a unique id and waits about a second. We check card controls and limits from memory, get a risk score, then in one transaction check available money and write a hold. The same id twice gets the same answer. A lost answer is undone by a reversal for that id. If we are too slow, stand-in rules answer for us. Each day the settlement file is matched to holds and posted to the ledger, and lines with no hold go to a person.',
  tradeoffs: [['Holds with expiry', 'Charging at once', 'Two steps and a matching job'], ['Stand-in rules', 'Declining when we are slow', 'Some risk on small amounts while we are down'], ['Settlement file as the truth', 'Trusting our holds', 'Money moves a day later'], ['Controls in memory', 'A database read per authorization', 'A second of delay after the user freezes a card']],
  how: [
    ['Charge the balance', 'Subtract 250 when the card is used. Then the tip changes the amount and a cancelled sale needs a refund.'],
    ['Hold first', 'Lower available money now, and settle the real amount from the daily file.'],
    ['Use the id', 'Repeats get the same answer, and reversals find their hold.'],
    ['Answer in time', 'Controls in memory, a fast risk score, a short transaction, and stand-in rules for when we cannot.'],
    ['Match every day', 'Each settlement line to its hold. Anything left over goes to a person.'],
  ],
  oops: [
    ['Treating a network timeout as a decline', 'You may have approved and held. Wait for the reversal or the file.'],
    ['Keeping full card numbers in the authorizer', 'Use tokens, and keep the real numbers in a separate, locked-down vault.'],
    ['One slow database call per check', 'Controls and limits in memory, so only the hold touches the database.'],
  ],
  words: [
    ['Authorization', 'The yes or no at the moment of sale, with a hold on the money.'],
    ['Capture and settlement', 'The real charge, usually in a daily file, that turns a hold into a payment.'],
    ['Reversal', 'A message that undoes a hold.'],
    ['Stand-in processing', 'The network or our gateway answers by simple rules when the issuer cannot.'],
    ['Chargeback', 'The card holder disputes a charge and the money is pulled back.'],
  ],
  quiz: [
    ['We approved, but the answer was lost. What removes the hold?', ['A reversal for that authorization id', 'A new authorization', 'Nothing, it stays for ever'], 'The id ties the reversal to the hold.'],
    ['Why hold instead of charging at once?', ['The final amount can change, and money moves later', 'Holds are cheaper', 'Banks do not allow charges'], 'Tips, hotels and cancellations change the amount.'],
    ['Our database is too slow to answer in time. What keeps cards working?', ['Stand-in rules', 'A longer timeout', 'Declining everything'], 'Simple rules answer now, and we apply them afterwards.'],
  ],
  remember: ['Hold now, settle from the daily file.', 'The authorization id dedupes repeats and reversals.', 'A timeout is unknown, not a decline.'],
  questions: [
    ['How do you approve a hotel deposit that changes over the stay?', 'An incremental authorization adds to the same hold, using the same id chain. The final capture settles the total.'],
    ['How do fraud checks fit in under 300 ms?', 'Features are kept ready per card in memory, like last country and spend today. The model only scores, it does not query history at the moment of sale.'],
    ['What if a settlement line arrives with no hold?', 'Post it anyway, because the network says it happened, and flag it for a person. It may be a stand-in approval or an offline transaction.'],
  ],
  pushback: [
    ['Authorizations grow 10 times. What breaks first?', 'Hot accounts and the hold transaction. Keep the transaction tiny, shard accounts by id, and keep controls and risk features in memory so only one row is locked.'],
    ['Your main region goes down. Can cards still work?', 'Stand-in answers right away. A second region with a synchronous copy of accounts takes over, and stand-in decisions are applied to the balances afterwards.'],
    ['Which numbers do you alert on?', 'Answer time at p99 against the network limit, the approval rate compared with the same hour last week, the share of stand-in answers, and unmatched settlement lines.'],
  ],
  more: ['payments', 'wallet', 'idempotency', 'transactions'],
});
