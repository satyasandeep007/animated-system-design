lesson({
  id: 'notifications', title: 'Notification system', line: 'A worker crashes halfway. Retry without sending the message twice',
  idea: 'Sending is easy. The work is deciding who should get it, keeping urgent ones moving, and never annoying people.',
  problem: 'A crash between "sent" and "saved"',
  facts: [['3 lanes', 'urgent, normal and bulk, so a sale never delays a login code'], ['4 channels', 'push, SMS, email and in the app'], ['3 a.m.', 'is no time for a discount']],
  needs: [['Must have', 'Many channels', 'Push, SMS, email, in the app.'], ['Must have', 'Choices', 'People switch kinds and channels off.'], ['Must have', 'Urgent first', 'A login code within seconds.'], ['Must have', 'Not twice', 'Two equal messages look broken.'], ['Later', 'Campaigns', 'One message to millions, at a chosen time.'], ['Not now', 'Editor for texts', 'Templates live in code at first.']],
  targets: [['Login codes', '99% within 5 seconds', 'Someone is looking at the screen and waiting'], ['Others', 'Within some minutes', 'Late is fine, lost is not'], ['Safety', 'Nothing accepted is lost', 'A bank warning matters'], ['Respect', 'Never after someone has said no', 'It is also the law in many places']],
  size: { users: 50, writes: 5, reads: 1, size: 500, unit: 'bytes', write: 'Notifications', read: 'Sends', writeSays: 'Campaigns come in waves, so plan for the peak.', readSays: 'Outside companies limit how fast you may send.' },
  system: sketch({
    label: 'Architecture of a notification system. Press a box to read what it does.',
    map: ['orders api urgent push', 'login prefs normal sms', 'sale rules bulk email', '. . log user'],
    tall: ['orders login sale', '. api .', 'prefs rules log', 'urgent normal bulk', 'push sms email', '. user .'],
    boxes: {
      orders: ['client:Orders', 'Says "order 7 has shipped". It does not choose the channel.'], login: ['client:Login', 'Needs a code sent right now.'], sale: ['client:Campaigns', 'Millions at once.'],
      api: ['service:Notify API', 'Checks the request, saves it, and answers at once.'], rules: ['service:Rules', 'Who, which channel, which language, and is it night there?'], prefs: ['store:Choices', 'What each person wants, and their devices and addresses.'],
      urgent: ['queue:Urgent', 'Its own workers. Never waits behind others.'], normal: 'queue:Normal', bulk: ['queue:Bulk', 'Slow on purpose.'],
      push: ['service:Push sender', 'Apple and Google.'], sms: ['service:SMS sender', 'Costs money for each message.'], email: 'service:Email sender', log: ['store:Send log', 'One row per person, message and channel. It decides if something was already sent.'], user: ['client:Person', 'Has a phone, an inbox and little patience.'],
    },
    wires: 'orders-api login-api sale-api api-rules rules-prefs ?rules-urgent rules-normal ?rules-bulk urgent-push ?urgent-sms normal-push ?normal-email bulk-email ?push-log ?sms-log email-log ?push-user ?sms-user email-user',
    flows: [
      { name: 'An order ships', steps: [
        ['"Order 7 has shipped"', 'With a key made from the event: order-7-shipped.', 'orders>api=shipped', 'api ok saved'],
        ['What does this person want?', 'Push yes, email yes, SMS no. And it is afternoon there.', 'api>rules>prefs>rules=choices?', 'prefs ok push, email'],
        ['Two sends', 'Each goes its own way, so slow email does not hold up the push.', 'rules>normal=push + email', 'normal wait 2 jobs'],
        ['Off they go', 'The log is checked first, then the outside company is called.', 'normal>push>user=on its way | normal>email>user=details', 'push ok; email ok; user ok knows; normal -'],
      ] },
      { name: 'A login code', steps: [
        ['A person waits at the login', 'Marked as urgent.', 'login>api>rules=code', 'rules wait urgent'],
        ['Take the fast lane', 'Two million sale emails are waiting in the other one. It does not matter.', 'rules>urgent=code', 'urgent ok empty lane; bulk bad 2M waiting'],
        ['Send it', 'Quiet hours do not apply to a code the person asked for.', 'urgent>sms>user=481 902', 'sms ok; user ok 2 s'],
        ['No answer from the SMS company?', 'After some seconds use a second company. A code that comes twice is better than none.', '~urgent>sms>user=company 2', 'sms ok 2nd company'],
      ] },
      { name: 'A big sale', steps: [
        ['One request, two million people', 'It is cut into groups of 1,000.', 'sale>api>rules=2 million', 'rules wait 2,000 groups'],
        ['Leave people out', 'Those who said no, and those who already got two this week.', 'rules>prefs>rules=who wants it?', 'prefs ok 1.4M left'],
        ['Slowly, and at the right hour', 'Each person at 10 in the morning of their own time.', 'rules>bulk>email>user=in waves', 'bulk wait calm speed; email ok; user ok'],
      ] },
    ],
    faults: [
      { name: 'SMS company is down', steps: [
        ['Calls fail', 'The circuit breaker opens after a few.', '!urgent>sms=error', 'sms down company 1'],
        ['Switch', 'The second company takes over. This must be tested before you need it.', 'urgent>sms>user=company 2', 'sms ok company 2; user ok'],
      ] },
      { name: 'A dead address', steps: [
        ['The app was deleted', 'Google answers: this device does not exist.', '!normal>push=gone', 'push bad unknown device'],
        ['Remove it, do not try again', 'Trying again would never work, and too many errors make companies distrust you.', 'push>log=remove', 'push ok; log ok noted'],
      ] },
      { name: 'A loop sends too much', steps: [
        ['A bug: 40 messages to one person', 'All with different keys, so they look new.', '!orders>api>rules=40 in a minute', 'rules bad 40 in 1 min'],
        ['A limit per person stops it', 'At most 5 an hour, except urgent ones. And an alarm for us.', '', 'rules ok 5 sent, 35 not; user ok not angry'],
      ] },
    ],
  }),
  board: {
    load: 'About 3,000 messages a second on average, 9,000 at the busiest time. Campaigns come in waves.',
    map: [
      'orders api saved note1 night',
      'login api rules prefs prefs',
      'sale parts rules limits note2',
      'urgent normal bulk retry dead',
      'sms push mail log watch',
    ],
    zones: { 'Who sends': ['green', 'orders login sale'], 'Decide': ['blue', 'rules prefs limits note2'], 'Three lanes': ['rose', 'urgent normal bulk'] },
    boxes: {
      orders: ['client:Orders', 'Says what happened', '"Order 7 has shipped"'], login: ['client:Login', 'Needs it now', 'A code, good for 5 minutes'], sale: ['client:Campaigns', 'Two million people', 'Planned for tomorrow at 10'],
      api: ['service:Notify API', 'Answers 202 at once', 'Checks the request. The same key again gives the same answer, not a second message.'], saved: ['store:Requests', 'PostgreSQL', 'Saved before we answer'], night: ['service:Quiet hours', 'By local time', 'Holds it until 9 am, except urgent'],
      rules: ['service:Rules', 'Who, how, which language', 'Turns "shipped" into one message for each channel. Leaves out people who said no.'], prefs: ['store:Choices and devices', 'PostgreSQL, with a cache in front', 'What each person wants, addresses, and the tokens of their phones.'], limits: ['cache:Limits', 'Redis, by person', 'At most 3 offers a week'], parts: ['service:Splitter', '1,000 people at a time', 'Makes small jobs out of a big one'],
      urgent: ['queue:Urgent', 'Own workers', 'Login codes. Empty most of the time'], normal: ['queue:Normal', 'Within a minute', 'Orders and messages'], bulk: ['queue:Bulk', 'Slow on purpose', 'Offers and news'], retry: ['queue:Try again', '1, 5, 30 minutes', 'With a random extra time'], dead: ['queue:Gave up', 'People look at it', 'After 5 tries'],
      sms: ['service:SMS sender', 'Two companies', 'If one fails, use the other'], push: ['service:Push sender', 'Apple and Google', 'Deletes dead tokens'], mail: ['service:Email sender', 'Warm addresses', 'Watches complaints'], log: ['store:Send log', 'Cassandra, by person', 'One row for each message, person, channel'], watch: ['service:Reports', 'Sent, arrived, opened', 'Alarm when codes are late'],
    },
    notes: { note1: ['Why lanes?', 'A sale to 2 million people must never stand in front of a login code.'], note2: ['Sent twice?', 'Before each send, add a row to the send log. If it exists, stop.'] },
    lines: ['orders>api=shipped', 'login>api=code', 'sale>parts=offer', 'parts>rules=1,000 each', 'api>saved=save', 'api>rules=who?', '~rules>prefs=wants?', '~rules>limits=too many?', '.rules>night=too late?', 'rules>urgent=code', 'rules>normal=shipped', 'rules>bulk=offer', 'urgent>sms=code', 'normal>push=shipped', 'bulk>mail=offer', '.mail>log=sent', '.bulk>retry=failed', '.retry>dead=5 times', '.log>watch=numbers'],
    draw: [
      ['Say what happened', 'Other teams say what happened, not how to send it. We save it and answer at once.', 'orders login sale api saved'],
      ['Decide', 'Rules look at choices, language, quiet hours and limits. Many messages end here, and that is good.', 'rules prefs limits night parts'],
      ['Three lanes', 'Urgent, normal and bulk each have their own workers, so a sale never delays a login code.', 'urgent normal bulk note1'],
      ['Send', 'Each channel has its own sender. Before sending, a row in the send log makes sure that it happens only once.', 'sms push mail log note2'],
      ['When it fails', 'Try again later and later, then give up and show it to a person.', 'retry dead watch'],
    ],
  },
  ideas: [['Services say what, not how', '"Order shipped" goes in. Channel, language and time are decided in one place.'], ['Lanes', 'Separate queues and separate workers. One shared queue with priorities still blocks when all workers are busy.'], ['A key for each event', 'order-7-shipped. A retry of the order service cannot make a second message.'], ['Check the choice last', 'Someone may switch it off between the request and the send. Look again right before sending.']],
  hard: sketch({
    label: 'A worker sending one message through an outside company',
    map: ['queue worker company', '. log user'],
    tall: ['queue . log', '. worker .', 'company . user'],
    boxes: { queue: ['queue:Job 7', 'Comes back if nobody confirms it.'], worker: 'service:Worker', company: ['edge:SMS company', 'Outside our control.'], log: ['store:Send log', 'One row for job 7.'], user: 'client:Person' },
    wires: 'queue-worker worker-company worker-log company-user',
    flows: [
      { name: 'Send, then save', steps: [
        ['Take the job and send', 'The message goes out.', 'queue>worker>company>user=hello', 'user ok 1 message'],
        ['Crash before saving', 'We did send it, but nothing says so.', '!worker>log=crash', 'worker down; log - empty'],
        ['The job comes back', 'The next worker finds no row and sends again.', '!queue>worker>company>user=hello', 'user bad 2 messages; worker ok'],
      ] },
      { name: 'Save, then send', steps: [
        ['Save "sent" first', 'Then a crash.', 'queue>worker>log=sent', 'log ok sent; worker down crash'],
        ['The job comes back', 'The row says "sent", so it is skipped.', 'queue>worker>log=already sent', 'worker ok skipped'],
        ['The person got nothing', 'No doubles, but a lost message.', '', 'user bad 0 messages'],
      ] },
      { name: 'Claim and use a key', steps: [
        ['Claim the job', 'Insert a row with the state "sending". Only one worker can.', 'queue>worker>log=sending', 'log wait sending'],
        ['Send with our own id', 'The company remembers the id job-7.', 'worker>company>user=hello, job-7', 'company ok knows job-7; user ok 1 message'],
        ['Crash before saving', 'The worst moment again.', '!worker>log=crash', 'worker down; log wait sending'],
        ['Come back and send again', 'The company knows job-7 and does not send it a second time.', 'queue>worker>company=hello, job-7', 'worker ok; company ok same answer'],
        ['Now save', 'One message, and we know it.', 'worker>log=sent', 'log ok sent'],
        ['If the company takes no key', 'Then you must choose: maybe twice for a login code, maybe never for an advert.', '', 'company wait ask before buying'],
      ] },
    ],
  }),
  options: [['Claim and use a key', 'One message, even after a crash', 'The company must support it', 'Whenever you can'], ['Send, then save', 'Never lost', 'Now and then twice', 'Codes and warnings'], ['Save, then send', 'Never twice', 'Now and then lost', 'Adverts and tips']],
  apis: [
    { verb: 'POST', path: '/v1/notifications', title: 'Send something', why: 'For other services inside the company.', via: ['Notify API', 'Rules', 'Queue'], ask: `Idempotency-Key: order-7-shipped

{
  "user_id": "u_42",
  "kind": "order_shipped",
  "priority": "normal",
  "data": { "order_id": 7, "eta": "2027-01-06" },
  "expires_at": "2027-01-05T10:00:00Z"
}`, get: `202 Accepted
{ "id": "n_901", "status": "queued" }`, rules: ['The caller sends facts, not finished text. The template belongs to the kind.', 'After expires_at it is dropped. A login code from yesterday helps nobody.'] },
    { verb: 'PUT', path: '/v1/users/me/choices', title: 'Change my choices', why: 'What I want and how.', via: ['Gateway', 'Choices'], ask: `{
  "order_updates": { "push": true, "sms": false },
  "offers": { "push": false, "email": false },
  "quiet_hours": { "from": "22:00", "to": "08:00" }
}`, get: '200 OK', rules: ['Works at once, also for messages that are already waiting.', 'Every advert email has a link that does this in one click.'] },
    { verb: 'GET', path: '/v1/users/me/notifications', title: 'List in the app', why: 'The bell with the red dot.', via: ['Gateway', 'Send log'], ask: 'GET /v1/users/me/notifications?limit=20', get: `200 OK
{
  "unread": 3,
  "items": [{ "id": "n_901", "title": "On its way", "read": false }],
  "next_cursor": null
}`, rules: ['Always there, even if push is switched off.'] },
    { verb: 'POST', path: '/v1/webhooks/{company}', title: 'Hear from the company', why: 'Delivered, bounced, or marked as spam.', via: ['Gateway', 'Send log'], ask: '{ "message_id": "job-7", "event": "bounced" }', get: '200 OK', rules: ['Check the signature, because this address is public.', 'It may come twice and in any order.', 'A bounced address is not used again.'] },
  ],
  tables: [
    { name: 'notifications', cols: [['id', 'bigint', 'PK'], ['key', 'text'], ['user_id', 'bigint'], ['kind', 'text'], ['data', 'json'], ['expires_at', 'timestamp']], note: 'key is unique, so one event makes one notification.' },
    { name: 'sends', cols: [['notification_id', 'bigint', 'notifications'], ['channel', 'text'], ['status', 'text'], ['tries', 'int'], ['company_id', 'text']], note: 'Unique on (notification_id, channel). This is the claim.' },
    { name: 'choices', cols: [['user_id', 'bigint'], ['kind', 'text'], ['channel', 'text'], ['on', 'bool']] },
    { name: 'devices', cols: [['user_id', 'bigint'], ['token', 'text', 'PK'], ['last_ok', 'timestamp']], note: 'Tokens change. Remove those that stop working.' },
  ],
  stores: [['Postgres', 'Choices, devices, notifications', 'Clear rules and a unique key'], ['Kafka or SQS, one queue per lane', 'Jobs', 'Keeps lanes apart and retries'], ['Cassandra', 'Send log at a large size', 'Many writes, read by person and time'], ['Redis', 'Limits per person', 'Quick counting that ends by itself']],
  pitch: 'Services send an event with a key, not a finished message. Rules pick the channels from the choices of the person and put a job for each into one of three lanes, so login codes never wait behind a campaign. A worker claims the row, sends with our own id, then saves. If it crashes, the retry uses the same id and the person gets one message.',
  tradeoffs: [['Three lanes with their own workers', 'One queue', 'Some workers are idle at times'], ['Answer 202 at once', 'Wait for the result', 'The caller learns about a failure later'], ['Maybe twice for codes', 'Maybe never', 'Rarely someone gets two'], ['Rules in one place', 'Each service decides', 'This one service must be very reliable']],
  how: [
    ['Start with one line of code', 'sendMail() right after the order is saved. It works until the mail company is slow and your checkout waits.'],
    ['Put a queue in between', 'The order says "send this" and goes on. A worker does the sending and tries again if needed.'],
    ['More channels and more choices', 'Push, SMS, email, quiet hours, "no adverts please". Put these rules into one service, not into each team.'],
    ['A campaign blocks the login codes', '5 million adverts are in the queue and your code waits behind them. Make separate lanes with separate workers.'],
    ['The same message comes twice', 'A worker sent it and crashed before saving. Give each message a key, and give the key to the mail company as well.'],
    ['Companies have limits and break down', 'Send no faster than they allow, and have a second one for important messages.'],
  ],
  oops: [
    ['One queue with priorities', 'If all workers are busy with slow adverts, a high priority does not help. Separate workers do.'],
    ['Checking the choice of the user only at the start', 'They may switch it off while the message waits. Check again just before sending.'],
    ['"Each message is delivered exactly once"', 'You cannot promise that over a company you do not control. Say how you get close, with a key.'],
  ],
  words: [
    ['Fan-out', 'One event becomes many messages: one for each person and channel.'],
    ['Dead letter queue', 'Where messages go that failed too many times.'],
    ['Priority queue', 'Here: separate queues, so login codes never wait behind adverts.'],
    ['Exponential backoff', 'Waiting longer after each failed try.'],
    ['Device token', 'The address of an app on one phone. Apple (APNs) or Google (FCM) gives it out.'],
  ],
  quiz: [
    ['Why do login codes get their own workers?', ['So a campaign cannot hold them up', 'Because they are longer', 'To save money'], 'A code that comes after ten minutes is worthless.'],
    ['The order service sends the same request twice. How many messages go out?', ['One, because of the key', 'Two', 'None'], 'order-7-shipped is unique, so the second one is ignored.'],
    ['For an advert, which is better after a crash?', ['Maybe not sending it', 'Maybe sending it twice', 'Stopping all sends'], 'Nobody misses an advert, but two of them annoy.'],
  ],
  remember: ['Services say what happened, not how to tell people.', 'Separate lanes for urgent and mass messages.', 'A key stops doubles.'],
  questions: [
    ['How do you send to two million people at 9 am?', 'Cut the list into groups the evening before, spread them over some minutes, and respect the limit of each company. A little random delay also spares your own servers when everybody taps.'],
    ['How do you know that a push has arrived?', 'You only know that Apple or Google took it. The app can report when it was shown or opened.'],
    ['How do you stop ten messages about one thing?', 'Wait a minute and join them: "Asha and 9 others liked your photo". Use one key for each person and photo.'],
    ['How do you test templates in 12 languages?', 'Render every template with example data in the build, and fail if a value is missing or a text is too long for an SMS.'],
  ],
  pushback: [
    ['Volume grows 10 times. What breaks first?', 'The outside providers, not our servers. Email and SMS companies have rate limits. Keep a queue per provider and per priority, send at the rate they allow, and move to a second provider when one is slow. Login codes go first, marketing goes last.'],
    ['A provider says "sent", but users never get the SMS. How do you find out?', 'Track delivery reports from the provider and, for login codes, how many users type the code in. A drop in that share for one country and one provider is your alarm. Move that route to another provider.'],
    ['How do you avoid sending a promotion twice to 10 million people after a crash?', 'Give each message a key made of campaign and user, save it before sending, and skip keys that were already sent. A provider can still send twice in rare cases, so this is best effort, which is fine for marketing.'],
    ['What does the law ask of you here?', 'Consent and a way to opt out of marketing, quiet hours, and in India registered templates and sender ids for SMS. Keep these rules in one place that every channel asks before it sends, and keep a record of what was sent to whom.'],
  ],
  more: ['queues', 'idempotency', 'rate-limiting', 'circuit-breaker'],
});
