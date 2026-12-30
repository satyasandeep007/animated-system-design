// The order of the course. Every name here is a file in content/<track>/. Run `node build.mjs` after a change.
export const site = 'https://satyasandeep007.github.io/system-design/';
export const repo = 'https://github.com/satyasandeep007/system-design';

export const tracks = {
  guides: { name: 'Guides', line: 'How to run the interview, size a system and pick a database', groups: {
    'Start here': ['study-plan', 'hld-interview', 'lld-interview', 'mock-interview', 'estimation', 'choosing-a-database', 'cheat-sheet'],
    'Maps of patterns': ['design-patterns', 'system-patterns'],
  } },
  concepts: { name: 'HLD concepts', line: 'The building blocks of large systems', groups: {
    'The basics': ['web-request', 'protocols', 'latency', 'authentication', 'encryption'],
    'Serving requests': ['scaling', 'load-balancing', 'proxies', 'api-gateway', 'caching', 'cache-writes', 'cache-stampede', 'cdn', 'api-styles', 'realtime', 'pagination'],
    'Storing data': ['sql-vs-nosql', 'indexing', 'storage-engines', 'replication', 'sharding', 'consistent-hashing', 'transactions', 'cap', 'consistency', 'conflict-resolution', 'bloom-filter', 'sketches', 'search-index', 'geo-index', 'unique-ids', 'object-storage'],
    'Moving work': ['queues', 'pub-sub', 'kafka', 'idempotency', 'outbox', 'inbox', 'retries', 'saga', 'cqrs', 'stream-processing', 'batch-processing'],
    'Staying up': ['rate-limiting', 'circuit-breaker', 'bulkheads', 'leader-election', 'distributed-locks', 'microservices', 'service-discovery', 'deployments', 'multi-region', 'observability'],
    'Services and change': ['sidecar', 'strangler-fig', 'bff', 'async-request-reply', 'multi-tenancy'],
  } },
  design: { name: 'HLD problems', line: 'Whole systems, each built around its hardest part', groups: {
    'Classic systems': ['url-shortener', 'airbnb', 'uber', 'whatsapp', 'instagram', 'twitter', 'youtube', 'netflix', 'notifications', 'payments'],
    'More systems': ['ticket-sale', 'autocomplete', 'file-drive', 'web-crawler', 'distributed-rate-limiter', 'job-scheduler', 'otp', 'inventory-coupons'],
    'Money and fintech': ['wallet', 'webhooks', 'crypto-withdrawal', 'card-authorization', 'transaction-limits'],
  } },
  lld: { name: 'LLD concepts', line: 'Clean classes, SOLID and all 23 design patterns', groups: {
    'Foundations': ['oop', 'class-relations', 'composition', 'clean-code', 'single-responsibility', 'open-closed', 'liskov', 'interface-segregation', 'dependency-inversion'],
    'Creating objects': ['factory', 'abstract-factory', 'builder', 'prototype', 'singleton'],
    'Fitting objects together': ['adapter', 'bridge', 'decorator', 'facade', 'proxy', 'composite', 'flyweight'],
    'Changing behaviour': ['strategy', 'observer', 'state', 'command', 'chain', 'template-method', 'iterator', 'mediator', 'memento', 'visitor', 'interpreter'],
    'Many things at once': ['mutex', 'deadlock', 'producer-consumer'],
  } },
  code: { name: 'LLD problems', line: 'Class design problems with code you can run', groups: {
    'Warm up': ['tic-tac-toe', 'snake-ladders', 'lru-cache', 'logger', 'file-system'],
    'Real machines': ['parking-lot', 'vending-machine', 'elevator'],
    'Products': ['splitwise', 'movie-tickets', 'meeting-rooms', 'chess', 'rate-limiter', 'task-scheduler', 'message-broker'],
    'Backend coding': ['kv-store-ttl', 'promise-pool', 'retry-timeout', 'webhook-deduper', 'event-emitter', 'debounce-throttle'],
  } },
};

export const paths = [
  { name: 'New to system design', line: 'The ideas everything else is built on', ids: ['web-request', 'latency', 'scaling', 'load-balancing', 'caching', 'sql-vs-nosql', 'indexing', 'storage-engines', 'replication', 'queues', 'rate-limiting', 'url-shortener'] },
  { name: 'HLD round soon', line: 'A focused run before a design interview', ids: ['hld-interview', 'estimation', 'caching', 'sharding', 'consistency', 'idempotency', 'pub-sub', 'ticket-sale', 'whatsapp', 'twitter', 'mock-interview', 'cheat-sheet'] },
  { name: 'LLD round soon', line: 'Classes, patterns and working code', ids: ['lld-interview', 'class-relations', 'single-responsibility', 'dependency-inversion', 'strategy', 'state', 'observer', 'factory', 'lru-cache', 'parking-lot', 'splitwise'] },
  { name: 'SDE3 and tech lead', line: 'Run it, change it safely and defend every choice', ids: ['hld-interview', 'estimation', 'transactions', 'consistency', 'idempotency', 'outbox', 'saga', 'circuit-breaker', 'observability', 'deployments', 'multi-region', 'payments', 'notifications', 'mock-interview'] },
  { name: 'Money and correctness', line: 'Never lose it, never do it twice', ids: ['transactions', 'idempotency', 'outbox', 'inbox', 'saga', 'distributed-locks', 'encryption', 'ticket-sale', 'payments', 'wallet', 'webhooks'] },
];

