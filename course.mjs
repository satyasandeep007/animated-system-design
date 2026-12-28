// The order of the course. Every name here is a file in content/<track>/. Run `node build.mjs` after a change.
export const site = 'https://satyasandeep007.github.io/system-design/';
export const repo = 'https://github.com/satyasandeep007/system-design';

export const tracks = {
  guides: { name: 'Guides', line: 'How to run the interview, size a system and pick a database', groups: {
    'Start here': ['hld-interview', 'lld-interview', 'estimation', 'choosing-a-database', 'cheat-sheet'],
  } },
  concepts: { name: 'HLD concepts', line: 'The building blocks of large systems', groups: {
    'Serving requests': ['scaling', 'load-balancing', 'api-gateway', 'caching', 'cache-writes', 'cache-stampede', 'cdn', 'api-styles', 'realtime', 'pagination'],
    'Storing data': ['sql-vs-nosql', 'indexing', 'replication', 'sharding', 'consistent-hashing', 'transactions', 'cap', 'consistency', 'bloom-filter', 'search-index', 'geo-index', 'unique-ids', 'object-storage'],
    'Moving work': ['queues', 'pub-sub', 'idempotency', 'outbox', 'saga', 'cqrs'],
    'Staying up': ['rate-limiting', 'circuit-breaker', 'leader-election', 'distributed-locks', 'microservices', 'observability'],
  } },
  design: { name: 'HLD problems', line: 'Whole systems, each built around its hardest part', groups: {
    'Classic systems': ['url-shortener', 'airbnb', 'uber', 'whatsapp', 'instagram', 'twitter', 'youtube', 'netflix', 'notifications', 'payments'],
  } },
  lld: { name: 'LLD concepts', line: 'Clean classes, SOLID and design patterns', groups: {
    'Foundations': ['oop', 'composition', 'single-responsibility', 'open-closed', 'liskov', 'interface-segregation', 'dependency-inversion'],
    'Creating objects': ['factory', 'builder', 'singleton'],
    'Fitting objects together': ['adapter', 'decorator', 'facade', 'proxy'],
    'Changing behaviour': ['strategy', 'observer', 'state', 'command', 'chain'],
    'Many things at once': ['mutex', 'producer-consumer'],
  } },
  code: { name: 'LLD problems', line: 'Class design problems with code you can run', groups: {
    'Warm up': ['tic-tac-toe', 'snake-ladders', 'lru-cache', 'logger'],
    'Real machines': ['parking-lot', 'vending-machine', 'elevator'],
    'Products': ['splitwise', 'movie-tickets', 'meeting-rooms', 'rate-limiter', 'message-broker'],
  } },
};

export const paths = [
  { name: 'New to system design', line: 'The ideas everything else is built on', ids: ['scaling', 'load-balancing', 'caching', 'sql-vs-nosql', 'indexing', 'replication', 'queues', 'rate-limiting', 'url-shortener'] },
  { name: 'HLD round soon', line: 'A focused run before a design interview', ids: ['hld-interview', 'estimation', 'caching', 'sharding', 'consistency', 'idempotency', 'pub-sub', 'airbnb', 'whatsapp', 'twitter', 'cheat-sheet'] },
  { name: 'LLD round soon', line: 'Classes, patterns and working code', ids: ['lld-interview', 'single-responsibility', 'dependency-inversion', 'strategy', 'state', 'observer', 'factory', 'lru-cache', 'parking-lot', 'splitwise'] },
  { name: 'Money and correctness', line: 'Never lose it, never do it twice', ids: ['transactions', 'idempotency', 'outbox', 'saga', 'distributed-locks', 'payments'] },
];
