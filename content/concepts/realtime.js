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
  questions: [
    ['How do you scale to a million open connections?', 'An open connection is mostly memory, so one server can hold very many. Add servers, keep a user-to-server map, and send events between servers with pub/sub.'],
    ['What about a phone that is asleep?', 'The operating system closes the connection. Send a push notification, and let the app load what it missed when it opens.'],
    ['How do you release a new version without dropping everyone?', 'Drain one server at a time. Tell clients to reconnect, each after a random delay.'],
  ],
  more: ['pub-sub', 'whatsapp', 'notifications', 'queues'],
});
