lesson({
  id: 'realtime', title: 'Realtime updates', line: 'Polling, long polling, SSE and WebSockets',
  idea: 'HTTP lets the client ask. Realtime is about letting the server speak first.',
  stage: sketch({
    label: 'A phone and a server exchanging updates in four ways',
    map: ['phone server events'],
    boxes: { phone: 'client:Phone', server: ['service:Server', 'With open connections, each server remembers who is connected to it.'], events: ['queue:New events', 'A pub/sub channel. It tells the right server that something happened for one of its users.'] },
    wires: 'phone-server server-events',
    flows: [
      { name: 'Polling', steps: [
        ['Anything new?', 'The phone asks every 5 seconds.', 'phone>server>phone=no', 'server - 1st ask'],
        ['Anything new?', 'Almost every answer is no. Battery and servers work for nothing.', 'phone>server>phone=no', 'server wait 2nd ask'],
        ['A message arrives', 'It waits here until the next question.', 'events>server=hi', 'server wait holding hi'],
        ['Now it gets it', 'Up to 5 seconds late. Simple, and fine for a build status.', 'phone>server>phone=hi', 'phone ok a bit late'],
      ] },
      { name: 'Long polling', steps: [
        ['Ask, and the server holds on', 'It does not answer until there is news or about 30 seconds pass.', '~phone>server=anything new?', 'server wait holding it open'],
        ['News arrives', 'The waiting request is answered at once.', 'events>server>phone=hi', 'phone ok at once; server -'],
        ['Ask again', 'Works everywhere, but every message costs a new request.', '~phone>server=anything new?', 'server wait holding it open'],
      ] },
      { name: 'SSE', steps: [
        ['Open one stream', 'A normal HTTP reply that never ends. Only the server talks.', 'phone>server=open', 'server ok streaming'],
        ['Events flow down', 'Good for feeds, prices, progress bars and AI answers.', 'events>server>phone=price 101', 'phone ok 101'],
        ['The connection drops', 'The browser reconnects alone and says which event it saw last, so nothing is missed.', 'phone>server=after event 57', 'server ok resumes at 58'],
      ] },
      { name: 'WebSocket', steps: [
        ['Upgrade the connection', 'It starts as HTTP and becomes an open line in both directions.', 'phone>server=upgrade', 'server ok connected'],
        ['The phone talks', 'No headers each time, only a tiny message.', 'phone>server>events=typing...', 'events ok'],
        ['The server talks', 'At any moment, with no question first. This is what chat and games need.', 'events>server>phone=hello', 'phone ok hello'],
      ] },
    ],
  }),
  points: [
    ['Polling', 'Easiest. Late by up to one interval, and most requests are wasted.'],
    ['SSE', 'One way, server to client, over plain HTTP. Reconnects by itself.'],
    ['WebSocket', 'Two ways and very light per message. You handle reconnects and missed messages yourself.'],
    ['Finding the user', 'With many servers, keep a map of user to server, or use pub/sub so every server hears what its users need.'],
  ],
  use: ['Polling when a delay of a minute is fine', 'SSE when only the server has news', 'WebSocket when both sides send often, such as chat, games and shared editing'],
  avoid: ['WebSockets for something that changes once an hour', 'Trusting the connection as storage. Save the message first, then push it', 'All clients reconnecting in the same second after a restart. Add a random wait'],
  say: 'Chat needs both directions, so I use WebSockets. Messages are saved before they are pushed, and each has a sequence number, so a phone that reconnects asks for everything after the last one it saw. For a one-way feed I would use SSE because it is simpler.',
  story: [
    ['🚗👧', '"Are we there yet?"', 'A child asks every ten seconds. Nearly every answer is "no". That is tiring.'],
    ['🤐', 'Ask and wait', 'The child asks once and the parent only answers when they arrive.'],
    ['📻', 'The radio', 'Someone talks and you just listen. New things come by themselves.'],
    ['📞', 'A phone call', 'The line stays open and both can talk at any time.'],
  ],
  link: 'Asking again and again is polling, ask and wait is long polling, the radio is server-sent events, and the phone call is a WebSocket.',
  why: 'With normal HTTP only the client can start. The server cannot say "you have a new message". For chat, live prices or a moving taxi you need a way for news to arrive when it happens, without a million phones asking every second.',
  how: [
    ['Polling', 'Ask every few seconds. Simple and works everywhere. Most answers are empty, and news comes up to one interval late.'],
    ['Long polling', 'The server holds the request open until there is news or about 30 seconds have passed. Then the client asks again at once.'],
    ['Server-sent events (SSE)', 'One HTTP answer that never ends. The server keeps writing lines to it. Only from server to client. Browsers connect again by themselves and tell the last id they saw.'],
    ['WebSocket', 'Starts as HTTP and then switches to an open line where both sides can send. Needed for chat, games and shared documents.'],
    ['Find the right server', 'With many servers, a user is connected to one of them. Keep a table "user 7 is on server 3" or send events through pub/sub to all of them.'],
  ],
  example: ['100,000 people waiting for a score', ['Polling every 5 seconds: 100,000 / 5 = 20,000 requests a second.', 'There is a goal about every 40 minutes, so nearly all of these say "nothing new".', 'With SSE there are 100,000 open lines, about 20 KB of memory each: 2 GB.', 'A goal sends 100,000 small messages, once.', 'Less work, and people hear it in less than a second.']],
  real: [
    ['Chat and shared documents', 'WebSocket, because both sides talk all the time.'],
    ['Answers from AI assistants', 'Often SSE. The words come one after another.'],
    ['Payment status page', 'Polling every few seconds is completely fine.'],
  ],
  words: [
    ['Heartbeat', 'A small message that shows the line still works.'],
    ['Full duplex', 'Both sides can send at the same time.'],
    ['Push notification', 'A message through Apple or Google to an app that is not open.'],
  ],
  oops: [
    ['WebSocket for everything', 'If news only flows from the server, SSE is simpler. If news is rare, polling is simpler still.'],
    ['Forgetting what was missed', 'Lines break. On reconnect the client sends the last id it has, and the server sends what came after.'],
  ],
  quiz: [
    ['A dashboard shows live numbers and the user only reads. What fits best?', ['SSE', 'WebSocket', 'gRPC streaming'], 'News only goes one way, and SSE works over plain HTTP with automatic reconnects.'],
    ['Two chat users are on different servers. How does a message get across?', ['Look up the server of the receiver, or use pub/sub between servers', 'The browser connects to both servers', 'It is not possible'], 'Each server only holds its own open lines, so they need a way to pass messages on.'],
    ['What is the weak point of polling?', ['Many empty answers, and news arrives late', 'It does not work in browsers', 'It needs a special server'], 'It is simple, but you pay for every "nothing new".'],
  ],
  remember: ['Polling, SSE, WebSocket: from simplest to most able.', 'One way: SSE. Both ways: WebSocket.', 'Plan for broken lines and missed messages.'],
  questions: [
    ['How do you scale to a million open connections?', 'An open connection is mostly memory, so one server can hold very many. Add servers, keep a user-to-server map, and send events between servers with pub/sub.'],
    ['What about a phone that is asleep?', 'The operating system closes the connection. Send a push notification, and let the app load what it missed when it opens.'],
    ['How do you release a new version without dropping everyone?', 'Drain one server at a time. Tell clients to reconnect, each after a random delay.'],
  ],
  more: ['pub-sub', 'whatsapp', 'notifications', 'queues'],
});