// What Puff plans, in the order to learn it. 1 is a must, 2 is good to know, 3 is for when there is time.
// Lessons that need another one come after it. When days are short, the 3s are left out first, then the 2s.
export const study = {
  hld: [
    ['hld-interview', 1], ['web-request', 2], ['protocols', 3], ['latency', 2], ['estimation', 1], ['scaling', 1], ['load-balancing', 1],
    ['proxies', 3], ['api-gateway', 3], ['api-styles', 2], ['pagination', 3], ['caching', 1], ['cache-writes', 2], ['cdn', 2], ['sql-vs-nosql', 1],
    ['indexing', 1], ['storage-engines', 2], ['url-shortener', 1], ['choosing-a-database', 2], ['transactions', 1], ['replication', 1], ['sharding', 1],
    ['consistent-hashing', 2], ['consistency', 1], ['cap', 2], ['conflict-resolution', 3], ['distributed-locks', 1], ['job-scheduler', 2], ['ticket-sale', 1], ['inventory-coupons', 2], ['airbnb', 2], ['queues', 1],
    ['pub-sub', 1], ['notifications', 2], ['otp', 2], ['idempotency', 1], ['outbox', 1], ['inbox', 2], ['retries', 2], ['kafka', 2], ['payments', 1], ['wallet', 1], ['webhooks', 2], ['crypto-withdrawal', 2], ['card-authorization', 2], ['transaction-limits', 2], ['rate-limiting', 1], ['distributed-rate-limiter', 2], ['circuit-breaker', 2], ['bulkheads', 2], ['async-request-reply', 2],
    ['realtime', 2], ['whatsapp', 1], ['cache-stampede', 2], ['twitter', 1], ['unique-ids', 2], ['autocomplete', 2], ['geo-index', 2], ['uber', 2],
    ['object-storage', 3], ['youtube', 2], ['instagram', 3], ['file-drive', 3], ['search-index', 3], ['bloom-filter', 3], ['sketches', 3], ['web-crawler', 3],
    ['netflix', 3], ['authentication', 2], ['encryption', 3], ['saga', 1], ['cqrs', 2], ['stream-processing', 2], ['batch-processing', 3], ['microservices', 2], ['system-patterns', 2], ['strangler-fig', 2], ['bff', 3], ['sidecar', 3], ['multi-tenancy', 2],
    ['service-discovery', 3], ['leader-election', 2], ['deployments', 1], ['multi-region', 1], ['observability', 1], ['mock-interview', 1],
    ['cheat-sheet', 1],
  ],
  lld: [
    ['lld-interview', 1], ['oop', 2], ['class-relations', 1], ['composition', 2], ['clean-code', 2], ['single-responsibility', 1], ['open-closed', 2],
    ['liskov', 2], ['interface-segregation', 3], ['dependency-inversion', 1], ['design-patterns', 2], ['factory', 1], ['abstract-factory', 3], ['strategy', 1], ['tic-tac-toe', 2], ['state', 1],
    ['vending-machine', 2], ['observer', 1], ['lru-cache', 1], ['parking-lot', 1], ['singleton', 2], ['builder', 2], ['decorator', 2], ['logger', 2],
    ['composite', 2], ['file-system', 2], ['command', 2], ['snake-ladders', 3], ['splitwise', 1], ['mutex', 1], ['movie-tickets', 1], ['deadlock', 2],
    ['producer-consumer', 2], ['elevator', 2], ['meeting-rooms', 2], ['rate-limiter', 2], ['adapter', 3], ['bridge', 3], ['facade', 3], ['flyweight', 3], ['prototype', 3], ['proxy', 3], ['chain', 3],
    ['template-method', 3], ['iterator', 3], ['mediator', 3], ['memento', 3], ['visitor', 3], ['interpreter', 3], ['task-scheduler', 3], ['message-broker', 3], ['kv-store-ttl', 1], ['promise-pool', 1], ['retry-timeout', 1], ['webhook-deduper', 1], ['event-emitter', 2], ['debounce-throttle', 2], ['chess', 3], ['cheat-sheet', 1],
  ],
  basics: ['web-request', 'protocols', 'latency', 'oop', 'clean-code'], // a must for beginners, and skipped first by people who know them
  last: ['mock-interview', 'cheat-sheet'], // kept for the day before the interview
};
