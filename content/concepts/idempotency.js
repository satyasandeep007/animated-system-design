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
  story: [
    ['🛗', 'The lift button', 'You press it five times because you are in a hurry. The lift still comes only once.'],
    ['🍕🍕', 'The pizza call', 'The line breaks while you order. Did they hear you? You call again, and two pizzas arrive.'],
    ['🎫', 'A number helps', 'Next time you say "this is order 88". On the second call they say "we have 88 already, it is on its way".'],
  ],
  link: 'The lift button is an idempotent action. Order 88 is an idempotency key, and it lets you safely try again.',
  why: 'When an answer does not come, you cannot know if the request was lost or only the reply. So you try again. For reading that is harmless. For paying it may take money twice. Idempotency means: doing it again changes nothing more, so trying again is always safe.',
  how: [
    ['The client makes a key', 'One random key for each action the user takes. Every retry of that action sends the same key.'],
    ['The server claims it', 'INSERT the key into a table where it must be unique. Worked? You are the first. Clash? Somebody already has it.'],
    ['Do the work once', 'Only the first one charges the card. The result is saved next to the key.'],
    ['Repeat gets the old answer', 'The second request finds the key and returns the saved result, without doing the work.'],
    ['Still running?', 'If the first has not finished, answer 409 or let the second wait a little.'],
  ],
  example: ['A lost reply', ['0 s: the phone sends "pay 500" with key K1.', '1 s: the card is charged and K1 is saved with "paid".', '1 s: the reply gets lost in a tunnel.', '5 s: the phone sends the same request again, with K1.', 'The server finds K1 and answers "paid". 500 was taken once, not 1,000.']],
  real: [
    ['Stripe and other payment APIs', 'Accept a header named Idempotency-Key and remember it for at least a day.'],
    ['Queue workers', 'A job can come twice, so the worker notes which ones are done.'],
    ['PUT and DELETE', 'By their nature safe to repeat: setting a name to "Asha" twice is still "Asha".'],
  ],
  words: [
    ['Idempotent', 'Doing it twice has the same effect as doing it once.'],
    ['Idempotency key', 'A unique text that marks one action over all its retries.'],
    ['Deduplicate', 'Find repeats and drop them.'],
  ],
  oops: [
    ['A new key on every retry', 'Then each try looks like a new action. Make the key when the user presses the button.'],
    ['First SELECT, then INSERT', 'Two requests can both find nothing. Let the unique column decide.'],
    ['"Idempotent means the same answer"', 'It is about the effect. A second DELETE may answer 404, and that is fine.'],
  ],
  quiz: [
    ['Which one is not idempotent by nature?', ['Add 10 to the balance', 'Set the balance to 100', 'Delete order 7'], 'Adding twice gives 20. Setting and deleting twice ends in the same state.'],
    ['The same key arrives with a different amount. What should the server do?', ['Refuse it with an error', 'Charge the new amount', 'Charge both'], 'It is a mistake in the client. Guessing would be dangerous.'],
    ['Who should make the key?', ['The client', 'The database', 'The load balancer'], 'Only the client knows that the second request is a retry of the first.'],
  ],
  remember: ['No answer does not mean it failed.', 'One key for one action, the same on every retry.', 'A unique column decides who is first.'],
  questions: [
    ['What if we crash after the bank call and before saving?', 'The key says "started". A recovery job asks the bank what happened to K1 and then saves the answer. Never guess.'],
    ['Which HTTP methods are idempotent?', 'GET, PUT and DELETE should be. POST and PATCH are not by default, so add a key.'],
    ['Is a unique order number enough?', 'Often yes. Any natural value that names the intention can be the key.'],
  ],
  more: ['payments', 'queues', 'outbox', 'transactions'],
});
