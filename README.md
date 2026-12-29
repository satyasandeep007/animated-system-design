# System design course

A free, friendly course on high level and low level design that you can watch. Every lesson starts with an everyday story, plays the idea step by step, shows it with real numbers, and ends with a short quiz.

[![Two travellers want the same home for the same three nights](./content/design/airbnb.svg)](https://satyasandeep007.github.io/system-design/)

### [Open the course](https://satyasandeep007.github.io/system-design/)

- **New to this?** Start with the [two week study plan](https://satyasandeep007.github.io/system-design/guides/study-plan/)
- **Learn** the HLD and LLD concepts one by one, or follow a learning path
- **Draw the whiteboard:** every HLD problem has [one big board](https://satyasandeep007.github.io/system-design/design/uber/#whiteboard) with scope, numbers, APIs, architecture, tables and failures. It draws itself step by step and tells you what to say
- **Watch it being coded:** every LLD problem is [written live](https://satyasandeep007.github.io/system-design/code/lru-cache/#live), from the problem as a comment to running code, with the thinking behind each step
- **Practise** whole systems such as Uber and WhatsApp, and class design problems such as a parking lot
- **Interview soon?** Read a [sample interview](https://satyasandeep007.github.io/system-design/guides/mock-interview/), then answer the [question bank](https://satyasandeep007.github.io/system-design/#questions) aloud
- **Look up a word** in the [dictionary](https://satyasandeep007.github.io/system-design/#words)
- **Keep track:** finished lessons are remembered in your browser. There is no account and nothing is sent anywhere

## All lessons

<!-- lessons -->

### Guides

How to run the interview, size a system and pick a database.

- **Start here:** [Two week study plan](https://satyasandeep007.github.io/system-design/guides/study-plan/), [How to run an HLD interview](https://satyasandeep007.github.io/system-design/guides/hld-interview/), [How to run an LLD interview](https://satyasandeep007.github.io/system-design/guides/lld-interview/), [A sample interview](https://satyasandeep007.github.io/system-design/guides/mock-interview/), [Rough numbers](https://satyasandeep007.github.io/system-design/guides/estimation/), [Choosing a database](https://satyasandeep007.github.io/system-design/guides/choosing-a-database/), [Cheat sheet](https://satyasandeep007.github.io/system-design/guides/cheat-sheet/)

### HLD concepts

The building blocks of large systems.

- **The basics:** [Opening a website](https://satyasandeep007.github.io/system-design/concepts/web-request/), [TCP, UDP and HTTP](https://satyasandeep007.github.io/system-design/concepts/protocols/), [Latency and throughput](https://satyasandeep007.github.io/system-design/concepts/latency/), [Login and tokens](https://satyasandeep007.github.io/system-design/concepts/authentication/), [Encryption and hashing](https://satyasandeep007.github.io/system-design/concepts/encryption/)
- **Serving requests:** [Scaling](https://satyasandeep007.github.io/system-design/concepts/scaling/), [Load balancing](https://satyasandeep007.github.io/system-design/concepts/load-balancing/), [Forward and reverse proxy](https://satyasandeep007.github.io/system-design/concepts/proxies/), [API gateway](https://satyasandeep007.github.io/system-design/concepts/api-gateway/), [Caching](https://satyasandeep007.github.io/system-design/concepts/caching/), [Cache write patterns](https://satyasandeep007.github.io/system-design/concepts/cache-writes/), [Cache stampede](https://satyasandeep007.github.io/system-design/concepts/cache-stampede/), [CDN](https://satyasandeep007.github.io/system-design/concepts/cdn/), [REST, GraphQL and gRPC](https://satyasandeep007.github.io/system-design/concepts/api-styles/), [Realtime updates](https://satyasandeep007.github.io/system-design/concepts/realtime/), [Pagination](https://satyasandeep007.github.io/system-design/concepts/pagination/)
- **Storing data:** [SQL and NoSQL](https://satyasandeep007.github.io/system-design/concepts/sql-vs-nosql/), [Database indexes](https://satyasandeep007.github.io/system-design/concepts/indexing/), [Replication](https://satyasandeep007.github.io/system-design/concepts/replication/), [Sharding](https://satyasandeep007.github.io/system-design/concepts/sharding/), [Consistent hashing](https://satyasandeep007.github.io/system-design/concepts/consistent-hashing/), [Transactions and locks](https://satyasandeep007.github.io/system-design/concepts/transactions/), [CAP theorem](https://satyasandeep007.github.io/system-design/concepts/cap/), [Consistency models](https://satyasandeep007.github.io/system-design/concepts/consistency/), [Bloom filter](https://satyasandeep007.github.io/system-design/concepts/bloom-filter/), [Search index](https://satyasandeep007.github.io/system-design/concepts/search-index/), [Geospatial index](https://satyasandeep007.github.io/system-design/concepts/geo-index/), [Unique ids](https://satyasandeep007.github.io/system-design/concepts/unique-ids/), [Object storage](https://satyasandeep007.github.io/system-design/concepts/object-storage/)
- **Moving work:** [Message queues](https://satyasandeep007.github.io/system-design/concepts/queues/), [Pub/sub and Kafka](https://satyasandeep007.github.io/system-design/concepts/pub-sub/), [Idempotency](https://satyasandeep007.github.io/system-design/concepts/idempotency/), [Outbox pattern](https://satyasandeep007.github.io/system-design/concepts/outbox/), [Saga pattern](https://satyasandeep007.github.io/system-design/concepts/saga/), [CQRS and event sourcing](https://satyasandeep007.github.io/system-design/concepts/cqrs/), [Batch and stream](https://satyasandeep007.github.io/system-design/concepts/stream-processing/)
- **Staying up:** [Rate limiting](https://satyasandeep007.github.io/system-design/concepts/rate-limiting/), [Circuit breaker and retries](https://satyasandeep007.github.io/system-design/concepts/circuit-breaker/), [Leader election and Raft](https://satyasandeep007.github.io/system-design/concepts/leader-election/), [Distributed locks](https://satyasandeep007.github.io/system-design/concepts/distributed-locks/), [Monolith or microservices](https://satyasandeep007.github.io/system-design/concepts/microservices/), [Service discovery](https://satyasandeep007.github.io/system-design/concepts/service-discovery/), [Safe releases](https://satyasandeep007.github.io/system-design/concepts/deployments/), [Regions and disaster recovery](https://satyasandeep007.github.io/system-design/concepts/multi-region/), [Observability](https://satyasandeep007.github.io/system-design/concepts/observability/)

### HLD problems

Whole systems, each built around its hardest part.

- **Classic systems:** [URL shortener](https://satyasandeep007.github.io/system-design/design/url-shortener/), [Airbnb](https://satyasandeep007.github.io/system-design/design/airbnb/), [Uber](https://satyasandeep007.github.io/system-design/design/uber/), [WhatsApp](https://satyasandeep007.github.io/system-design/design/whatsapp/), [Instagram](https://satyasandeep007.github.io/system-design/design/instagram/), [Twitter / X](https://satyasandeep007.github.io/system-design/design/twitter/), [YouTube](https://satyasandeep007.github.io/system-design/design/youtube/), [Netflix](https://satyasandeep007.github.io/system-design/design/netflix/), [Notification system](https://satyasandeep007.github.io/system-design/design/notifications/), [Payment system](https://satyasandeep007.github.io/system-design/design/payments/)
- **More systems:** [Ticket sale](https://satyasandeep007.github.io/system-design/design/ticket-sale/), [Search suggestions](https://satyasandeep007.github.io/system-design/design/autocomplete/), [File drive](https://satyasandeep007.github.io/system-design/design/file-drive/), [Web crawler](https://satyasandeep007.github.io/system-design/design/web-crawler/)

### LLD concepts

Clean classes, SOLID and design patterns.

- **Foundations:** [The four ideas of OOP](https://satyasandeep007.github.io/system-design/lld/oop/), [Class diagrams](https://satyasandeep007.github.io/system-design/lld/class-relations/), [Composition over inheritance](https://satyasandeep007.github.io/system-design/lld/composition/), [DRY, KISS, YAGNI](https://satyasandeep007.github.io/system-design/lld/clean-code/), [Single responsibility](https://satyasandeep007.github.io/system-design/lld/single-responsibility/), [Open/closed](https://satyasandeep007.github.io/system-design/lld/open-closed/), [Liskov substitution](https://satyasandeep007.github.io/system-design/lld/liskov/), [Interface segregation](https://satyasandeep007.github.io/system-design/lld/interface-segregation/), [Dependency inversion](https://satyasandeep007.github.io/system-design/lld/dependency-inversion/)
- **Creating objects:** [Factory](https://satyasandeep007.github.io/system-design/lld/factory/), [Builder](https://satyasandeep007.github.io/system-design/lld/builder/), [Singleton](https://satyasandeep007.github.io/system-design/lld/singleton/)
- **Fitting objects together:** [Adapter](https://satyasandeep007.github.io/system-design/lld/adapter/), [Decorator](https://satyasandeep007.github.io/system-design/lld/decorator/), [Facade](https://satyasandeep007.github.io/system-design/lld/facade/), [Proxy](https://satyasandeep007.github.io/system-design/lld/proxy/), [Composite](https://satyasandeep007.github.io/system-design/lld/composite/)
- **Changing behaviour:** [Strategy](https://satyasandeep007.github.io/system-design/lld/strategy/), [Observer](https://satyasandeep007.github.io/system-design/lld/observer/), [State](https://satyasandeep007.github.io/system-design/lld/state/), [Command](https://satyasandeep007.github.io/system-design/lld/command/), [Chain of responsibility](https://satyasandeep007.github.io/system-design/lld/chain/), [Template method](https://satyasandeep007.github.io/system-design/lld/template-method/), [Iterator](https://satyasandeep007.github.io/system-design/lld/iterator/)
- **Many things at once:** [Race conditions and mutexes](https://satyasandeep007.github.io/system-design/lld/mutex/), [Deadlock](https://satyasandeep007.github.io/system-design/lld/deadlock/), [Producer and consumer](https://satyasandeep007.github.io/system-design/lld/producer-consumer/)

### LLD problems

Class design problems with code you can run.

- **Warm up:** [Tic-tac-toe](https://satyasandeep007.github.io/system-design/code/tic-tac-toe/), [Snake and ladder](https://satyasandeep007.github.io/system-design/code/snake-ladders/), [LRU cache](https://satyasandeep007.github.io/system-design/code/lru-cache/), [Logger](https://satyasandeep007.github.io/system-design/code/logger/), [File system](https://satyasandeep007.github.io/system-design/code/file-system/)
- **Real machines:** [Parking lot](https://satyasandeep007.github.io/system-design/code/parking-lot/), [Vending machine](https://satyasandeep007.github.io/system-design/code/vending-machine/), [Elevator](https://satyasandeep007.github.io/system-design/code/elevator/)
- **Products:** [Splitwise](https://satyasandeep007.github.io/system-design/code/splitwise/), [Movie ticket booking](https://satyasandeep007.github.io/system-design/code/movie-tickets/), [Meeting room scheduler](https://satyasandeep007.github.io/system-design/code/meeting-rooms/), [Chess](https://satyasandeep007.github.io/system-design/code/chess/), [Rate limiter class](https://satyasandeep007.github.io/system-design/code/rate-limiter/), [Task scheduler](https://satyasandeep007.github.io/system-design/code/task-scheduler/), [Message broker](https://satyasandeep007.github.io/system-design/code/message-broker/)

<!-- end -->

## Run it on your computer

```bash
git clone https://github.com/satyasandeep007/system-design.git
```

Then open `index.html` in a browser. There is nothing to install.

## Add or fix a lesson

A lesson is one file in `content/`. [CONTRIBUTING.md](./CONTRIBUTING.md) shows how to write one and how to check it. Code samples are run by the checker, so what a page says they print is what they print.

## The tutor

The button in the corner opens an AI tutor that has read every lesson and knows which one is open. Ask it by voice or text. Questions and voice are sent to OpenAI to get an answer, and are not stored by the tutor. It only runs on the published course, not on copies of it. `node knowledge.mjs` prints the text it learns from.

## Good to know

These are study designs with example numbers. They are not affiliated with the companies they are named after and do not describe their real systems.

[MIT license](./LICENSE). Made by [Satya Sandeep](https://www.satyasandeep.in).
