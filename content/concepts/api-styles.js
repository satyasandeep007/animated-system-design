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
  questions: [
    ['PUT or PATCH?', 'PUT replaces the whole thing, so sending it twice is safe. PATCH changes some fields, and is only safe to repeat if you design it that way.'],
    ['How do you change an API safely?', 'Add fields, never remove or rename them. For a breaking change, run a new version next to the old one, watch who still uses the old one, then switch it off.'],
    ['What is the N+1 problem?', 'Loading a list with one query and then one more query for each item. Collect the ids and load them together.'],
  ],
  more: ['pagination', 'idempotency', 'realtime', 'microservices'],
});
