lesson({
  id: 'idempotency', title: 'Idempotency', line: 'Pay twice by accident? Never',
  idea: 'Networks lose replies, so clients retry. Give each action its own key, and doing it again returns the first result.',
  stage: sketch({
    label: 'A payment request that is sent twice',
    map: ['app api bank', '. keys .'],
    boxes: { app: ['client:Phone', 'Creates one key when the user presses Pay, and sends the same key on every retry.'], api: 'service:Payments', keys: ['store:Saved keys', 'Key, status and the reply. The key column is unique, so two requests cannot both insert it.'], bank: ['service:Bank', 'Outside our control.'] },
    wires: 'app-api api-keys api-bank',
    flows: [
      { name: 'Without a key', steps: [
        ['Pay 50', 'The request arrives and the bank takes the money.', 'app>api>bank=50', 'bank wait 50 taken'],
        ['The reply is lost', 'The phone went into a tunnel. The user sees an error.', '!api>app=lost', 'app bad did it work?'],
        ['Press Pay again', 'To the server this is a brand new request.', '!app>api>bank=50', 'bank bad 100 taken'],
      ] },
      { name: 'With a key', steps: [
        ['Pay 50 with key K1', 'First save the key. This insert can only succeed once.', 'app>api>keys=K1', 'keys wait K1 started'],
        ['Then charge', 'The bank gets the same key, so it can protect itself too.', 'api>bank=50, K1', 'bank ok 50 taken'],
        ['Save the reply with the key', 'Now K1 has an answer.', 'api>keys=paid', 'keys ok K1 paid'],
        ['The reply is lost', 'The same bad luck.', '!api>app=lost', 'app bad did it work?'],
        ['Press Pay again, same key', 'K1 is found. The saved reply is returned and the bank is not called.', 'app>api>keys=K1', 'keys ok K1 found; bank ok 50 taken'],
        ['The user sees one payment', 'Exactly what they wanted.', 'keys>api>app=paid', 'app ok paid once'],
      ] },
      { name: 'Two at once', steps: [
        ['A double tap', 'Two requests with K1 arrive in the same moment.', 'app>api=K1 | app>api=K1', 'api wait 2 requests'],
        ['Only one insert wins', 'The unique column stops the second one.', 'api>keys=insert K1', 'keys wait K1 started'],
        ['The second is told to wait', 'It gets "409, still working" and asks again in a second.', '!api>app=409', 'app wait try again'],
      ] },
    ],
  }),
  points: [
    ['Idempotent', 'Doing it once or five times leaves the same result. Setting a price is. Adding 10 to a price is not.'],
    ['Who makes the key', 'The client, once per intention. A key made by the server cannot recognise a retry.'],
    ['Same key, different body', 'Refuse it. Save a hash of the request to notice.'],
    ['How long to keep it', 'At least as long as anyone may retry. A day or more is common.'],
  ],
  use: ['Payments, orders and anything else that must not repeat', 'Consumers of a queue, using the message id as the key', 'Webhooks, which are often sent more than once'],
  avoid: ['Checking for the key and then inserting it in two steps. Both requests can pass the check', 'Keeping keys only in a cache that can forget', 'Making a new key for each retry'],
  say: 'The client sends an idempotency key. I insert it with a unique constraint before doing anything, so only one request can go on. I save the reply with the key and return it for retries. The same key goes to the bank.',
  code: { title: 'Claim the key in one step', text: `INSERT INTO idempotency_keys (key, request_hash, status)
VALUES ('K1', 'a91f...', 'started')
ON CONFLICT (key) DO NOTHING;
-- 1 row inserted: we are first, do the work, then save the reply
-- 0 rows: someone was here before. Read the row:
--   paid     return the saved reply
--   started  return 409, still working` },
  questions: [
    ['What if we crash after the bank call and before saving?', 'The key says "started". A recovery job asks the bank what happened to K1 and then saves the answer. Never guess.'],
    ['Which HTTP methods are idempotent?', 'GET, PUT and DELETE should be. POST and PATCH are not by default, so add a key.'],
    ['Is a unique order number enough?', 'Often yes. Any natural value that names the intention can be the key.'],
  ],
  more: ['payments', 'queues', 'outbox', 'transactions'],
});
