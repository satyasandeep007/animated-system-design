<div align="center">

<a href="https://satyasandeep007.github.io/system-design/"><img src="./shared/preview.png" alt="Learn system design by watching it work. HLD and LLD, free and open source." width="820"></a>

# System design course

**A free course on high level and low level design that you can watch.**<br>
100+ animated lessons, a whiteboard for every big system, code that runs, and 300+ interview questions.

[![Checks](https://github.com/satyasandeep007/system-design/actions/workflows/check.yml/badge.svg?branch=main)](https://github.com/satyasandeep007/system-design/actions/workflows/check.yml)
[![MIT license](https://img.shields.io/badge/license-MIT-2563eb)](./LICENSE)
[![Pull requests welcome](https://img.shields.io/badge/pull_requests-welcome-16a34a)](./CONTRIBUTING.md)

### [▶ Open the course](https://satyasandeep007.github.io/system-design/)

[Where to start](#where-to-start) · [How to study a lesson](#how-to-study-a-lesson) · [Two week plan](#the-two-week-plan) · [All lessons](#all-lessons) · [Contribute](#add-or-fix-a-lesson)

</div>

## What is this?

System design is hard to learn from still pictures, because the interesting part is what **moves**: a request, a copy of the data, a message that arrives twice. So here every idea plays in front of you, one step at a time.

<div align="center">
<a href="https://satyasandeep007.github.io/system-design/concepts/caching/"><img src="./.github/images/lesson.gif" alt="The caching lesson playing. The app asks Redis and finds nothing, asks the database, saves a copy, and the next reader gets the answer in 1 ms." width="760"></a>
<br>
<sub>From the <a href="https://satyasandeep007.github.io/system-design/concepts/caching/">caching lesson</a>. On the site you can pause, step back, change the speed and press any box to read what it does.</sub>
</div>

<br>

It covers both kinds of design interview:

- **High level design (HLD):** how large systems fit together. Caches, queues, databases, and whole products such as Uber and WhatsApp.
- **Low level design (LLD):** how the code inside is shaped. Clean classes, SOLID, design patterns, and problems such as a parking lot.

You do not need to know any of it before you start. There is no account and nothing to install, and your progress stays in your own browser.

## Where to start

| You are... | Go here |
| --- | --- |
| 🌱 **New to system design** | [Opening a website](https://satyasandeep007.github.io/system-design/concepts/web-request/), then follow the [first path](#four-learning-paths) below |
| 🗓️ **Preparing with some time left** | The [two week study plan](https://satyasandeep007.github.io/system-design/guides/study-plan/), about 90 minutes a day |
| ⏰ **In an interview this week** | The [three day version](https://satyasandeep007.github.io/system-design/guides/study-plan/) at the end of the study plan |
| 🌙 **In an interview tomorrow** | [How to run an HLD interview](https://satyasandeep007.github.io/system-design/guides/hld-interview/), [a sample interview](https://satyasandeep007.github.io/system-design/guides/mock-interview/) and the [cheat sheet](https://satyasandeep007.github.io/system-design/guides/cheat-sheet/) |
| 🎯 **Here to practise** | The [question bank](https://satyasandeep007.github.io/system-design/#questions). Answer aloud first, then check |
| 🔎 **Stuck on a word** | The [dictionary](https://satyasandeep007.github.io/system-design/#words) |

### Five learning paths

Go from left to right and stop whenever you like.

**New to system design.** The ideas everything else is built on.<br>
[Opening a website](https://satyasandeep007.github.io/system-design/concepts/web-request/) → [Latency and throughput](https://satyasandeep007.github.io/system-design/concepts/latency/) → [Scaling](https://satyasandeep007.github.io/system-design/concepts/scaling/) → [Load balancing](https://satyasandeep007.github.io/system-design/concepts/load-balancing/) → [Caching](https://satyasandeep007.github.io/system-design/concepts/caching/) → [SQL and NoSQL](https://satyasandeep007.github.io/system-design/concepts/sql-vs-nosql/) → [Database indexes](https://satyasandeep007.github.io/system-design/concepts/indexing/) → [Replication](https://satyasandeep007.github.io/system-design/concepts/replication/) → [Message queues](https://satyasandeep007.github.io/system-design/concepts/queues/) → [Rate limiting](https://satyasandeep007.github.io/system-design/concepts/rate-limiting/) → [URL shortener](https://satyasandeep007.github.io/system-design/design/url-shortener/)

**HLD round soon.** A focused run before a design interview.<br>
[How to run an HLD interview](https://satyasandeep007.github.io/system-design/guides/hld-interview/) → [Rough numbers](https://satyasandeep007.github.io/system-design/guides/estimation/) → [Caching](https://satyasandeep007.github.io/system-design/concepts/caching/) → [Sharding](https://satyasandeep007.github.io/system-design/concepts/sharding/) → [Consistency models](https://satyasandeep007.github.io/system-design/concepts/consistency/) → [Idempotency](https://satyasandeep007.github.io/system-design/concepts/idempotency/) → [Pub/sub and Kafka](https://satyasandeep007.github.io/system-design/concepts/pub-sub/) → [Ticket sale](https://satyasandeep007.github.io/system-design/design/ticket-sale/) → [WhatsApp](https://satyasandeep007.github.io/system-design/design/whatsapp/) → [Twitter / X](https://satyasandeep007.github.io/system-design/design/twitter/) → [A sample interview](https://satyasandeep007.github.io/system-design/guides/mock-interview/) → [Cheat sheet](https://satyasandeep007.github.io/system-design/guides/cheat-sheet/)

**LLD round soon.** Classes, patterns and working code.<br>
[How to run an LLD interview](https://satyasandeep007.github.io/system-design/guides/lld-interview/) → [Class diagrams](https://satyasandeep007.github.io/system-design/lld/class-relations/) → [Single responsibility](https://satyasandeep007.github.io/system-design/lld/single-responsibility/) → [Dependency inversion](https://satyasandeep007.github.io/system-design/lld/dependency-inversion/) → [Strategy](https://satyasandeep007.github.io/system-design/lld/strategy/) → [State](https://satyasandeep007.github.io/system-design/lld/state/) → [Observer](https://satyasandeep007.github.io/system-design/lld/observer/) → [Factory](https://satyasandeep007.github.io/system-design/lld/factory/) → [LRU cache](https://satyasandeep007.github.io/system-design/code/lru-cache/) → [Parking lot](https://satyasandeep007.github.io/system-design/code/parking-lot/) → [Splitwise](https://satyasandeep007.github.io/system-design/code/splitwise/)

**SDE3 and tech lead.** Run it, change it safely and defend every choice.<br>
[How to run an HLD interview](https://satyasandeep007.github.io/system-design/guides/hld-interview/) → [Rough numbers](https://satyasandeep007.github.io/system-design/guides/estimation/) → [Transactions and locks](https://satyasandeep007.github.io/system-design/concepts/transactions/) → [Consistency models](https://satyasandeep007.github.io/system-design/concepts/consistency/) → [Idempotency](https://satyasandeep007.github.io/system-design/concepts/idempotency/) → [Outbox pattern](https://satyasandeep007.github.io/system-design/concepts/outbox/) → [Saga pattern](https://satyasandeep007.github.io/system-design/concepts/saga/) → [Circuit breaker and retries](https://satyasandeep007.github.io/system-design/concepts/circuit-breaker/) → [Observability](https://satyasandeep007.github.io/system-design/concepts/observability/) → [Safe releases](https://satyasandeep007.github.io/system-design/concepts/deployments/) → [Regions and disaster recovery](https://satyasandeep007.github.io/system-design/concepts/multi-region/) → [Payment system](https://satyasandeep007.github.io/system-design/design/payments/) → [Notification system](https://satyasandeep007.github.io/system-design/design/notifications/) → [A sample interview](https://satyasandeep007.github.io/system-design/guides/mock-interview/)

**Money and correctness.** Never lose it, never do it twice.<br>
[Transactions and locks](https://satyasandeep007.github.io/system-design/concepts/transactions/) → [Idempotency](https://satyasandeep007.github.io/system-design/concepts/idempotency/) → [Outbox pattern](https://satyasandeep007.github.io/system-design/concepts/outbox/) → [Inbox pattern](https://satyasandeep007.github.io/system-design/concepts/inbox/) → [Saga pattern](https://satyasandeep007.github.io/system-design/concepts/saga/) → [Distributed locks](https://satyasandeep007.github.io/system-design/concepts/distributed-locks/) → [Encryption and hashing](https://satyasandeep007.github.io/system-design/concepts/encryption/) → [Ticket sale](https://satyasandeep007.github.io/system-design/design/ticket-sale/) → [Payment system](https://satyasandeep007.github.io/system-design/design/payments/) → [Wallet and ledger](https://satyasandeep007.github.io/system-design/design/wallet/) → [Webhook delivery](https://satyasandeep007.github.io/system-design/design/webhooks/)

## How to study a lesson

1. **Read the story.** Every concept starts with something from daily life. Caching is a sticky note that saves you a walk to the library.
2. **Play the animation twice.** First just watch. The second time, stop before each step and guess what comes next.
3. **Close the page and explain it.** Aloud, in your own words, for one minute. Where you get stuck is what to read again.
4. **Do the quiz.** Get everything right and the lesson is marked as done.
5. **Come back** after one day, three days and a week. Two minutes are enough.

## The two week plan

| Days | Topic | Lessons |
| --- | --- | --- |
| 1&nbsp;and&nbsp;2 | How the web works | [Opening a website](https://satyasandeep007.github.io/system-design/concepts/web-request/), [TCP, UDP and HTTP](https://satyasandeep007.github.io/system-design/concepts/protocols/), [Latency and throughput](https://satyasandeep007.github.io/system-design/concepts/latency/), [Scaling](https://satyasandeep007.github.io/system-design/concepts/scaling/), [Load balancing](https://satyasandeep007.github.io/system-design/concepts/load-balancing/), [Forward and reverse proxy](https://satyasandeep007.github.io/system-design/concepts/proxies/) |
| 3&nbsp;and&nbsp;4 | Fast answers and good APIs | [Caching](https://satyasandeep007.github.io/system-design/concepts/caching/), [Cache write patterns](https://satyasandeep007.github.io/system-design/concepts/cache-writes/), [CDN](https://satyasandeep007.github.io/system-design/concepts/cdn/), [REST, GraphQL and gRPC](https://satyasandeep007.github.io/system-design/concepts/api-styles/), [Pagination](https://satyasandeep007.github.io/system-design/concepts/pagination/), [Login and tokens](https://satyasandeep007.github.io/system-design/concepts/authentication/) |
| 5&nbsp;and&nbsp;6 | Data | [SQL and NoSQL](https://satyasandeep007.github.io/system-design/concepts/sql-vs-nosql/), [Database indexes](https://satyasandeep007.github.io/system-design/concepts/indexing/), [Transactions and locks](https://satyasandeep007.github.io/system-design/concepts/transactions/), [Replication](https://satyasandeep007.github.io/system-design/concepts/replication/), [Sharding](https://satyasandeep007.github.io/system-design/concepts/sharding/), [Consistency models](https://satyasandeep007.github.io/system-design/concepts/consistency/) |
| 7 | Your first whole system | [How to run an HLD interview](https://satyasandeep007.github.io/system-design/guides/hld-interview/), [Rough numbers](https://satyasandeep007.github.io/system-design/guides/estimation/), [URL shortener](https://satyasandeep007.github.io/system-design/design/url-shortener/) |
| 8&nbsp;and&nbsp;9 | Background work and failure | [Message queues](https://satyasandeep007.github.io/system-design/concepts/queues/), [Pub/sub and Kafka](https://satyasandeep007.github.io/system-design/concepts/pub-sub/), [Idempotency](https://satyasandeep007.github.io/system-design/concepts/idempotency/), [Outbox pattern](https://satyasandeep007.github.io/system-design/concepts/outbox/), [Rate limiting](https://satyasandeep007.github.io/system-design/concepts/rate-limiting/), [Circuit breaker and retries](https://satyasandeep007.github.io/system-design/concepts/circuit-breaker/) |
| 10&nbsp;and&nbsp;11 | Classes | [How to run an LLD interview](https://satyasandeep007.github.io/system-design/guides/lld-interview/), [Single responsibility](https://satyasandeep007.github.io/system-design/lld/single-responsibility/), [Dependency inversion](https://satyasandeep007.github.io/system-design/lld/dependency-inversion/), [Strategy](https://satyasandeep007.github.io/system-design/lld/strategy/), [State](https://satyasandeep007.github.io/system-design/lld/state/), [Observer](https://satyasandeep007.github.io/system-design/lld/observer/), [LRU cache](https://satyasandeep007.github.io/system-design/code/lru-cache/), [Parking lot](https://satyasandeep007.github.io/system-design/code/parking-lot/) |
| 12&nbsp;and&nbsp;13 | Large systems | [Ticket sale](https://satyasandeep007.github.io/system-design/design/ticket-sale/), [WhatsApp](https://satyasandeep007.github.io/system-design/design/whatsapp/), [Twitter / X](https://satyasandeep007.github.io/system-design/design/twitter/), [Payment system](https://satyasandeep007.github.io/system-design/design/payments/) |
| 14 | A trial run | [A sample interview](https://satyasandeep007.github.io/system-design/guides/mock-interview/), [Cheat sheet](https://satyasandeep007.github.io/system-design/guides/cheat-sheet/), [Uber](https://satyasandeep007.github.io/system-design/design/uber/) |

The [full plan](https://satyasandeep007.github.io/system-design/guides/study-plan/) adds a tip for each day.

## What is inside

| Part | What you learn | What each lesson gives you |
| --- | --- | --- |
| [**Guides**](https://satyasandeep007.github.io/system-design/#guides) | How to run the interview, size a system and pick a database | Short reads to use before and between the lessons |
| [**HLD concepts**](https://satyasandeep007.github.io/system-design/#concepts) | The building blocks of large systems | A story, an animation, an example with numbers, when to use it, what to say, a quiz |
| [**HLD problems**](https://satyasandeep007.github.io/system-design/#design) | Whole systems, each built around its hardest part | A timed "try it first" tab with a self-score, a whiteboard, scope, architecture, APIs, data, failures, interview questions and senior pushback questions |
| [**LLD concepts**](https://satyasandeep007.github.io/system-design/#lld) | Clean classes, SOLID and all 23 design patterns | The same as an HLD concept, plus code that runs |
| [**LLD problems**](https://satyasandeep007.github.io/system-design/#code) | Class design problems from start to finish | Requirements, the thinking, the classes, the solution coded live in JavaScript or TypeScript, follow-up questions |

### One whiteboard for every big system

Each HLD problem ends up on one board, the way you would draw it in the interview. Press **Draw it step by step** and it builds itself in order and tells you what to say at each point.

<div align="center">
<a href="https://satyasandeep007.github.io/system-design/design/uber/#whiteboard"><img src="./.github/images/whiteboard.png" alt="The Uber whiteboard: scope, numbers, APIs, architecture, tables, the hard part, failures, trade-offs and a summary" width="820"></a>
<br>
<sub>The <a href="https://satyasandeep007.github.io/system-design/design/uber/#whiteboard">Uber board</a>. Open it to zoom in, go full screen or watch it being drawn.</sub>
</div>

### Watch it being coded

Every LLD problem is also [written live](https://satyasandeep007.github.io/system-design/code/lru-cache/#live), from the problem as a comment to running code, with the thinking behind each step.

## All lessons

<details>
<summary><b>Show the full list, with a link to every lesson</b></summary>

<br>

<!-- lessons -->

### Guides

How to run the interview, size a system and pick a database.

- **Start here:** [Two week study plan](https://satyasandeep007.github.io/system-design/guides/study-plan/), [How to run an HLD interview](https://satyasandeep007.github.io/system-design/guides/hld-interview/), [How to run an LLD interview](https://satyasandeep007.github.io/system-design/guides/lld-interview/), [A sample interview](https://satyasandeep007.github.io/system-design/guides/mock-interview/), [Rough numbers](https://satyasandeep007.github.io/system-design/guides/estimation/), [Choosing a database](https://satyasandeep007.github.io/system-design/guides/choosing-a-database/), [Cheat sheet](https://satyasandeep007.github.io/system-design/guides/cheat-sheet/)
- **Maps of patterns:** [All 23 design patterns](https://satyasandeep007.github.io/system-design/guides/design-patterns/), [Distributed system patterns](https://satyasandeep007.github.io/system-design/guides/system-patterns/)

### HLD concepts

The building blocks of large systems.

- **The basics:** [Opening a website](https://satyasandeep007.github.io/system-design/concepts/web-request/), [TCP, UDP and HTTP](https://satyasandeep007.github.io/system-design/concepts/protocols/), [Latency and throughput](https://satyasandeep007.github.io/system-design/concepts/latency/), [Login and tokens](https://satyasandeep007.github.io/system-design/concepts/authentication/), [Encryption and hashing](https://satyasandeep007.github.io/system-design/concepts/encryption/)
- **Serving requests:** [Scaling](https://satyasandeep007.github.io/system-design/concepts/scaling/), [Load balancing](https://satyasandeep007.github.io/system-design/concepts/load-balancing/), [Forward and reverse proxy](https://satyasandeep007.github.io/system-design/concepts/proxies/), [API gateway](https://satyasandeep007.github.io/system-design/concepts/api-gateway/), [Caching](https://satyasandeep007.github.io/system-design/concepts/caching/), [Cache write patterns](https://satyasandeep007.github.io/system-design/concepts/cache-writes/), [Cache stampede](https://satyasandeep007.github.io/system-design/concepts/cache-stampede/), [CDN](https://satyasandeep007.github.io/system-design/concepts/cdn/), [REST, GraphQL and gRPC](https://satyasandeep007.github.io/system-design/concepts/api-styles/), [Realtime updates](https://satyasandeep007.github.io/system-design/concepts/realtime/), [Pagination](https://satyasandeep007.github.io/system-design/concepts/pagination/)
- **Storing data:** [SQL and NoSQL](https://satyasandeep007.github.io/system-design/concepts/sql-vs-nosql/), [Database indexes](https://satyasandeep007.github.io/system-design/concepts/indexing/), [Storage engines: B-trees and LSM trees](https://satyasandeep007.github.io/system-design/concepts/storage-engines/), [Replication](https://satyasandeep007.github.io/system-design/concepts/replication/), [Sharding](https://satyasandeep007.github.io/system-design/concepts/sharding/), [Consistent hashing](https://satyasandeep007.github.io/system-design/concepts/consistent-hashing/), [Transactions and locks](https://satyasandeep007.github.io/system-design/concepts/transactions/), [CAP theorem](https://satyasandeep007.github.io/system-design/concepts/cap/), [Consistency models](https://satyasandeep007.github.io/system-design/concepts/consistency/), [Conflict resolution and vector clocks](https://satyasandeep007.github.io/system-design/concepts/conflict-resolution/), [Bloom filter](https://satyasandeep007.github.io/system-design/concepts/bloom-filter/), [Sketches: HyperLogLog and count-min](https://satyasandeep007.github.io/system-design/concepts/sketches/), [Search index](https://satyasandeep007.github.io/system-design/concepts/search-index/), [Geospatial index](https://satyasandeep007.github.io/system-design/concepts/geo-index/), [Unique ids](https://satyasandeep007.github.io/system-design/concepts/unique-ids/), [Object storage](https://satyasandeep007.github.io/system-design/concepts/object-storage/)
- **Moving work:** [Message queues](https://satyasandeep007.github.io/system-design/concepts/queues/), [Pub/sub and Kafka](https://satyasandeep007.github.io/system-design/concepts/pub-sub/), [Kafka partitions and consumers](https://satyasandeep007.github.io/system-design/concepts/kafka/), [Idempotency](https://satyasandeep007.github.io/system-design/concepts/idempotency/), [Outbox pattern](https://satyasandeep007.github.io/system-design/concepts/outbox/), [Inbox pattern](https://satyasandeep007.github.io/system-design/concepts/inbox/), [Retries done right](https://satyasandeep007.github.io/system-design/concepts/retries/), [Saga pattern](https://satyasandeep007.github.io/system-design/concepts/saga/), [CQRS and event sourcing](https://satyasandeep007.github.io/system-design/concepts/cqrs/), [Batch and stream](https://satyasandeep007.github.io/system-design/concepts/stream-processing/), [Analytics: OLTP, OLAP and batch jobs](https://satyasandeep007.github.io/system-design/concepts/batch-processing/)
- **Staying up:** [Rate limiting](https://satyasandeep007.github.io/system-design/concepts/rate-limiting/), [Circuit breaker and retries](https://satyasandeep007.github.io/system-design/concepts/circuit-breaker/), [Bulkheads, load shedding and backpressure](https://satyasandeep007.github.io/system-design/concepts/bulkheads/), [Leader election and Raft](https://satyasandeep007.github.io/system-design/concepts/leader-election/), [Distributed locks](https://satyasandeep007.github.io/system-design/concepts/distributed-locks/), [Monolith or microservices](https://satyasandeep007.github.io/system-design/concepts/microservices/), [Service discovery](https://satyasandeep007.github.io/system-design/concepts/service-discovery/), [Safe releases](https://satyasandeep007.github.io/system-design/concepts/deployments/), [Regions and disaster recovery](https://satyasandeep007.github.io/system-design/concepts/multi-region/), [Observability](https://satyasandeep007.github.io/system-design/concepts/observability/)
- **Services and change:** [Sidecar and service mesh](https://satyasandeep007.github.io/system-design/concepts/sidecar/), [Strangler fig and anti-corruption layer](https://satyasandeep007.github.io/system-design/concepts/strangler-fig/), [Backends for frontends](https://satyasandeep007.github.io/system-design/concepts/bff/), [Async request-reply](https://satyasandeep007.github.io/system-design/concepts/async-request-reply/), [Multi-tenancy](https://satyasandeep007.github.io/system-design/concepts/multi-tenancy/)

### HLD problems

Whole systems, each built around its hardest part.

- **Classic systems:** [URL shortener](https://satyasandeep007.github.io/system-design/design/url-shortener/), [Airbnb](https://satyasandeep007.github.io/system-design/design/airbnb/), [Uber](https://satyasandeep007.github.io/system-design/design/uber/), [WhatsApp](https://satyasandeep007.github.io/system-design/design/whatsapp/), [Instagram](https://satyasandeep007.github.io/system-design/design/instagram/), [Twitter / X](https://satyasandeep007.github.io/system-design/design/twitter/), [YouTube](https://satyasandeep007.github.io/system-design/design/youtube/), [Netflix](https://satyasandeep007.github.io/system-design/design/netflix/), [Notification system](https://satyasandeep007.github.io/system-design/design/notifications/), [Payment system](https://satyasandeep007.github.io/system-design/design/payments/)
- **More systems:** [Ticket sale](https://satyasandeep007.github.io/system-design/design/ticket-sale/), [Search suggestions](https://satyasandeep007.github.io/system-design/design/autocomplete/), [File drive](https://satyasandeep007.github.io/system-design/design/file-drive/), [Web crawler](https://satyasandeep007.github.io/system-design/design/web-crawler/), [Distributed rate limiter](https://satyasandeep007.github.io/system-design/design/distributed-rate-limiter/), [Job scheduler](https://satyasandeep007.github.io/system-design/design/job-scheduler/), [OTP service](https://satyasandeep007.github.io/system-design/design/otp/), [Inventory and coupons](https://satyasandeep007.github.io/system-design/design/inventory-coupons/)
- **Money and fintech:** [Wallet and ledger](https://satyasandeep007.github.io/system-design/design/wallet/), [Webhook delivery](https://satyasandeep007.github.io/system-design/design/webhooks/), [Crypto withdrawal](https://satyasandeep007.github.io/system-design/design/crypto-withdrawal/), [Card authorization](https://satyasandeep007.github.io/system-design/design/card-authorization/), [Transaction limits](https://satyasandeep007.github.io/system-design/design/transaction-limits/)

### LLD concepts

Clean classes, SOLID and all 23 design patterns.

- **Foundations:** [The four ideas of OOP](https://satyasandeep007.github.io/system-design/lld/oop/), [Class diagrams](https://satyasandeep007.github.io/system-design/lld/class-relations/), [Composition over inheritance](https://satyasandeep007.github.io/system-design/lld/composition/), [DRY, KISS, YAGNI](https://satyasandeep007.github.io/system-design/lld/clean-code/), [Single responsibility](https://satyasandeep007.github.io/system-design/lld/single-responsibility/), [Open/closed](https://satyasandeep007.github.io/system-design/lld/open-closed/), [Liskov substitution](https://satyasandeep007.github.io/system-design/lld/liskov/), [Interface segregation](https://satyasandeep007.github.io/system-design/lld/interface-segregation/), [Dependency inversion](https://satyasandeep007.github.io/system-design/lld/dependency-inversion/)
- **Creating objects:** [Factory](https://satyasandeep007.github.io/system-design/lld/factory/), [Abstract factory](https://satyasandeep007.github.io/system-design/lld/abstract-factory/), [Builder](https://satyasandeep007.github.io/system-design/lld/builder/), [Prototype](https://satyasandeep007.github.io/system-design/lld/prototype/), [Singleton](https://satyasandeep007.github.io/system-design/lld/singleton/)
- **Fitting objects together:** [Adapter](https://satyasandeep007.github.io/system-design/lld/adapter/), [Bridge](https://satyasandeep007.github.io/system-design/lld/bridge/), [Decorator](https://satyasandeep007.github.io/system-design/lld/decorator/), [Facade](https://satyasandeep007.github.io/system-design/lld/facade/), [Proxy](https://satyasandeep007.github.io/system-design/lld/proxy/), [Composite](https://satyasandeep007.github.io/system-design/lld/composite/), [Flyweight](https://satyasandeep007.github.io/system-design/lld/flyweight/)
- **Changing behaviour:** [Strategy](https://satyasandeep007.github.io/system-design/lld/strategy/), [Observer](https://satyasandeep007.github.io/system-design/lld/observer/), [State](https://satyasandeep007.github.io/system-design/lld/state/), [Command](https://satyasandeep007.github.io/system-design/lld/command/), [Chain of responsibility](https://satyasandeep007.github.io/system-design/lld/chain/), [Template method](https://satyasandeep007.github.io/system-design/lld/template-method/), [Iterator](https://satyasandeep007.github.io/system-design/lld/iterator/), [Mediator](https://satyasandeep007.github.io/system-design/lld/mediator/), [Memento](https://satyasandeep007.github.io/system-design/lld/memento/), [Visitor](https://satyasandeep007.github.io/system-design/lld/visitor/), [Interpreter](https://satyasandeep007.github.io/system-design/lld/interpreter/)
- **Many things at once:** [Race conditions and mutexes](https://satyasandeep007.github.io/system-design/lld/mutex/), [Deadlock](https://satyasandeep007.github.io/system-design/lld/deadlock/), [Producer and consumer](https://satyasandeep007.github.io/system-design/lld/producer-consumer/)

### LLD problems

Class design problems with code you can run.

- **Warm up:** [Tic-tac-toe](https://satyasandeep007.github.io/system-design/code/tic-tac-toe/), [Snake and ladder](https://satyasandeep007.github.io/system-design/code/snake-ladders/), [LRU cache](https://satyasandeep007.github.io/system-design/code/lru-cache/), [Logger](https://satyasandeep007.github.io/system-design/code/logger/), [File system](https://satyasandeep007.github.io/system-design/code/file-system/)
- **Real machines:** [Parking lot](https://satyasandeep007.github.io/system-design/code/parking-lot/), [Vending machine](https://satyasandeep007.github.io/system-design/code/vending-machine/), [Elevator](https://satyasandeep007.github.io/system-design/code/elevator/)
- **Products:** [Splitwise](https://satyasandeep007.github.io/system-design/code/splitwise/), [Movie ticket booking](https://satyasandeep007.github.io/system-design/code/movie-tickets/), [Meeting room scheduler](https://satyasandeep007.github.io/system-design/code/meeting-rooms/), [Chess](https://satyasandeep007.github.io/system-design/code/chess/), [Rate limiter class](https://satyasandeep007.github.io/system-design/code/rate-limiter/), [Task scheduler](https://satyasandeep007.github.io/system-design/code/task-scheduler/), [Message broker](https://satyasandeep007.github.io/system-design/code/message-broker/)
- **Backend coding:** [Key-value store with expiry](https://satyasandeep007.github.io/system-design/code/kv-store-ttl/), [Promise pool](https://satyasandeep007.github.io/system-design/code/promise-pool/), [Retry with backoff and timeout](https://satyasandeep007.github.io/system-design/code/retry-timeout/), [Webhook deduper](https://satyasandeep007.github.io/system-design/code/webhook-deduper/), [Typed event emitter](https://satyasandeep007.github.io/system-design/code/event-emitter/), [Debounce and throttle](https://satyasandeep007.github.io/system-design/code/debounce-throttle/)

<!-- end -->

</details>

## Run it on your computer

```bash
git clone https://github.com/satyasandeep007/system-design.git
```

Then open `index.html` in a browser. It is plain HTML, CSS and JavaScript, so there is nothing to install or build.

## Add or fix a lesson

Found a mistake, or want to explain something better? Pull requests are welcome.

| Path | What is there |
| --- | --- |
| `content/` | The lessons, one file each. This is what you edit |
| `course.mjs` | The order of the lessons and the learning paths |
| `shared/` | The animation player, the whiteboard, the quiz and the styles |
| `javascript.mjs` | Makes the JavaScript version of each code sample from its TypeScript source |
| `build.mjs` | Makes the pages, the question bank and the lesson list above |
| `check.mjs` | Finds broken diagrams, dead links and code that does not print what the page says |
| `planner.test.mjs` | Tries out the rules of Puff's study plan in `shared/planner.js` |

You need Node 24 or newer for the last three:

```bash
node check.mjs && node build.mjs && node --test
```

[CONTRIBUTING.md](./CONTRIBUTING.md) shows how to write a lesson and describe a diagram.

## Puff, the study planner

Puff is the little cloud who guides you through the course. Open **My plan** on the home page, answer five short questions, and Puff plans every day until your interview: what matters most first, a trial run on the last day. Miss a day and the rest is planned again. Get a quiz answer wrong and that lesson comes back the next day. The plan stays in your browser. It needs no account and uses no AI, so it does not move to your other devices.

## Puff, the tutor

The button in the corner opens Puff as an AI tutor that has read every lesson and knows which one is open. Ask it by voice or text. Questions and voice are sent to OpenAI to get an answer, and are not stored by the tutor. It only runs on the published course, not on copies of it. `node knowledge.mjs` prints the text it learns from.

## Good to know

These are study designs with example numbers. They are not affiliated with the companies they are named after and do not describe their real systems.

[MIT license](./LICENSE). Made by [Satya Sandeep](https://www.satyasandeep.in). If the course helped you, a ⭐ helps others find it.
