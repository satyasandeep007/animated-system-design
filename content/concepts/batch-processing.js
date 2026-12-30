lesson({
  id: 'batch-processing', title: 'Analytics: OLTP, OLAP and batch jobs', line: 'Where big reports should run, and how MapReduce and warehouses work',
  idea: 'The database that serves users should not also run big reports. Copy data out to a warehouse built for scanning, and process it in large batches.',
  stage: sketch({
    label: 'Data copied from the app database to a warehouse and processed in batches',
    map: ['users app oltp', '. . lake', 'analyst wh batch'],
    tall: ['users app', 'oltp lake', 'analyst wh', '. batch'],
    boxes: { users: 'client:Users', app: 'service:App', oltp: ['store:App database', 'Rows. Many small reads and writes.'], lake: ['store:Data lake', 'Raw files, cheap and kept for years.'], batch: ['service:Batch job', 'Runs every night over whole days of data.'], wh: ['store:Warehouse', 'Columns. Few, huge scans.'], analyst: 'client:Analyst' },
    wires: 'users-app app-oltp oltp-lake lake-batch batch-wh wh-analyst',
    flows: [
      { name: 'Nightly batch', steps: [
        ['Users work all day', 'Small writes, each a few rows.', 'users>app>oltp=place order', 'oltp ok fast'],
        ['Copy changes out', 'Change data capture streams new rows to cheap files.', 'oltp>lake=new rows', 'lake ok raw files'],
        ['Run the batch at night', 'Map: read files in parallel. Reduce: group and sum.', 'lake>batch=1 day of orders', 'batch wait 40 workers'],
        ['Load the warehouse', 'Clean tables, stored by column.', 'batch>wh=daily sales', 'wh ok updated'],
        ['Reports scan columns', 'Revenue by city for a year, in seconds.', 'analyst>wh=sum by city', 'analyst ok chart'],
      ] },
      { name: 'Report on the app DB', steps: [
        ['A year of orders, live', 'The query reads millions of rows.', '~analyst>wh=report', 'wh wait'],
        ['Users feel it', 'The same disks and caches serve checkout.', '!users>app>oltp=slow checkout', 'oltp bad slow'],
      ] },
    ],
  }),
  points: [
    ['OLTP', 'Online transactions: many small reads and writes by key. Stored by row.'],
    ['OLAP', 'Analytics: few queries, each scanning millions of rows. Stored by column.'],
    ['Batch', 'Process a bounded chunk, such as yesterday, all at once. Simple to rerun.'],
    ['MapReduce idea', 'Map each record in parallel, shuffle by key, reduce each group.'],
  ],
  use: ['Reports, dashboards and finance reconciliation', 'Daily jobs: settlements, statements, fraud model training', 'Anything that reads most of a table'],
  avoid: ['Heavy reports on the production database', 'Batch when users need the answer within seconds, which is stream processing'],
  say: 'The app database serves checkout only. Changes stream into a data lake, a nightly batch builds daily tables in a column store, and finance runs its reports there. A bad day can be rerun because each batch reads a fixed date range.',
  story: [
    ['🏪', 'The shop counter', 'All day the cashier rings up sales one at a time.'],
    ['🌙', 'After closing', 'The owner takes the day\'s receipts to the back office.'],
    ['📊', 'The back office', 'Clerks split the pile, sum by product, and write the monthly book.'],
  ],
  link: 'The counter is OLTP, the back office is the warehouse, and the clerks splitting and summing is MapReduce.',
  why: 'A query that sums a year of orders touches millions of rows. On the database that serves users, it competes for the same disk, memory and locks, and checkout slows down. Row storage is also the wrong shape for it: reading one column means reading every column. A separate, column based copy fits analytics and protects users.',
  how: [
    ['Copy data out', 'Change data capture or a nightly export into cheap files.'],
    ['Keep raw files', 'A data lake keeps the original, so jobs can be rerun.'],
    ['Process in batches', 'Each run reads a fixed window, such as one day.'],
    ['Load a column store', 'The warehouse reads only the columns a query uses.'],
    ['Make runs repeatable', 'Rerunning a day replaces its output instead of adding to it.'],
  ],
  example: ['Why columns win for reports', ['Orders table: 100 million rows, 30 columns, 200 bytes a row: 20 GB.', 'A row store reads all 20 GB to sum one column.', 'A column store reads only amount and city: about 1.3 GB.', 'Compressed, maybe 300 MB.', 'Seconds instead of minutes, and no load on checkout.']],
  real: [
    ['Warehouses', 'BigQuery, Snowflake, Redshift, ClickHouse.'],
    ['Batch engines', 'Spark, and Hadoop MapReduce before it.'],
    ['Fintech', 'End of day settlement and reconciliation are classic batch jobs.'],
  ],
  words: [
    ['OLTP and OLAP', 'Serving transactions versus running analytics.'],
    ['Column store', 'Data stored one column at a time.'],
    ['ETL and ELT', 'Extract, transform, load, in that order or with load before transform.'],
    ['Data lake', 'Cheap storage for raw files.'],
  ],
  oops: [
    ['Reports on the primary database', 'They slow users. At least use a replica, better a warehouse.'],
    ['Jobs that cannot be rerun', 'Append-only output doubles numbers on a rerun. Replace the window.'],
  ],
  quiz: [
    ['Where should a yearly revenue report run?', ['In a warehouse', 'On the app database', 'In the browser'], 'It scans a lot and should not slow users.'],
    ['Why store analytics by column?', ['Queries read few columns of many rows', 'It is easier to update', 'Rows are too small'], 'Only the needed columns are read.'],
    ['What makes a batch easy to fix?', ['It can be rerun for a fixed window', 'It runs once ever', 'It has no input'], 'Rerun the bad day and its output is replaced.'],
  ],
  remember: ['Serve users and run reports in different places.', 'Columns for scans, rows for transactions.', 'Batches should be safe to rerun.'],
  questions: [
    ['Batch or stream?', 'Batch when an answer by tomorrow is fine and simple reruns matter. Stream when users or fraud checks need it within seconds. Many systems do both.'],
    ['How do you keep the warehouse correct?', 'Compare counts and totals with the source every day, and rerun a window when they differ.'],
  ],
  more: ['stream-processing', 'cqrs', 'replication', 'object-storage'],
});
