lesson({
  id: 'bff', title: 'Backends for frontends', line: 'One thin API layer per kind of client',
  idea: 'A phone, a web page and a partner API want different shapes of the same data. Give each one its own small backend that gathers and trims data for it.',
  stage: sketch({
    label: 'A mobile backend and a web backend calling the same core services',
    map: ['phone mbff orders', 'web wbff user', '. . pay'],
    tall: ['phone web', 'mbff wbff', 'orders user pay'],
    boxes: { phone: 'client:Phone app', web: 'client:Web app', mbff: ['service:Mobile BFF', 'One call per screen, small answers.'], wbff: ['service:Web BFF', 'Richer pages, more fields.'], orders: 'service:Orders', user: 'service:Profile', pay: 'service:Payments' },
    wires: 'phone-mbff web-wbff mbff-orders mbff-user mbff-pay wbff-orders wbff-user wbff-pay',
    flows: [
      { name: 'Home screen on a phone', steps: [
        ['One call from the phone', 'Phones on mobile data should not make six calls.', 'phone>mbff=GET /home', 'mbff wait'],
        ['The BFF gathers', 'It calls three services in parallel inside the data centre.', 'mbff>orders=last 3 | mbff>user=name | mbff>pay=balance', 'orders ok; user ok; pay ok'],
        ['Trim and send', 'Only the 6 fields the screen shows. 2 KB, not 40 KB.', 'mbff>phone=home screen', 'phone ok one trip'],
      ] },
      { name: 'Web wants more', steps: [
        ['The web page has charts', 'Its BFF asks for 12 months of orders.', 'web>wbff>orders=12 months', 'wbff ok big page'],
        ['Changes stay apart', 'The web team changes its BFF without a phone release.', 'wbff>web=new field', 'web ok shipped; phone ok untouched'],
      ] },
    ],
  }),
  points: [
    ['One BFF per client type', 'Mobile, web, partner API. Often owned by the team that builds that client.'],
    ['Gather and trim', 'Calls many services, returns exactly what one screen needs.'],
    ['Thin', 'No business rules. Those stay in the core services.'],
    ['Gateway aggregation', 'The general name for one call that fans out to many services.'],
  ],
  use: ['Clients with very different needs, such as phone and web', 'Slow mobile networks where one call beats six', 'Client teams that need to ship without waiting for core teams'],
  avoid: ['One client, where a single API is enough', 'Business rules creeping into each BFF and being copied'],
  say: 'The app has a mobile BFF that turns each screen into one call, fans out to orders, profile and payments in parallel, and returns a small answer. Rules stay in the core services, so the BFF is only shaping.',
  story: [
    ['🍽️', 'A waiter for each table', 'Kids get small plates and no chilli. Business guests get the full menu.'],
    ['👨‍🍳', 'One kitchen', 'Both waiters order from the same cooks.'],
    ['🧾', 'Each waiter knows the table', 'The kitchen does not learn who likes what. The waiter does.'],
  ],
  link: 'The kitchen is the core services, each waiter is a BFF, and each table is a kind of client.',
  why: 'A single general API ends up too big for phones and too small for the web. Phones make many calls on slow networks and download fields they never show. Every change for one client risks breaking another. A BFF per client lets each one get a perfect shape while the core services stay general.',
  how: [
    ['Start from the screen', 'List the fields one screen shows.'],
    ['Make one endpoint for it', 'GET /home in the mobile BFF.'],
    ['Fan out in parallel', 'Call the core services at the same time, with timeouts.'],
    ['Trim and shape', 'Return only what the screen uses.'],
    ['Handle a slow part', 'If payments is slow, return the rest and leave the balance empty.'],
  ],
  example: ['Why one call matters on a phone', ['Each call on mobile data has about 150 ms of round trip.', 'Six calls one after another: about 900 ms before the screen fills.', 'One call to the BFF: 150 ms, plus about 40 ms for its parallel calls inside.', 'The answer drops from 40 KB to 2 KB.', 'The screen appears in about a fifth of the time.']],
  real: [
    ['Streaming and shopping apps', 'Separate backends for TV, phone and web are common.'],
    ['GraphQL', 'Lets each client ask for the exact fields, which removes some of the need for a BFF.'],
    ['API gateways', 'Many can do simple aggregation without a separate service.'],
  ],
  words: [
    ['BFF', 'Backend for frontend: an API layer for one kind of client.'],
    ['Aggregation', 'Combining answers from several services into one.'],
    ['Over-fetching', 'Downloading fields the client never uses.'],
  ],
  oops: [
    ['Business rules in the BFF', 'Then mobile and web compute prices differently. Keep rules in core services.'],
    ['Calling services one after another', 'Call them in parallel, or the BFF is as slow as the old way.'],
  ],
  quiz: [
    ['Why a separate BFF for mobile?', ['Fewer calls and smaller answers on slow networks', 'Phones cannot use HTTP', 'To store data'], 'One trip with only the needed fields.'],
    ['What should a BFF not contain?', ['Business rules', 'Calls to services', 'Field trimming'], 'Rules belong in the core services.'],
    ['How should it call core services?', ['In parallel, with timeouts', 'One after another', 'Without timeouts'], 'Parallel calls keep it fast.'],
  ],
  remember: ['One thin backend per client type.', 'Gather in parallel, trim, send.', 'No business rules in it.'],
  questions: [
    ['BFF or GraphQL?', 'GraphQL lets clients pick fields from one API. A BFF also lets a team control caching, errors and versions per client. Many teams use GraphQL inside a BFF.'],
    ['Who should own the BFF?', 'Usually the team that builds the client, so they can change it with their releases.'],
  ],
  more: ['api-gateway', 'api-styles', 'microservices', 'latency'],
});
