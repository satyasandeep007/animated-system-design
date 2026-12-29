lesson({
  id: 'sql-vs-nosql', title: 'SQL and NoSQL', line: 'Pick by how you read and what must never go wrong',
  idea: 'SQL keeps related facts correct together. NoSQL stores data in the shape you read it, and spreads easily over many machines.',
  stage: sketch({
    label: 'The same order stored in a SQL database and in a document database',
    map: ['app users', '. orders', '. items', 'app2 doc'],
    tall: ['app . app2', 'users orders items', '. doc .'],
    boxes: { app: 'client:Shop (SQL)', users: ['store:users', 'Each fact lives in one place. Change the name of a user once and it is right everywhere.'], orders: 'store:orders', items: 'store:order_items', app2: 'client:Shop (NoSQL)', doc: ['store:order document', 'The whole order in one record: buyer, items and total. One read gets all of it.'] },
    wires: 'app-users app-orders app-items app2-doc',
    flows: [
      { name: 'Show one order', steps: [
        ['SQL joins the parts', 'Three tables are combined into one answer. The database is good at this.', 'app>users=who | app>orders=which | app>items=what', 'users ok; orders ok; items ok'],
        ['A document is already whole', 'One key, one read. The key also tells which machine has it.', 'app2>doc=order 88', 'doc ok 1 read'],
      ] },
      { name: 'A new question', steps: [
        ['"Which products sold best last week?"', 'Nobody planned for this question.', 'app>orders | app>items', 'orders ok; items ok a new query'],
        ['SQL can answer it today', 'Any columns can be joined and filtered. Add an index if it is slow.', '', 'items ok answered'],
        ['Documents are stored by order, not by product', 'You must read every order, or keep a second copy arranged by product.', '!app2>doc=read all of them', 'doc bad full scan'],
      ] },
      { name: 'A user changes name', steps: [
        ['SQL changes one row', 'Every order shows the new name, because orders only hold the user id.', 'app>users=new name', 'users ok 1 row'],
        ['Documents hold copies', 'The name is inside 300 orders. Change them all, or decide that old orders keep the old name.', '~app2>doc=300 updates', 'doc wait 300 copies'],
      ] },
    ],
  }),
  points: [
    ['Relational', 'Postgres, MySQL. Tables, joins, constraints and transactions. The best default for a new product.'],
    ['Document', 'MongoDB, Firestore. One record holds a nested object. Good when you read and write the whole thing together.'],
    ['Wide column and key-value', 'Cassandra, DynamoDB. Huge write volume, but you must know your queries before you design the table.'],
    ['Graph and time series', 'Neo4j for paths between things, Timescale or ClickHouse for measurements over time. Use them for those jobs.'],
  ],
  use: ['SQL for money, bookings, stock and anything with rules between records', 'Key-value or wide column for chat messages, events and sessions at a very large scale', 'Both. Many systems keep the truth in SQL and a copy elsewhere for fast reads'],
  avoid: ['Choosing NoSQL "because it scales". One SQL server handles thousands of writes a second', 'Joining by hand in application code', 'Thinking NoSQL has no schema. It only moves into your code'],
  say: 'I start with Postgres, because orders need transactions and the questions will change. Chat messages go to a wide column store: they are written very often and always read by conversation and time, so I never need a join.',
  story: [
    ['🗂️', 'The tidy office', 'Every customer is written once, on one card. Orders only point to the card. Change an address once and it is right everywhere.'],
    ['📦', 'The packed box', 'Another office puts everything about one order in a box: name, address, items. Take the box and you have it all.'],
    ['🤔', 'Which one is better?', 'Finding "all orders from Pune" is easy with cards. Grabbing order 7 is easier with boxes.'],
  ],
  link: 'The cards are SQL tables with relations. The boxes are documents in a NoSQL store. You choose by the questions you will ask.',
  why: 'Data has a shape and questions have a shape. SQL databases store each fact once and let you join facts in any way later. NoSQL databases store data the way you will read it, so one read gets everything and data spreads easily over many machines. Each makes something easy and something else hard.',
  how: [
    ['SQL: each fact once', 'Users, orders and items are tables. An order holds a user id and not the name. A join puts them together when you ask.'],
    ['SQL: rules and transactions', 'The database refuses an order for a user who does not exist, and several changes happen together or not at all.'],
    ['NoSQL: shaped for reading', 'An order document holds the name, address and items. One read by id gets it all, with no join.'],
    ['NoSQL: spread by key', 'The key decides which machine holds the data. More machines give more room for reads and writes, as long as you ask by that key.'],
    ['The price of copies', 'If the name is in 500 order documents, a change means 500 updates, or you decide that old orders keep the old name.'],
  ],
  example: ['An online shop', ['Question 1: show order 7. Both are fast.', 'Question 2: which products sold best in May in Pune? SQL: one query with joins.', 'NoSQL: you had to plan for it, with a second copy of the data by city and month.', 'Load: 2,000 orders a second at the peak. One good SQL server can do that.', 'So start with SQL. Move one part out when it really outgrows it.']],
  real: [
    ['PostgreSQL, MySQL', 'Money, orders, users. The default for most products.'],
    ['MongoDB, Firestore', 'Documents with a free shape, such as product details.'],
    ['Cassandra, DynamoDB', 'Huge write loads with a known key, such as messages or sensor data.'],
    ['Redis', 'A key-value store in memory, for caches, sessions and counters.'],
  ],
  words: [
    ['Schema', 'The fixed plan of tables, columns and types.'],
    ['Join', 'Putting rows from two tables together by a shared id.'],
    ['Denormalise', 'Keep copies of a fact in several places to make reading easier.'],
  ],
  oops: [
    ['"NoSQL because it scales"', 'Give the load and the questions first. One SQL server with read copies goes a very long way.'],
    ['"NoSQL has no schema"', 'The schema still exists, but it lives in your code, and old documents may have old shapes.'],
    ['"NoSQL cannot do transactions"', 'MongoDB and DynamoDB can, with limits. Say what you need and check that store.'],
  ],
  quiz: [
    ['You build a bank ledger. What do you choose first?', ['A SQL database', 'A document store', 'A cache'], 'Rules, relations and transactions matter most here.'],
    ['You store 500,000 sensor values a second, always read by sensor and time. What fits?', ['A wide-column store such as Cassandra', 'A graph database', 'One MySQL server'], 'Very many writes and one known question are what it is made for.'],
    ['What is the drawback of putting the user name into each order document?', ['A name change must reach many documents', 'Reading an order gets slower', 'The order cannot have an id'], 'You trade easy reads for harder updates.'],
  ],
  remember: ['Start from the questions, not from the product.', 'SQL: each fact once, joined later. NoSQL: shaped for one read.', 'SQL is the safe default.'],
  questions: [
    ['Does NoSQL support transactions?', 'Many do now, usually within one record or one partition cheaply, and across partitions with limits and extra cost. Check the exact product.'],
    ['What do ACID and BASE mean?', 'ACID: a change fully happens or not at all, and stays correct. BASE: the system stays available and copies agree after a while.'],
    ['How do you model data for DynamoDB or Cassandra?', 'List the queries first. Choose a partition key that spreads the load and a sort key that gives the order you read in. One table often serves one query.'],
    ['Can SQL scale out?', 'Reads scale with replicas. Writes scale with sharding, by hand, or with a distributed SQL database such as Spanner or CockroachDB.'],
  ],
  more: ['choosing-a-database', 'indexing', 'transactions', 'sharding'],
});
