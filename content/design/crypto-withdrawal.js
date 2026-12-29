lesson({
  id: 'crypto-withdrawal', title: 'Crypto withdrawal', line: 'Send coins to an address on a blockchain. There is no undo button.',
  idea: 'A blockchain transfer cannot be taken back, and the network may take minutes to agree. So check everything before signing, sign each withdrawal once, and wait for enough confirmations before calling it done.',
  problem: 'A retry that sends the coins twice',
  facts: [['0', 'ways to reverse a transfer once it is on the chain'], ['12', 'confirmations, for example, before a withdrawal counts as final on some chains'], ['1 nonce', 'per transaction from a hot wallet, so two can never both spend the same slot']],
  needs: [['Must have', 'Withdraw', 'Coins leave a user balance for an outside address.'], ['Must have', 'Checks', 'Address format, risk screening and limits before signing.'], ['Must have', 'Status', 'Pending, broadcast, confirmed, failed, with the transaction hash.'], ['Must have', 'Never twice', 'A crash or retry must not send the coins again.'], ['Later', 'Many chains', 'Each chain has its own rules and speed.'], ['Not now', 'Our own node software', 'We use node providers at first.']],
  targets: [['Safety', 'No double send, no send to a blocked address', 'Coins cannot come back'], ['Speed', 'Broadcast within a minute for small amounts', 'Large ones may wait for a person'], ['Truth', 'Final only after enough confirmations', 'A block can be dropped by a reorg'], ['Keys', 'Private keys never in app servers', 'A leaked key empties the wallet']],
  size: { users: 2, writes: 1, reads: 5, size: 2, unit: 'KB', write: 'Withdrawals', read: 'Status checks', writeSays: 'Small. Tens a second at most. Safety is everything.', readSays: 'People refresh while they wait for confirmations.' },
  system: sketch({
    label: 'Architecture of a crypto withdrawal system. Press a box to read what it does.',
    map: ['app api ledger risk', 'queue signer keys node', 'watcher chain . alerts'],
    tall: ['app api ledger', 'risk queue signer', 'keys node chain', 'watcher alerts .'],
    boxes: {
      app: ['client:Exchange app', 'The user enters an address, a chain and an amount.'], api: ['edge:Withdraw API', 'Checks the login, a second factor and the idempotency key.'], ledger: ['store:Ledger', 'Moves the amount from the user balance to "withdrawal pending" first.'],
      risk: ['service:Risk checks', 'Address format, blocked lists, limits, and a person for large amounts.'], queue: ['queue:Withdrawals', 'One job per withdrawal, in order per hot wallet.'], signer: ['service:Signer', 'Builds the transaction with the next nonce and asks for a signature.'],
      keys: ['state:Key vault', 'Holds the private keys in special hardware. Signs, never shows the key.'], node: ['service:Chain nodes', 'Send our signed transaction to the network.'], chain: ['client:Blockchain', 'Not ours. Agrees on blocks every few seconds or minutes.'],
      watcher: ['service:Watcher', 'Reads every new block and counts confirmations.'], alerts: ['service:Notify', 'Tells the user: sent, then final.'],
    },
    wires: 'app-api api-ledger api-risk risk-queue queue-signer signer-keys signer-node node-chain chain-watcher watcher-ledger ?watcher-alerts',
    flows: [
      { name: 'Withdraw', steps: [
        ['Send 0.5 to an address', 'With a key for this request and a second factor.', 'app>api=0.5 to 0xab..', 'api ok checked'],
        ['Hold the coins first', 'User balance minus 0.5, pending plus 0.5. Now they cannot be spent twice.', 'api>ledger=hold 0.5', 'ledger ok pending'],
        ['Check the address', 'Right format for this chain, not on a blocked list, under the daily limit.', 'api>risk=check', 'risk ok passed'],
        ['Build and sign once', 'The next nonce of the hot wallet is saved with the withdrawal before signing.', 'risk>queue>signer>keys>signer=nonce 841', 'keys ok signed; signer ok hash 0x9f..'],
        ['Broadcast', 'The signed transaction goes to the network.', 'signer>node>chain=tx 0x9f..', 'chain wait in the pool'],
      ] },
      { name: 'Confirm', steps: [
        ['It lands in a block', 'One confirmation. Not final yet.', 'chain>watcher=block 1', 'watcher wait 1 of 12'],
        ['More blocks on top', 'Each new block makes it harder to undo.', 'chain>watcher=block 12', 'watcher ok 12 of 12'],
        ['Final', 'Pending goes out of the books. The user hears about it.', 'watcher>ledger=settle | watcher>alerts=done', 'ledger ok settled; alerts ok'],
      ] },
    ],
    faults: [
      { name: 'Crash after broadcast', steps: [
        ['The signer dies', 'The transaction may or may not have reached the network.', '!signer>node=sent?', 'signer down'],
        ['Never sign a new one', 'A new signature with a new nonce would send the coins a second time.', '', 'signer ok same tx only'],
        ['Look it up and rebroadcast', 'Ask the node for hash 0x9f... Sending the same signed bytes again is safe.', 'signer>node>chain=same tx again', 'chain ok one transfer'],
      ] },
      { name: 'A reorg drops the block', steps: [
        ['Two blocks fight', 'The network picks the other one. Our transaction is back in the pool.', '!chain>watcher=block gone', 'watcher bad 0 confirmations'],
        ['Count again', 'Not final until enough blocks again. This is why we wait.', 'chain>watcher=new block', 'watcher wait 1 of 12'],
      ] },
      { name: 'Stuck in the pool', steps: [
        ['The fee was too low', 'The network is busy, and nobody picks our transaction.', '~chain>watcher=no block', 'chain wait 30 min'],
        ['Replace it, same nonce', 'Send the same transfer again with the same nonce and a higher fee. Only one of them can ever be mined.', 'signer>node>chain=same nonce, more fee', 'chain ok mined'],
      ] },
    ],
  }),
  board: {
    load: 'Tens of withdrawals a second at most. Every one moves real value that cannot come back.',
    map: [
      'app api ledger ledger risk',
      'keys api queue signer vault',
      'note1 nonces node chain cold',
      'note2 alerts watcher watcher .',
    ],
    zones: { 'Not ours': ['rose', 'chain'], 'Keys': ['violet', 'vault cold'] },
    boxes: {
      app: ['client:Exchange app', 'Address, chain, amount', 'With a second factor'], api: ['edge:Withdraw API', 'Login, 2FA, key', 'New addresses wait a day before the first withdrawal.'], keys: ['store:Request keys', 'Unique', 'One withdrawal per tap'],
      ledger: ['store:Ledger', 'PostgreSQL', 'User minus, pending plus, in one transaction before anything leaves.'], risk: ['service:Risk checks', 'Screening, limits', 'Large ones wait for a person'], queue: ['queue:Withdrawals', 'Per hot wallet', 'In nonce order'],
      signer: ['service:Signer', 'Builds the transaction', 'Saves nonce and hash first'], vault: ['state:Hot wallet keys', 'Hardware module', 'Signs, never exports'], cold: ['state:Cold wallet', 'Offline', 'Most of the coins'], nonces: ['store:Nonces', 'Per hot wallet', 'Next slot, taken once'],
      node: ['service:Chain nodes', 'Two providers', 'Broadcast and read'], chain: ['client:Blockchain', 'Not ours', 'Blocks, fees, reorgs'], watcher: ['service:Watcher', 'Every block', 'Counts confirmations, notices reorgs, settles the ledger.'], alerts: ['service:Notify', 'Sent, then final', 'With the hash'],
    },
    notes: { note1: ['Hot and cold', 'Keep a small float hot. Refill it from cold storage, with people signing.'], note2: ['Unknown is a state', 'After a crash, look up the saved hash. Never sign again.'] },
    lines: ['app>api=withdraw', 'api>keys=new?', 'api>ledger=hold', 'api>risk=check', 'risk>queue=approved', 'queue>signer=next', 'signer>nonces=take 841', 'signer>vault=sign', 'signer>node=broadcast', 'node>chain=tx', '.chain>watcher=blocks', 'watcher>ledger=settle', '.watcher>alerts=final', '.cold>vault=refill'],
    draw: [
      ['Hold first', 'The amount moves to a pending ledger account before any check or signature, so it cannot be spent twice.', 'app api keys ledger'],
      ['Check before it is too late', 'Address format, screening against blocked lists, limits, and a person for large amounts. After signing there is no undo.', 'risk queue'],
      ['Sign once, with one nonce', 'The signer takes the next nonce, saves it and the hash with the withdrawal, and only then asks the key vault to sign.', 'signer nonces vault cold note1'],
      ['Broadcast and watch', 'Two node providers send and read. The watcher counts confirmations and notices when a block is dropped.', 'node chain watcher alerts note2'],
    ],
  },
  ideas: [['Hold, then sign', 'Money is taken from the balance into pending first. Every later step can fail without the user spending it twice.'], ['One nonce, one signature', 'The saved nonce and hash are the idempotency key of the chain. A retry sends the same bytes, never a new transaction.'], ['Final means enough blocks', 'One confirmation can disappear in a reorg. Wait for the number of blocks the chain needs for this amount.'], ['Keys live in hardware', 'App servers ask a vault to sign. Most coins sit in cold storage that is offline.']],
  hard: sketch({
    label: 'A signer that crashes after broadcasting',
    map: ['signer node chain', 'db . .'],
    tall: ['signer node', 'db chain'],
    boxes: { signer: 'service:Signer', node: 'service:Chain node', chain: ['client:Blockchain', 'Once it is mined, it is final.'], db: ['store:Withdrawal row', 'What we saved before the crash.'] },
    wires: 'signer-node node-chain signer-db',
    flows: [
      { name: 'Sign again', steps: [
        ['Sign and broadcast tx A', 'Nonce 841. Then the signer crashes before saving the hash.', 'signer>node>chain=tx A', 'chain wait tx A'],
        ['A retry job sees "not sent"', 'It builds a new transaction with nonce 842.', '!signer>node>chain=tx B, nonce 842', 'chain bad A and B'],
        ['Both are mined', 'The user gets the coins twice. Nobody can take them back.', '', 'chain bad 1.0 sent, not 0.5'],
      ] },
      { name: 'Save first, then send the same bytes', steps: [
        ['Save nonce and hash first', 'Before broadcast, the row holds nonce 841 and hash 0x9f...', 'signer>db=nonce 841, 0x9f', 'db ok saved'],
        ['Broadcast, then crash', 'Did it reach the network? We do not know.', 'signer>node>chain=tx A', 'signer down; chain wait tx A'],
        ['Look it up', 'The retry finds the saved hash and asks the node about it.', 'db>signer>node=0x9f known?', 'node ok in pool'],
        ['Send the same bytes again', 'Even if it was lost, the same nonce can only be mined once.', 'signer>node>chain=same tx A', 'chain ok one transfer'],
      ] },
    ],
  }),
  options: [['Save nonce and hash, resend the same bytes', 'One transfer, whatever happens', 'More state to keep', 'Always'], ['Check the chain, then sign again', 'Simple', 'A slow node says "not found" and you send twice', 'Never'], ['A person approves every retry', 'Very safe', 'Slow, and people make mistakes too', 'Only for very large amounts']],
  pick: 0,
  apis: [
    { verb: 'POST', path: '/v1/withdrawals', title: 'Withdraw', why: 'The only call that sends value outside.', via: ['Withdraw API', 'Ledger', 'Risk checks', 'Withdrawals'], ask: `Idempotency-Key: wd-7-1
X-2FA: 481902

{
  "asset": "ETH",
  "network": "ethereum",
  "amount": "0.5",
  "address": "0xab..."
}`, get: `202 Accepted
{ "id": "wd_31", "status": "pending" }`, rules: ['Amounts as strings or in the smallest unit, never floats.', 'The address is checked for this network. A valid address on the wrong network loses the coins.', 'New addresses can be held for a day after they are added.'] },
    { verb: 'GET', path: '/v1/withdrawals/{id}', title: 'Status', why: 'What the user sees while waiting.', via: ['Withdraw API', 'Ledger'], ask: 'GET /v1/withdrawals/wd_31', get: `200 OK
{
  "id": "wd_31",
  "status": "broadcast",
  "tx_hash": "0x9f...",
  "confirmations": 4,
  "needed": 12
}`, rules: ['Statuses: pending, approved, broadcast, confirmed, failed.', 'A confirmed one can go back to broadcast after a reorg, until it is final.'] },
    { verb: 'POST', path: '/v1/withdrawals/{id}/approve', title: 'Approve', why: 'A person approves a large withdrawal.', via: ['Admin API', 'Risk checks'], ask: `{ "reviewer": "u_3", "note": "known customer" }`, get: `200 OK
{ "id": "wd_31", "status": "approved" }`, rules: ['Two different people for the largest amounts.', 'Every approval is logged.'] },
  ],
  tables: [
    { name: 'withdrawals', cols: [['id', 'bigint', 'PK'], ['user_id', 'bigint'], ['asset', 'text'], ['network', 'text'], ['amount', 'numeric'], ['address', 'text'], ['status', 'text'], ['key', 'text']], note: 'key is unique. The amount is in the smallest unit of the asset.' },
    { name: 'chain_txs', cols: [['withdrawal_id', 'bigint', 'withdrawals'], ['wallet', 'text'], ['nonce', 'bigint'], ['tx_hash', 'text'], ['fee', 'numeric'], ['confirmations', 'int']], note: 'Unique on wallet and nonce. Saved before broadcast. A fee bump adds a row with the same nonce.' },
    { name: 'address_book', cols: [['id', 'bigint', 'PK'], ['user_id', 'bigint'], ['network', 'text'], ['address', 'text'], ['usable_from', 'timestamp']], note: 'A new address can only be used after a waiting period.' },
  ],
  stores: [['PostgreSQL', 'Ledger, withdrawals, nonces', 'Transactions and unique keys keep each nonce used once'], ['Hardware key module', 'Hot wallet keys', 'Keys never leave it'], ['A queue per hot wallet', 'Withdrawals to sign', 'Nonces must be used in order']],
  pitch: 'A withdrawal first moves the amount to a pending ledger account, then passes address, screening and limit checks, with a person for large amounts. The signer takes the next nonce of the hot wallet, saves it and the transaction hash, and only then signs in a hardware vault and broadcasts. After a crash we look up the saved hash and resend the same bytes, never a new transaction. A watcher counts confirmations, handles reorgs, and settles the ledger when the withdrawal is final.',
  tradeoffs: [['Wait for many confirmations', 'Call it done at the first block', 'Users wait minutes'], ['Hold coins in pending first', 'Take them only when final', 'Two ledger steps for each withdrawal'], ['A small hot wallet', 'All coins online', 'Refills from cold storage need people'], ['Two node providers', 'One', 'More to run, but one outage does not stop withdrawals']],
  how: [
    ['Start with one call', 'Sign and send from the app server, then mark it done. A crash in between, and nobody knows if coins left.'],
    ['Hold first', 'Move the amount to pending before anything else, so the user cannot spend it twice while we work.'],
    ['Check before signing', 'Address for the right network, screening, limits, waiting period for new addresses. After signing it is too late.'],
    ['Make signing safe to repeat', 'One nonce per withdrawal, saved with the hash before broadcast. A retry resends the same bytes.'],
    ['Protect the keys', 'A hardware vault signs. Most coins stay in cold storage, and a person refills the hot wallet.'],
    ['Wait for the chain', 'Count confirmations, handle reorgs, and bump the fee with the same nonce when stuck.'],
  ],
  oops: [
    ['Building a new transaction on every retry', 'A new nonce means a second transfer. Save the first one and send the same bytes again.'],
    ['Calling it done after one block', 'A reorg can drop that block. Wait for the confirmations this chain and amount need.'],
    ['Keeping private keys in a config file', 'Use a hardware vault, and keep most coins offline.'],
    ['Checking only the address format', 'A valid address on the wrong network loses the coins. Check network and address together, and screen it.'],
  ],
  words: [
    ['Nonce', 'A counter per sending address. Each number can be used by one mined transaction only.'],
    ['Confirmation', 'A block on top of the one with your transaction. More means harder to undo.'],
    ['Reorg', 'The network switches to another chain of blocks, so recent blocks disappear.'],
    ['Hot and cold wallet', 'Hot is online and signs quickly. Cold is offline and holds most of the value.'],
    ['Fee bump', 'Sending the same transfer with the same nonce and a higher fee, so it gets picked.'],
  ],
  quiz: [
    ['The signer crashed after broadcast. What is the safe retry?', ['Resend the same signed transaction', 'Sign a new one', 'Give the coins back to the user'], 'Same nonce, same bytes. It can only be mined once.'],
    ['Why wait for 12 confirmations?', ['A recent block can disappear in a reorg', 'The node is slow', 'To save fees'], 'More blocks on top make it practically final.'],
    ['When do you take the coins from the user balance?', ['Before any check or signature, into pending', 'After the transfer is final', 'Never, the chain does it'], 'So they cannot be spent twice while we work.'],
  ],
  remember: ['Hold in pending, then check, then sign.', 'One nonce and one hash per withdrawal, saved before broadcast.', 'Final means enough confirmations.'],
  questions: [
    ['A withdrawal is stuck for an hour because the fee was too low. What do you do?', 'Send the same transfer with the same nonce and a higher fee. Only one can be mined. Later withdrawals from that hot wallet wait behind it, which is why each wallet has its own queue.'],
    ['How do you send many withdrawals at once if nonces must be in order?', 'Use several hot wallets, each with its own queue, and spread withdrawals across them. Or batch many payouts into one transaction on chains that allow it.'],
    ['How do you refill the hot wallet safely?', 'A job sees the hot balance below a level and creates a request. People approve and sign it from cold storage, so the hot wallet never holds more than a day or so of withdrawals.'],
    ['What does the law ask of you here?', 'In many countries, information about sender and receiver must travel with larger transfers, and addresses must be screened against sanctions lists. Collect this before signing, because after signing it is too late.'],
  ],
  pushback: [
    ['Withdrawals grow 10 times. What breaks first?', 'One hot wallet, because nonces force one-at-a-time order. Add more hot wallets with their own queues, batch payouts where the chain allows it, and keep enough float in each.'],
    ['One node provider goes down. What happens?', 'Broadcast and reading both stop if you rely on it. Use two providers, broadcast to both, and let the watcher compare their blocks, so one wrong or slow provider is noticed.'],
    ['How do you add a new chain without risk?', 'Behind a flag, with small limits and a person approving every withdrawal at first. Watch reorg depth and confirmation times on that chain for weeks before you raise limits.'],
    ['Which numbers do you alert on?', 'Withdrawals broadcast but not mined after a normal time, the hot wallet balance against its level, any difference between our ledger and the chain balance, and reorgs deeper than usual.'],
  ],
  more: ['idempotency', 'wallet', 'transactions', 'leader-election'],
});
