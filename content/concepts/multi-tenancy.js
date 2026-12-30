lesson({
  id: 'multi-tenancy', title: 'Multi-tenancy', line: 'Serve many customer companies from one system, safely and fairly',
  idea: 'Each business customer is a tenant. Decide how much they share, keep their data apart, and stop one big tenant from slowing the others.',
  stage: sketch({
    label: 'Requests from two tenants checked, limited and stored apart',
    map: ['acme api shared', 'bolt . big'],
    tall: ['acme bolt', 'api .', 'shared big'],
    boxes: { acme: 'client:Tenant A', bolt: 'client:Tenant B', api: ['service:API', 'Reads the tenant from the token. Every query is filtered by it.'], shared: ['store:Shared DB', 'Small tenants share tables, with tenant_id on every row.'], big: ['store:Own DB', 'The biggest tenant gets its own database.'] },
    wires: 'acme-api bolt-api api-shared api-big',
    flows: [
      { name: 'Keep them apart', steps: [
        ['Tenant A asks for invoices', 'The tenant comes from the signed token, never from the URL.', 'acme>api=GET /invoices', 'api wait tenant A'],
        ['The query is filtered', 'WHERE tenant_id = A is added by one shared layer, not by hand.', 'api>shared=only tenant A', 'shared ok 120 rows'],
        ['Tenant B is huge', 'It lives in its own database, routed by a tenant map.', 'bolt>api>big=GET /invoices', 'big ok own DB'],
      ] },
      { name: 'Noisy neighbour', steps: [
        ['Tenant B runs a giant export', 'Without limits it uses all workers.', '~bolt>api=export 10 M rows', 'api wait busy'],
        ['Limits per tenant', 'Each tenant has its own rate limit and job quota.', '!bolt>api=429 for B', 'api ok A still fast'],
      ] },
    ],
  }),
  points: [
    ['Silo, bridge or pool', 'Own stack per tenant, own schema in a shared database, or shared tables with tenant_id.'],
    ['Isolation in one place', 'A data layer or row level security adds the tenant filter, so nobody forgets it.'],
    ['Fairness', 'Rate limits, quotas and separate queues per tenant stop noisy neighbours.'],
    ['Mixed models', 'Small tenants pooled, the largest or most regulated on their own.'],
  ],
  use: ['B2B software where each customer is a company', 'Platforms serving partners or merchants', 'When data of one customer must never be seen by another'],
  avoid: ['Copying the whole stack for every small tenant, which is costly to run', 'Shared tables without an enforced tenant filter'],
  say: 'Merchants are tenants. Small ones share tables with tenant_id, enforced by row level security, and the largest get their own database through a tenant map. Each tenant has its own rate limit and job queue, so one big export cannot slow the rest.',
  story: [
    ['🏢', 'An office building', 'Many companies rent floors in one building.'],
    ['🔑', 'Keys per floor', 'Your card opens your floor only.'],
    ['🛗', 'Shared lifts', 'One company moving furniture all morning should not block the lifts for everyone.'],
  ],
  link: 'The building is your system, each floor is a tenant, the key card is the tenant check, and fair use of the lifts is the per tenant limit.',
  why: 'One copy of the system per customer is easy to reason about but costly and slow to upgrade. Sharing everything is cheap, but one missing filter leaks another company\'s data, and one heavy customer slows all the others. Multi-tenancy is choosing what to share and enforcing the walls between tenants.',
  how: [
    ['Get the tenant from identity', 'From the signed token or API key, never from a URL or body field.'],
    ['Put tenant_id on every row', 'And in every index that queries use.'],
    ['Enforce the filter once', 'Row level security or one data access layer.'],
    ['Limit per tenant', 'Rate limits, job queues and storage quotas.'],
    ['Allow moving tenants', 'A tenant map lets you move a growing tenant to its own database.'],
  ],
  example: ['Choosing the model', ['5,000 small tenants, 3 very large ones.', 'A database each: 5,003 databases to upgrade and pay for.', 'All shared: the 3 large ones fill the tables and slow queries.', 'Mixed: 1 shared cluster for 5,000, own databases for 3.', 'The tenant map says where each one lives.']],
  real: [
    ['SaaS products', 'Most business software runs many companies on shared infrastructure.'],
    ['Postgres row level security', 'The database itself adds the tenant filter to every query.'],
    ['Cloud accounts', 'Each account is a tenant with its own limits.'],
  ],
  words: [
    ['Tenant', 'One customer organisation and all its data.'],
    ['Noisy neighbour', 'A tenant whose load hurts others.'],
    ['Silo and pool', 'Own resources per tenant versus shared resources.'],
    ['Row level security', 'Database rules that hide rows of other tenants.'],
  ],
  oops: [
    ['Trusting a tenant id from the request', 'Anyone can change it. Read it from the signed token.'],
    ['Caches without the tenant in the key', 'Tenant A gets tenant B\'s cached page.'],
  ],
  quiz: [
    ['Where should the tenant id come from?', ['The signed token or API key', 'A URL parameter', 'A form field'], 'Anything else can be changed by the caller.'],
    ['What stops noisy neighbours?', ['Limits and queues per tenant', 'A bigger database', 'More logs'], 'Each tenant gets a fair share.'],
    ['What is a common leak?', ['A cache key without the tenant', 'Too many indexes', 'HTTPS'], 'Every key and query needs the tenant.'],
  ],
  remember: ['Tenant from identity, filter everywhere.', 'Pool small tenants, silo the giants.', 'Limits per tenant.'],
  questions: [
    ['How do you prove tenants cannot see each other?', 'Enforce the filter in one place, add tests that try to read across tenants, and scan logs for queries without a tenant.'],
    ['How do you move a tenant to its own database?', 'Copy its rows, keep them in sync by events, switch the tenant map, then delete the old rows.'],
  ],
  more: ['rate-limiting', 'sharding', 'authentication', 'bulkheads'],
});
