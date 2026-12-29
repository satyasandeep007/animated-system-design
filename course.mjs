// The order of the course. Every name here is a file in content/<track>/. Run `node build.mjs` after a change.
export const site = 'https://satyasandeep007.github.io/system-design/';
export const repo = 'https://github.com/satyasandeep007/system-design';

export const tracks = {
  guides: { name: 'Guides', line: 'How to run the interview, size a system and pick a database', groups: {
    'Start here': ['study-plan', 'hld-interview', 'lld-interview', 'mock-interview', 'estimation', 'choosing-a-database', 'cheat-sheet'],
  } },
  concepts: { name: 'HLD concepts', line: 'The building blocks of large systems', groups: {
    'The basics': ['web-request', 'protocols', 'latency', 'authentication', 'encryption'],
    'Serving requests': ['scaling', 'load-balancing', 'proxies', 'api-gateway', 'caching', 'cache-writes', 'cache-stampede', 'cdn', 'api-styles', 'realtime', 'pagination'],
    'Storing data': ['sql-vs-nosql', 'indexing', 'replication', 'sharding', 'consistent-hashing', 'transactions', 'cap', 'consistency', 'bloom-filter', 'search-index', 'geo-index', 'unique-ids', 'object-storage'],
    'Moving work': ['queues', 'pub-sub', 'idempotency', 'outbox', 'saga', 'cqrs', 'stream-processing'],
    'Staying up': ['rate-limiting', 'circuit-breaker', 'leader-election', 'distributed-locks', 'microservices', 'service-discovery', 'deployments', 'multi-region', 'observability'],
  } },
  design: { name: 'HLD problems', line: 'Whole systems, each built around its hardest part', groups: {
    'Classic systems': ['url-shortener', 'airbnb', 'uber', 'whatsapp', 'instagram', 'twitter', 'youtube', 'netflix', 'notifications', 'payments'],
    'More systems': ['ticket-sale', 'autocomplete', 'file-drive', 'web-crawler'],
  } },
  lld: { name: 'LLD concepts', line: 'Clean classes, SOLID and design patterns', groups: {
    'Foundations': ['oop', 'class-relations', 'composition', 'clean-code', 'single-responsibility', 'open-closed', 'liskov', 'interface-segregation', 'dependency-inversion'],
    'Creating objects': ['factory', 'builder', 'singleton'],
    'Fitting objects together': ['adapter', 'decorator', 'facade', 'proxy', 'composite'],
    'Changing behaviour': ['strategy', 'observer', 'state', 'command', 'chain', 'template-method', 'iterator'],
    'Many things at once': ['mutex', 'deadlock', 'producer-consumer'],
  } },
  code: { name: 'LLD problems', line: 'Class design problems with code you can run', groups: {
    'Warm up': ['tic-tac-toe', 'snake-ladders', 'lru-cache', 'logger', 'file-system'],
    'Real machines': ['parking-lot', 'vending-machine', 'elevator'],
    'Products': ['splitwise', 'movie-tickets', 'meeting-rooms', 'chess', 'rate-limiter', 'task-scheduler', 'message-broker'],
  } },
};

export const paths = [
  { name: 'New to system design', line: 'The ideas everything else is built on', ids: ['web-request', 'latency', 'scaling', 'load-balancing', 'caching', 'sql-vs-nosql', 'indexing', 'replication', 'queues', 'rate-limiting', 'url-shortener'] },
  { name: 'HLD round soon', line: 'A focused run before a design interview', ids: ['hld-interview', 'estimation', 'caching', 'sharding', 'consistency', 'idempotency', 'pub-sub', 'ticket-sale', 'whatsapp', 'twitter', 'mock-interview', 'cheat-sheet'] },
  { name: 'LLD round soon', line: 'Classes, patterns and working code', ids: ['lld-interview', 'class-relations', 'single-responsibility', 'dependency-inversion', 'strategy', 'state', 'observer', 'factory', 'lru-cache', 'parking-lot', 'splitwise'] },
  { name: 'Money and correctness', line: 'Never lose it, never do it twice', ids: ['transactions', 'idempotency', 'outbox', 'saga', 'distributed-locks', 'encryption', 'ticket-sale', 'payments'] },
];
