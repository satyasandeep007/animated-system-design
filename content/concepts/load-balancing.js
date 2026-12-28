lesson({
  id: 'load-balancing', title: 'Load balancing', line: 'Send each request to a healthy, free server',
  idea: 'One address in front, many servers behind. It spreads the work and quietly skips servers that are sick.',
  stage: sketch({
    label: 'A load balancer choosing between three servers',
    map: ['. . a', 'users lb b', '. . c'],
    boxes: { users: 'client:Users', lb: ['edge:Load balancer', 'Keeps a list of healthy servers and picks one for each request. Run at least two of these, or it becomes the single point of failure.'], a: ['service:Server A', 'Answers a small /health request every few seconds.'], b: 'service:Server B', c: 'service:Server C' },
    wires: 'users-lb lb-a lb-b lb-c',
    flows: [
      { name: 'Take turns', steps: [
        ['Round robin: A', 'Requests are handed out in order, one each.', 'users>lb>a=1', 'a ok 1 open'],
        ['Then B', 'It needs no knowledge of how busy anyone is.', 'users>lb>b=2', 'b ok 1 open'],
        ['Then C, with a slow report', 'This request takes 30 seconds. The others are done in a moment.', 'users>lb>c=3, slow', 'c wait 1 open, slow; a - free; b - free'],
        ['Turns ignore how busy they are', 'C gets every third request even while it is stuck. Slow requests pile up there.', '!users>lb>c=6', 'c bad 2 open, slow'],
      ] },
      { name: 'Fewest open', steps: [
        ['Look before sending', 'The balancer counts open requests: A has 1, B has 0, C has 4.', '', 'a - 1 open; b - 0 open; c wait 4 open'],
        ['Send it to the least busy', 'B is free, so B gets it. This is the better default when requests take different amounts of time.', 'users>lb>b=new', 'b ok 1 open'],
      ] },
      { name: 'A server dies', steps: [
        ['Health checks run all the time', 'Every few seconds each server is asked: are you fine?', 'lb>a=ok? | lb>b=ok? | lb>c=ok?', 'a ok healthy; b ok healthy; c ok healthy'],
        ['B stops answering', 'After a few failed checks in a row, B is taken off the list.', '!lb>b=no answer', 'b down removed'],
        ['Users go to A and C', 'Requests that were already on B may fail, so the app retries them safely.', 'users>lb>a | users>lb>c', 'a ok; c ok'],
        ['B comes back slowly', 'It passes its checks and gets a little traffic first, so a cold cache does not knock it over again.', 'users>lb>b=a few', 'b wait warming up'],
      ] },
    ],
  }),
  points: [
    ['Layer 4', 'Forwards connections by address and port. Very fast, but it cannot see the URL.'],
    ['Layer 7', 'Reads the request, so it can route /images and /api differently, end TLS and retry.'],
    ['Ways to choose', 'Round robin, fewest open requests, weighted, or a hash of the user or key when the same server should be used.'],
    ['Health checks', 'A shallow check asks "are you running?". A deep one also tests the database, but can remove every server at once when the database blinks.'],
  ],
  use: ['You run more than one copy of a service', 'You want to deploy without downtime, a few servers at a time', 'You need one public address and one place for certificates'],
  avoid: ['A single load balancer with no spare', 'Sticky sessions as a way to avoid moving state out of servers', 'Retrying everything. Repeated writes need an idempotency key'],
  say: 'I put a layer 7 load balancer in front, run at least two of them across zones, and use fewest open requests because our requests vary in length. Health checks remove a sick server in seconds, and servers are stateless, so any of them can take over.',
  questions: [
    ['Who balances the load balancer?', 'DNS gives out several addresses, or two balancers share one address and the second takes over when the first dies. Cloud balancers do this for you.'],
    ['When would you hash instead?', 'When the same key should reach the same server, for example to use a local cache. Use consistent hashing so adding a server moves few keys.'],
    ['What is a sticky session?', 'The balancer keeps sending one user to one server. It hides server state, but that user loses everything when the server dies.'],
  ],
  more: ['scaling', 'api-gateway', 'consistent-hashing', 'circuit-breaker'],
});
