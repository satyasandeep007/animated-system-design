lesson({
  id: 'microservices', title: 'Monolith or microservices', line: 'Split for your teams, not for fashion',
  idea: 'One program is simple to build, test and change. Split it when teams block each other or parts need very different scale.',
  stage: sketch({
    label: 'A shop as one program and as three services',
    map: ['user mono monodb', 'cart cartdb .', 'stock stockdb .'],
    tall: ['user mono monodb', 'cart . stock', 'cartdb . stockdb'],
    boxes: { user: 'client:Shopper', mono: ['service:The shop', 'Cart, stock and orders in one program. Calls between them are normal function calls.'], monodb: 'store:One database', cart: ['service:Cart', 'Owned by one team, released on its own.'], cartdb: ['store:Cart data', 'Only the cart service may touch this. Everyone else must ask it.'], stock: 'service:Stock', stockdb: 'store:Stock data' },
    wires: 'user-mono mono-monodb ?mono-cart ?mono-stock cart-cartdb stock-stockdb cart-stock',
    flows: [
      { name: 'One program', steps: [
        ['Add to cart', 'Cart checks the stock with a function call. It takes no time and cannot get lost.', 'user>mono>monodb=add shoes', 'mono ok; monodb ok 1 transaction'],
        ['One transaction', 'Cart and stock change together or not at all.', '', 'monodb ok always agrees'],
        ['Fifty people, one release', 'A bug in one part delays everyone, and the busy part cannot grow alone.', '!user>mono=release day', 'mono wait blocked'],
      ] },
      { name: 'Split up', steps: [
        ['Add to cart', 'The cart team releases ten times a day without asking anybody.', 'user>mono>cart>cartdb=add shoes', 'mono - thin front; cart ok; cartdb ok'],
        ['Is it in stock?', 'Now this is a network call. It can be slow, fail, or succeed without you hearing about it.', '~cart>stock>stockdb=shoes?', 'stock ok; cart wait waiting'],
        ['Stock is down', 'The cart must decide: refuse, or accept and check later.', '!cart>stock=no answer', 'stock down; cart wait accept anyway'],
        ['No shared transaction', 'You need sagas, outboxes, tracing and more people who know them.', '', 'cart ok; stock ok back'],
      ] },
    ],
  }),
  points: [
    ['Modular monolith', 'One program with clear walls inside. Often the best first step, and easy to split later.'],
    ['Own your data', 'Each service has its own tables. A shared database gives you the costs of both and the benefits of neither.'],
    ['Split by business area', 'Payments, catalogue, delivery. Not by layer, such as "the database service".'],
    ['Hidden costs', 'Tracing, versions, network failures, local setup and many more things to deploy.'],
  ],
  use: ['Several teams that block each other', 'One part needs a very different scale, language or level of safety', 'You already have good monitoring and automatic releases'],
  avoid: ['Starting a new product with ten services', 'Services that must always be released together', 'Long chains of calls for one click. Each one adds delay and risk'],
  say: 'For a new product I would start with a modular monolith and one database. I would split out payments first, because it has stricter rules, and media processing, because it needs different machines. Each service owns its data and publishes events.',
  questions: [
    ['How do you split a running monolith?', 'Put a router in front, move one area at a time behind it, and send its traffic to the new service. This is the strangler fig pattern.'],
    ['How do services talk?', 'Direct calls when an answer is needed now, events when others only need to know. Prefer events to keep them independent.'],
    ['How do you show data from three services on one page?', 'Join it in the gateway, or keep a ready-made copy that is updated from events.'],
  ],
  more: ['api-gateway', 'saga', 'outbox', 'observability'],
});
