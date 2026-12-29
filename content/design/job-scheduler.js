lesson({
  id: 'job-scheduler', title: 'Job scheduler', line: 'Run a million jobs at the right time, once, even when machines die',
  idea: 'Store every job with its next run time, let many workers claim due jobs with a lease, and make each job safe to run twice, because sometimes it will be.',
  problem: 'Two workers run the same job',
  facts: [['1 row', 'per job, with the time it should next run'], ['30 s', 'lease, renewed while a worker is busy, so a dead worker\'s job is picked up again'], ['At least once', 'is what you can promise. Exactly once needs the job itself to be idempotent']],
  needs: [['Must have', 'One-off and repeating jobs', 'Run at 9:00 tomorrow, or every hour.'], ['Must have', 'On time', 'Within a few seconds of the planned time.'], ['Must have', 'Retries', 'A failed job runs again with growing pauses.'], ['Must have', 'Status', 'What ran, when, and how it ended.'], ['Later', 'Job chains', 'Run B after A has finished.'], ['Not now', 'A visual workflow editor', 'Jobs are defined in code.']],
  targets: [['Once', 'A job runs once per planned time, as far as anyone can see', 'A report mailed twice looks broken. A payout twice costs money'], ['On time', '99% start within 5 seconds of the plan', 'Some jobs are reminders people wait for'], ['Survive', 'No job lost when a worker or the scheduler dies', 'Missed jobs are silent bugs'], ['Scale', 'Millions of jobs, thousands due a second', 'Every customer adds their own']],
  size: { users: 1, writes: 20, reads: 1, size: 1, unit: 'KB', write: 'Jobs run', read: 'Status reads', writeSays: 'Peaks at the top of each hour, when "every hour" jobs are due together.', readSays: 'Small. Mostly dashboards.' },
  system: sketch({
    label: 'Architecture of a distributed job scheduler. Press a box to read what it does.',
    map: ['app api jobs', 'poller queue workers', '. runs target'],
    tall: ['app api', 'jobs poller', 'queue workers', 'runs target'],
    boxes: {
      app: ['client:Our services', 'Say "send this report every Monday at 9".'], api: ['edge:Jobs API', 'Saves the job with its next run time.'], jobs: ['store:Jobs table', 'One row per job: next run, lease owner, lease end, tries.'],
      poller: ['service:Pollers', 'Several of them. Each claims a batch of due jobs with SKIP LOCKED.'], queue: ['queue:Ready jobs', 'Claimed jobs wait here for a free worker.'], workers: ['service:Workers', 'Run the job, renew the lease, report the result.'],
      runs: ['store:Run history', 'One row per run: start, end, result.'], target: ['service:Job code', 'Sends the report, makes the payout, and so on.'],
    },
    wires: 'app-api api-jobs jobs-poller poller-queue queue-workers workers-target ?workers-jobs ?workers-runs',
    flows: [
      { name: 'A job comes due', steps: [
        ['Save the job', 'Every Monday at 9:00. Next run: Monday 9:00.', 'app>api>jobs=weekly report', 'jobs ok next Mon 9:00'],
        ['Claim due jobs', 'UPDATE ... WHERE next_run <= now AND lease is free, with SKIP LOCKED, 100 at a time.', 'poller>jobs>poller=claim 100', 'jobs wait leased to p1'],
        ['Run it', 'A worker takes it and renews the lease every 10 seconds while it works.', 'poller>queue>workers>target=run', 'target ok report sent'],
        ['Done, plan the next', 'Write the run, set next run to next Monday, free the lease, in one transaction.', 'workers>jobs=next Mon | workers>runs=ok', 'jobs ok next week; runs ok'],
      ] },
      { name: 'A job fails', steps: [
        ['The report service is down', 'The job throws an error.', '!workers>target=run', 'target down'],
        ['Try again later', 'Next run in 1 minute, then 5, then 30. After 5 tries, mark it failed and alert.', 'workers>jobs=retry in 1 min', 'jobs wait try 2'],
      ] },
    ],
    faults: [
      { name: 'A worker dies mid-job', steps: [
        ['The worker crashes', 'It stops renewing the lease.', '!workers>target=crash', 'workers down'],
        ['The lease runs out', 'After 30 seconds the row is due again.', '', 'jobs wait lease ended'],
        ['Another worker runs it', 'The job may now run twice, so the job itself must be safe to repeat.', 'poller>queue>workers>target=run again', 'target ok key stops a double'],
      ] },
      { name: 'A poller dies', steps: [
        ['One poller is gone', 'The others keep claiming. SKIP LOCKED means they never fight over the same rows.', '!poller>jobs=gone', 'poller down; jobs ok others claim'],
      ] },
    ],
  }),
  board: {
    load: 'Millions of stored jobs, up to 5,000 due a second at the top of an hour.',
    map: [
      'app api jobs jobs runs',
      'note1 pollers jobs jobs dead',
      'note2 pollers ready workers target',
      'clock alerts ready workers target',
    ],
    zones: { 'Job code': ['teal', 'target'] },
    boxes: {
      app: ['client:Our services', 'Create, cancel', 'Cron text or one time'], api: ['edge:Jobs API', 'Checks, saves', 'Works out the next run'],
      jobs: ['store:Jobs table', 'PostgreSQL, partitioned', 'next_run, lease_owner, lease_until, tries. Index on next_run.'], runs: ['store:Run history', 'One row per run', 'Kept 90 days'], dead: ['store:Failed jobs', 'After 5 tries', 'For a person'],
      pollers: ['service:Pollers', 'Several, no leader', 'Claim due rows with SKIP LOCKED in batches of 100.'], ready: ['queue:Ready', 'In memory or Redis', 'Short buffer'], workers: ['service:Workers', 'Renew lease every 10 s', 'Report the result and plan the next run in one transaction.'],
      target: ['service:Job code', 'Idempotent', 'A key per run'], clock: ['state:Clock', 'UTC, NTP', 'Time zones only when planning'], alerts: ['service:Alerts', 'Late and failed', 'Backlog of due jobs'],
    },
    notes: { note1: ['Lease, not lock', 'A claim ends by itself after 30 s. A dead worker never holds a job for ever.'], note2: ['Run key', 'job id plus planned time. The job code uses it to avoid doing the work twice.'] },
    lines: ['app>api=new job', 'api>jobs=next run', 'pollers>jobs=claim due', 'pollers>ready=batch', 'ready>workers=take', 'workers>target=run', 'workers>jobs=next run', '.workers>runs=result', '.jobs>dead=5 failures', '.clock>pollers=now', '.runs>alerts=late?'],
    draw: [
      ['A job is a row', 'The API works out the next run time from the cron text and saves one row. Time zones are only used here.', 'app api jobs clock'],
      ['Claim with a lease', 'Several pollers claim due rows with SKIP LOCKED. A claim is a lease that ends by itself, so no leader is needed.', 'pollers note1'],
      ['Run it', 'Workers renew the lease while busy, then save the result and the next run time together. The job gets a run key.', 'ready workers target note2'],
      ['Remember and warn', 'History for each run, failed jobs for a person, and an alert when jobs start late.', 'runs dead alerts'],
    ],
  },
  ideas: [['Jobs live in a table', 'Next run time plus an index makes "what is due now?" one cheap query.'], ['Leases end by themselves', 'A claim has an end time. A dead worker loses it without anyone cleaning up.'], ['SKIP LOCKED shares the work', 'Many pollers claim different rows at once and never wait for each other.'], ['Idempotent jobs', 'A run key of job id and planned time lets the job notice it already did the work.']],
  hard: sketch({
    label: 'Two workers and one due job',
    map: ['w1 row', 'w2 .'],
    tall: ['w1 w2', 'row .'],
    boxes: { w1: 'service:Worker 1', w2: 'service:Worker 2', row: ['store:Job 42', 'Due at 9:00.'] },
    wires: 'w1-row w2-row',
    flows: [
      { name: 'Read, then run', steps: [
        ['Both read "due"', 'At 9:00:00 both see job 42.', 'row>w1=due | row>w2=due', 'row - due'],
        ['Both run it', 'The report goes out twice.', '!w1>row=running | !w2>row=running', 'row bad ran twice'],
      ] },
      { name: 'Claim with a lease', steps: [
        ['Both try to claim', 'UPDATE jobs SET lease_owner = me, lease_until = now + 30 s WHERE id = 42 AND (lease_until < now OR lease_until IS NULL).', 'w1>row=claim | w2>row=claim', 'row wait'],
        ['One row changed, one did not', 'Worker 2 changed no row, so it moves on.', 'row>w1=yours | !row>w2=taken', 'row ok leased to 1; w2 - skips'],
        ['Worker 1 freezes for a minute', 'The lease ends and worker 2 claims it. Worker 1 wakes and must check its lease before saving.', '!w1>row=save?', 'row ok leased to 2; w1 bad lost lease'],
      ] },
    ],
  }),
  options: [['Database rows with leases and SKIP LOCKED', 'Simple, durable, no leader', 'The database is the limit at very high rates', 'Up to thousands of due jobs a second'], ['One leader that hands out jobs', 'Easy to reason about', 'Leader election, and one machine as the bottleneck', 'Small systems'], ['Time-sorted queue in Redis', 'Very fast', 'Can lose jobs when a node fails', 'Short delays where a loss is fine']],
  pick: 0,
  apis: [
    { verb: 'POST', path: '/v1/jobs', title: 'Create a job', why: 'Once or on a schedule.', via: ['Jobs API', 'Jobs table'], ask: `{
  "name": "weekly-report",
  "cron": "0 9 * * MON",
  "time_zone": "Asia/Kolkata",
  "target": "reports.send",
  "payload": { "team": 4 }
}`, get: `201 Created
{ "id": "job_42", "next_run": "2027-01-04T03:30:00Z" }`, rules: ['Times are stored in UTC. The time zone is used to work out the next run, so 9:00 stays 9:00 when clocks change.', 'Unique on name per owner, so creating it twice returns the same job.'] },
    { verb: 'DELETE', path: '/v1/jobs/{id}', title: 'Cancel', why: 'Stop future runs.', via: ['Jobs API', 'Jobs table'], ask: 'DELETE /v1/jobs/job_42', get: '204 No Content', rules: ['A run already started finishes. Say so.'] },
    { verb: 'GET', path: '/v1/jobs/{id}/runs', title: 'History', why: 'What ran and how it ended.', via: ['Jobs API', 'Run history'], ask: 'GET /v1/jobs/job_42/runs?limit=20', get: `200 OK
{ "items": [{ "planned": "...", "started": "...", "result": "ok" }] }`, rules: ['Kept for 90 days.'] },
  ],
  tables: [
    { name: 'jobs', cols: [['id', 'bigint', 'PK'], ['cron', 'text'], ['time_zone', 'text'], ['next_run', 'timestamp'], ['lease_owner', 'text'], ['lease_until', 'timestamp'], ['tries', 'int']], note: 'Index on next_run where the job is active. Partitioned by next_run when it gets big.' },
    { name: 'job_runs', cols: [['id', 'bigint', 'PK'], ['job_id', 'bigint', 'jobs'], ['planned_at', 'timestamp'], ['started_at', 'timestamp'], ['result', 'text']], note: 'Unique on job_id and planned_at, which is also the run key.' },
  ],
  stores: [['PostgreSQL', 'Jobs and runs', 'Transactions, SKIP LOCKED and durable leases'], ['A short in-memory queue', 'Claimed jobs', 'Smooths the hand-over from pollers to workers']],
  pitch: 'Each job is a row with its next run time in UTC. Several pollers claim due rows with an UPDATE and SKIP LOCKED in batches, setting a 30-second lease. Workers renew the lease while busy, then save the result and the next run time in one transaction. A dead worker\'s lease runs out and another worker picks the job up, so runs are at least once, and the job code uses a run key of job id and planned time to avoid doing the work twice.',
  tradeoffs: [['Leases in the database', 'A leader that assigns work', 'More load on the database'], ['At least once', 'Trying for exactly once', 'Jobs must be safe to repeat'], ['Batches of 100', 'One row at a time', 'A job can wait a second for its batch'], ['Times in UTC', 'Local times', 'Converting when planning, never when running']],
  how: [
    ['One cron on one machine', 'Simple, until that machine dies and nothing runs.'],
    ['Many machines, same cron', 'Now every job runs once on each machine.'],
    ['Jobs in a table', 'One row per job with its next run time. Any machine can ask what is due.'],
    ['Claim with a lease', 'A conditional UPDATE with an end time. SKIP LOCKED lets pollers share without waiting.'],
    ['Handle the crash', 'A lease that runs out hands the job to someone else. Make the job safe to repeat with a run key.'],
    ['Retries and alarms', 'Growing pauses, a failed list after 5 tries, and an alert when jobs start late.'],
  ],
  oops: [
    ['Running cron on every server', 'Each job runs once per server. Claim jobs from a shared table.'],
    ['A lock without an end time', 'A dead worker holds the job for ever. Use a lease that ends by itself.'],
    ['Storing "9:00 local" as a fixed UTC time', 'Clocks change twice a year in many places. Keep the time zone and work out each next run.'],
  ],
  words: [
    ['Lease', 'A claim with an end time. The owner must renew it or lose it.'],
    ['SKIP LOCKED', 'A SQL option that skips rows another transaction has locked, so many workers can share a queue table.'],
    ['Cron expression', 'A short text like "0 9 * * MON" that says when a job repeats.'],
    ['At least once', 'Every job runs, sometimes twice. The job must cope with that.'],
  ],
  quiz: [
    ['A worker dies halfway through a job. What happens?', ['Its lease runs out and another worker runs the job', 'The job is lost', 'The scheduler stops'], 'The lease ends by itself, so no one has to clean up.'],
    ['Why does the job need a run key?', ['It may run twice, and the key lets it notice', 'To sort jobs', 'To save memory'], 'At least once means sometimes twice.'],
    ['Why store the time zone with a repeating job?', ['So 9:00 stays 9:00 when clocks change', 'To show it on the screen', 'Databases need it'], 'UTC alone shifts by an hour twice a year in many places.'],
  ],
  remember: ['A job is a row with a next run time.', 'Claim with a lease, share with SKIP LOCKED.', 'At least once, so jobs carry a run key.'],
  questions: [
    ['A million jobs are all due at exactly 9:00. What happens?', 'The pollers claim them in batches as fast as workers can run them, so some start a minute late. Spread start times with a small random offset where the exact second does not matter.'],
    ['How do you run job B only after job A?', 'When A finishes, its worker creates or releases B in the same transaction. For longer chains, a workflow engine that saves each step is a better fit.'],
    ['What if the whole scheduler is down for an hour?', 'When it comes back, every missed job is due. Each job says what to do: run once to catch up, run every missed time, or skip.'],
    ['Why not use a message queue with delayed messages?', 'Fine for short delays. For jobs months ahead, cancelling, changing and listing them is much easier in a table.'],
  ],
  pushback: [
    ['Due jobs grow 10 times. What breaks first?', 'The claim query on one table. Partition jobs by a hash and give each poller group its own partitions, so claims touch fewer rows and never collide.'],
    ['How do you move from cron files on servers to this without running jobs twice?', 'Load each cron job into the table, disabled. For each job, turn off the old cron line and enable the row in the same release, one job group at a time, and compare run history for a week.'],
    ['Which numbers do you alert on?', 'How late jobs start compared with their plan, the number of due but unclaimed jobs, and jobs that hit the failed list. Lateness is the first sign the system is too small.'],
    ['Who owns a failing job?', 'The team whose job code it is. The scheduler team owns starting on time and reporting results, so each job carries an owner field for alerts.'],
  ],
  more: ['distributed-locks', 'leader-election', 'task-scheduler', 'idempotency'],
});
