lesson({
  id: 'api-gateway', title: 'API gateway', line: 'One front door for many services',
  idea: 'Do the checks every request needs once, at the door, so each service can focus on its own job.',
  stage: sketch({
    label: 'An API gateway in front of three services',
    map: ['app . orders', '. gateway users', 'bot . payments'],
    boxes: { app: 'client:Phone app', bot: 'client:Script', gateway: ['edge:API gateway', 'Checks who you are, how often you call and where the request should go. It holds no business rules.'], orders: 'service:Orders', users: 'service:Users', payments: 'service:Payments' },
    wires: 'app-gateway bot-gateway gateway-orders gateway-users gateway-payments',
    flows: [
      { name: 'A normal call', steps: [
        ['The app knows one address', 'It does not need to know how many services are behind it.', 'app>gateway=GET /orders', 'gateway wait checking'],
        ['Who is this?', 'The gateway checks the token once. Services trust the user id it passes on.', '', 'gateway ok user 42'],
        ['Send it to the right place', 'The path decides the service. The service still checks if user 42 may see this order.', 'gateway>orders=user 42', 'orders ok; gateway -'],
        ['And back', 'It can also add a trace id, compress the reply and write one access log line.', 'orders>gateway>app=200 OK', 'app ok got orders'],
      ] },
      { name: 'Stopped at the door', steps: [
        ['A script calls 500 times a second', 'Without a gateway, every service would need its own defence.', '!bot>gateway=500 / s', 'gateway wait over the limit'],
        ['Refused early and cheaply', 'It answers 429 and the services never see the traffic.', '!gateway>bot=429', 'bot bad slow down; orders ok; users ok; payments ok'],
      ] },
      { name: 'One screen, one call', steps: [
        ['The home screen needs three things', 'Three calls over a slow phone network feel slow.', 'app>gateway=GET /home', ''],
        ['The gateway asks all three at once', 'Inside the data centre these calls take a few milliseconds.', 'gateway>orders | gateway>users | gateway>payments', 'orders ok; users ok; payments wait slow'],
        ['It replies with what it has', 'Payments was slow, so that part is left out instead of holding up the screen.', 'gateway>app=2 of 3 parts', 'app ok screen shown'],
      ] },
    ],
  }),
  points: [
    ['What belongs here', 'Login checks, rate limits, routing, TLS, request size limits, logs and trace ids.'],
    ['What does not', 'Business rules. If the gateway knows what a refund is, every team has to change it.'],
    ['Backend for frontend', 'A small gateway for each kind of client, so the phone and the web each get replies shaped for them.'],
    ['Still check inside', 'The gateway proves who you are. Each service must still decide what you may do.'],
  ],
  use: ['Several services and outside clients', 'You want one set of rules for login and limits', 'You need to move or split services without changing the app'],
  avoid: ['Letting it become one big shared program', 'Running a single copy', 'Long work inside it. It should be fast and boring'],
  say: 'Clients talk to one gateway. It checks the token, applies rate limits, adds a trace id and routes the call. It is stateless, so I run several copies. Permission checks stay in the services, because only they know who owns what.',
  story: [
    ['🏨', 'A big hotel', 'It has a kitchen, a cleaning team, a spa and a garage. Guests should not have to find each of them.'],
    ['💁‍♀️', 'The front desk', 'You ask at one place. They check that you are a guest and pass your wish to the right team.'],
    ['🎫', 'Checked once', 'Because the desk checks your key, the spa does not need to ask for your passport again.'],
  ],
  link: 'The teams are services and the front desk is the API gateway. Checking the key is authentication, and "not so many wishes at once" is rate limiting.',
  why: 'With twenty services, every one of them would need login checks, limits, logging and public addresses. Twenty teams would build that in twenty ways, and one would forget it. A gateway does these jobs once, and phones only need to know one address.',
  how: [
    ['Take the request', 'The phone calls api.shop.example/orders. HTTPS ends here, so the gateway can read the request.'],
    ['Check who it is', 'It checks the signature of the token. A missing or false token gets a 401 and never reaches a service.'],
    ['Check how much', 'It looks at the budget of this caller. Too many calls get a 429 with a hint when to come back.'],
    ['Send it on', 'By its path, /orders goes to the order service. The gateway adds headers such as the user id and a trace id.'],
    ['Shape the answer', 'It can join answers from two services for one screen, compress them, and keep simple ones in a cache.'],
  ],
  example: ['One screen on a slow phone', ['The home screen needs a profile, orders and offers. One trip over mobile takes 200 ms.', 'Three calls after each other: 600 ms.', 'With one call the gateway asks all three services side by side, 20 ms inside the data centre.', 'Total: 200 + 20 = 220 ms.', 'Nearly three times faster, and less battery used.']],
  real: [
    ['Kong, Apigee, AWS API Gateway', 'Ready products with login, limits and statistics.'],
    ['Mobile apps', 'Often have their own small gateway that sends exactly what the app needs.'],
    ['Public APIs', 'Keys, plans and limits for each customer are kept here.'],
  ],
  words: [
    ['Authentication', 'Who are you?'],
    ['Authorisation', 'Are you allowed to do this?'],
    ['Backend for frontend (BFF)', 'A gateway made for one kind of client, for example the phone app.'],
  ],
  oops: [
    ['Putting business rules in the gateway', '"Orders over 500 need approval" belongs in the order service. Keep the gateway thin, or it becomes one big program again.'],
    ['"The gateway checked it, so services trust everything"', 'The gateway knows who you are. The order service must still check that this order is yours.'],
  ],
  quiz: [
    ['Which job belongs in the gateway?', ['Checking that the token is valid', 'Working out the price of a cart', 'Deciding if an order may be cancelled'], 'The token check is the same for all services. The other two are business rules.'],
    ['A user calls /orders/99, which belongs to someone else. Who stops it?', ['The order service', 'The gateway', 'The load balancer'], 'Only the order service knows who owns order 99.'],
    ['What is the main risk of a gateway?', ['If it is down, everything is down', 'It makes services slower to build', 'It cannot be used with HTTPS'], 'So run several copies of it in different zones and keep it simple.'],
  ],
  remember: ['One front door for many services.', 'Do shared jobs there: login, limits, routing, logs.', 'Keep business rules out of it.'],
  questions: [
    ['How is it different from a load balancer?', 'A load balancer picks one copy of the same service. A gateway picks which service, and applies rules on the way. Many products do both.'],
    ['Does it slow things down?', 'It adds a hop, usually a few milliseconds. It often saves more by joining calls and stopping bad traffic.'],
    ['What if it goes down?', 'Everything goes down, so run several copies in different zones, keep it simple, and release changes to it slowly.'],
  ],
  more: ['load-balancing', 'rate-limiting', 'microservices', 'observability'],
});
