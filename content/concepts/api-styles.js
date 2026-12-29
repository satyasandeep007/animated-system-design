lesson({
  id: 'api-styles', title: 'REST, GraphQL and gRPC', line: 'Three ways for programs to ask each other for things',
  idea: 'REST is the easy default for the public. GraphQL lets the screen choose its data. gRPC is fast between your own services.',
  stage: sketch({
    label: 'A phone loading a profile screen in three ways',
    map: ['. . users', 'phone api posts', '. . friends'],
    boxes: { phone: 'client:Phone', api: ['edge:API', 'The part that the phone can reach.'], users: 'service:Users', posts: 'service:Posts', friends: 'service:Friends' },
    wires: 'phone-api api-users api-posts api-friends',
    flows: [
      { name: 'REST', steps: [
        ['Ask for the user', 'One address for each thing. Easy to read, easy to cache.', 'phone>api>users=GET /users/7', 'users ok 40 fields'],
        ['Then the posts', 'A second trip over the phone network.', 'phone>api>posts=GET /users/7/posts', 'posts ok'],
        ['Then the friends', 'A third trip. The screen needed five fields and got a hundred.', 'phone>api>friends=GET /users/7/friends', 'friends ok; phone wait 3 trips'],
      ] },
      { name: 'GraphQL', steps: [
        ['Send one question', 'The phone lists exactly the fields this screen shows.', 'phone>api=name, 3 posts, count', 'api wait one query'],
        ['The server collects the parts', 'Each field has a small function that knows where to find it.', 'api>users=name | api>posts=3 posts | api>friends=count', 'users ok; posts ok; friends ok'],
        ['One reply of the right size', 'One trip and no spare fields.', 'api>phone=exactly that', 'phone ok 1 trip'],
        ['The cost moves to the server', 'A deep question can cause hundreds of database reads. Limit the depth and load in batches.', '!phone>api=friends of friends of...', 'api bad too deep'],
      ] },
      { name: 'gRPC', steps: [
        ['Agree on a contract', 'A small file describes every call. Both sides generate code from it.', '', 'api ok contract; users ok contract'],
        ['Send compact binary messages', 'Smaller than JSON, and many calls share one connection.', 'api>users=GetUser(7)', 'users ok under 1 ms'],
        ['Stream when needed', 'Either side can keep sending. Browsers cannot use it directly, so it stays inside.', 'posts>api=post, post, post', 'posts ok streaming'],
      ] },
    ],
  }),
  points: [
    ['REST', 'Things have addresses, and GET, POST, PUT, PATCH and DELETE act on them. Works everywhere and caches well.'],
    ['GraphQL', 'One address, and the client describes the reply it wants. Great when many screens need different shapes.'],
    ['gRPC', 'Typed function calls with compact messages. Great between services you own.'],
    ['Good habits for all', 'Clear errors, pages for long lists, idempotency keys for writes, and changes that never break old clients.'],
  ],
  use: ['REST for public APIs and simple apps', 'GraphQL when many clients need different parts of connected data', 'gRPC for high-volume calls between your own services'],
  avoid: ['GraphQL without limits on depth and cost', 'gRPC for a public browser API', 'Verbs in REST paths, such as /getUser', 'Breaking changes without a new version'],
  say: 'The public API is REST, because partners know it and GETs cache easily. Between our own services I use gRPC for typed contracts and low overhead. I would add GraphQL only if several clients kept asking for different shapes of the same data.',
  story: [
    ['🍽️', 'A fixed menu', 'Dish 7 is always the same plate. Simple, but you may get peas you did not want.'],
    ['📝', 'Write your own order', '"Rice, no peas, extra sauce, and a coffee." One order, exactly what you want. The kitchen has more to think about.'],
    ['☎️', 'Kitchen to kitchen', 'Cooks call each other with short codes. Very fast, but a guest would not understand it.'],
  ],
  link: 'The fixed menu is REST, your own order is GraphQL, and the short codes between kitchens are gRPC.',
  why: 'Two programs need an agreement: how to ask, what comes back and what an error looks like. The three styles make different things easy. REST is easy for anyone to use and to cache. GraphQL saves trips for complex screens. gRPC is small and fast between your own services.',
  how: [
    ['REST: things and verbs', 'Every thing has an address, such as /orders/7. The HTTP verb says what to do: GET reads, POST creates, PUT replaces, PATCH changes a part, DELETE removes. Status codes tell the result.'],
    ['GraphQL: one address, your fields', 'The client sends a query that lists the fields it wants, over several related things. The server answers with exactly that shape.'],
    ['gRPC: call a function far away', 'You describe calls and messages in a .proto file, and code for both sides is made from it. Messages are small binary packets over HTTP/2, and both sides can stream.'],
    ['Pick by who is calling', 'Unknown outsiders: REST. Your own app with rich screens: GraphQL can pay off. Service to service with many calls: gRPC.'],
  ],
  example: ['A profile screen with name, 3 posts and a friend count', ['REST: /users/7, /users/7/posts and /users/7/friends. Three trips of 100 ms if each needs the one before.', 'It downloads 40 fields, and the screen shows 8.', 'GraphQL: one trip, 8 fields.', 'But the server may run one query for the user and one more for each post. That is the N+1 problem.', 'So GraphQL moves the work from the phone to the server. It does not remove it.']],
  real: [
    ['Stripe and most public APIs', 'REST with JSON, because everyone can call it with any tool.'],
    ['GitHub', 'Offers both REST and GraphQL to the public.'],
    ['Inside large companies', 'gRPC between services, REST or GraphQL at the edge.'],
  ],
  words: [
    ['Endpoint', 'One address and verb you can call, such as GET /orders.'],
    ['Schema', 'The written agreement on which fields exist and their types.'],
    ['Over-fetching', 'Getting fields you do not need.'],
    ['N+1 problem', 'One query for a list and then one more for every item in it.'],
  ],
  oops: [
    ['POST /getOrders or GET /deleteOrder', 'Use nouns in the path and let the verb say what happens. GET must never change anything.'],
    ['Answering 200 with { "error": ... }', 'Use the right code: 400 wrong input, 401 not logged in, 403 not allowed, 404 not there, 409 conflict, 429 too many, 500 our fault.'],
  ],
  quiz: [
    ['You build a public API for thousands of unknown developers. What is the safe choice?', ['REST', 'gRPC', 'A raw TCP protocol'], 'Every language and tool speaks it, and simple GET answers can be cached.'],
    ['What does a 409 say?', ['Your request clashes with the current state', 'You are not logged in', 'The server crashed'], 'For example when a seat has just been taken.'],
    ['What makes GraphQL hard to cache on a CDN?', ['Requests are usually POST to one address with different bodies', 'It only works with binary data', 'It has no types'], 'A CDN looks at the address, and with GraphQL all requests share one.'],
  ],
  remember: ['REST for the public, gRPC between services, GraphQL for rich screens.', 'GET never changes data.', 'Be ready to name the common status codes.'],
  questions: [
    ['PUT or PATCH?', 'PUT replaces the whole thing, so sending it twice is safe. PATCH changes some fields, and is only safe to repeat if you design it that way.'],
    ['How do you change an API safely?', 'Add fields, never remove or rename them. For a breaking change, run a new version next to the old one, watch who still uses the old one, then switch it off.'],
    ['What is the N+1 problem?', 'Loading a list with one query and then one more query for each item. Collect the ids and load them together.'],
  ],
  more: ['pagination', 'idempotency', 'realtime', 'microservices'],
});
