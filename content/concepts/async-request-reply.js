lesson({
  id: 'async-request-reply', title: 'Async request-reply', line: 'Answer 202 now and let the client fetch the result later',
  idea: 'When work takes longer than a request should, accept it, return a job id at once, and let the client poll a status link or get a callback.',
  stage: sketch({
    label: 'A report request accepted at once and finished by a worker',
    map: ['client api queue', '. jobs worker'],
    boxes: { client: 'client:Client', api: ['service:API', 'Checks the request and answers in milliseconds.'], queue: 'queue:Job queue', worker: ['service:Worker', 'Builds the report. Takes 2 minutes.'], jobs: ['store:Job table', 'Status and result link for each job.'] },
    wires: 'client-api api-queue queue-worker worker-jobs api-jobs',
    flows: [
      { name: 'Polling', steps: [
        ['Ask for the report', 'The API saves a job and puts it on the queue.', 'client>api>queue=build report', 'queue ok 1 job'],
        ['202 at once', 'With a status link and a hint of when to look again.', 'api>client=202, /jobs/77', 'client ok job 77'],
        ['Check the status', 'Still running. Try again in 30 seconds.', 'client>api>jobs=GET /jobs/77', 'jobs wait running'],
        ['The worker finishes', 'It stores the file and marks the job done.', 'queue>worker>jobs=done', 'jobs ok done'],
        ['Fetch the result', 'The status points to the file.', 'client>api>jobs=GET /jobs/77', 'client ok download'],
      ] },
      { name: 'Callback', steps: [
        ['A callback link is given', 'The client sends a URL to call when done.', 'client>api>queue=+ callback url', 'queue ok'],
        ['The worker calls back', 'Signed, retried, and safe to receive twice.', 'worker>jobs=done | worker>queue=notify client', 'client ok no polling'],
      ] },
    ],
  }),
  points: [
    ['202 Accepted', 'Means "I took it", not "it is done". Comes with a status link.'],
    ['Status resource', 'GET /jobs/77 says queued, running, done or failed, and links the result.'],
    ['Poll or call back', 'Polling is simple. Callbacks (webhooks) save calls but need retries and signatures.'],
    ['Idempotent submit', 'A key on the request stops a retry from starting two jobs.'],
  ],
  use: ['Work over a few seconds: reports, exports, video, KYC checks, payouts', 'Work that depends on a slow outside party', 'Anything a load balancer or phone would time out on'],
  avoid: ['Quick work that fits in one request', 'Clients that cannot poll or receive callbacks'],
  say: 'Exports return 202 with a job id and a status link. A worker builds the file from a queue. The client polls with a Retry-After hint or gets a signed callback, and the submit is idempotent so a retry does not start a second export.',
  story: [
    ['👕', 'A dry cleaner', 'You hand in a suit and get a ticket. You do not wait at the counter.'],
    ['🎫', 'The ticket number', 'You can call and ask "is 77 ready?"'],
    ['📞', 'Or they call you', 'Leave your number and they ring when it is done.'],
  ],
  link: 'The ticket is the job id, calling the shop is polling, and their phone call is the callback.',
  why: 'Holding a connection open for minutes ties up servers, breaks on load balancer timeouts, and fails on phones that lose signal. If the request times out, the client retries and starts the same work twice. Accepting quickly and tracking the job separately keeps requests short and gives a clear status.',
  how: [
    ['Validate and save a job', 'Check the input, store the job with status queued.'],
    ['Queue the work', 'A worker picks it up. Use the outbox if saving and queueing must both happen.'],
    ['Return 202 and a link', 'Location: /jobs/77, and Retry-After: 30.'],
    ['Update status as you go', 'running, then done with a result link, or failed with a reason.'],
    ['Offer a callback too', 'Signed, retried with backoff, and safe to receive twice.'],
  ],
  example: ['Picking a polling interval', ['The job takes about 2 minutes.', 'Polling every second: 120 calls per job.', 'Retry-After 30 seconds: 4 or 5 calls.', 'With 10,000 jobs an hour that is 1.2 million calls against about 50,000.', 'A callback needs one call per job.']],
  real: [
    ['Cloud APIs', 'Long operations return an operation id to check.'],
    ['Payment providers', 'A payment starts as pending and the final result comes by webhook.'],
    ['Video and file processing', 'Upload, get a job, poll or wait for a notice.'],
  ],
  words: [
    ['202 Accepted', 'The request was taken but not finished.'],
    ['Retry-After', 'A header that says when to ask again.'],
    ['Callback', 'A URL the server calls when the job ends.'],
  ],
  oops: [
    ['Returning 200 before the work is done', 'Clients think it worked. Use 202 and a status.'],
    ['No idempotency key on submit', 'A retry after a timeout starts the same job twice.'],
  ],
  quiz: [
    ['What does 202 mean?', ['Accepted, not finished', 'Done', 'Not allowed'], 'The work continues after the answer.'],
    ['Why give Retry-After?', ['So clients do not poll too often', 'To cache the answer', 'To log in'], 'It turns 120 calls into 4.'],
    ['What must a callback receiver handle?', ['The same notice arriving twice', 'Only one notice ever', 'No signatures'], 'Callbacks are retried, so they repeat.'],
  ],
  remember: ['202 plus a status link.', 'Poll with a hint, or get a callback.', 'Make the submit idempotent.'],
  questions: [
    ['Poll or callback?', 'Poll when clients are browsers or simple scripts. Callback when the client is a server that can receive calls, and keep the status link anyway as a backup.'],
    ['What if the worker crashes mid-job?', 'The queue gives the job to another worker after a timeout, so the work must be safe to repeat, and the status shows how many tries.'],
  ],
  more: ['queues', 'idempotency', 'webhooks', 'outbox'],
});
