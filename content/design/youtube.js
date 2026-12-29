lesson({
  id: 'youtube', title: 'YouTube', line: 'One upload has to become many versions, fast',
  idea: 'Cut the video into short pieces. Many machines can then work on it at the same time, and a viewer can switch quality at any piece.',
  problem: 'Turning one upload into many versions',
  facts: [['4 seconds', 'is a typical length of one piece'], ['5 to 8', 'versions of every video, from small to 4K'], ['Few videos', 'get most of the views']],
  needs: [['Must have', 'Upload', 'Large files over bad connections.'], ['Must have', 'Watch', 'Starts fast, does not stop.'], ['Must have', 'Any screen', 'From an old phone to a big TV.'], ['Must have', 'View count', 'Roughly right.'], ['Later', 'Suggestions', 'What to watch next.'], ['Not now', 'Live video', 'A different design with much less time.']],
  targets: [['Start', 'First picture in under 2 seconds', 'People leave after that'], ['Stops', 'Under 0.5% of watching time', 'The thing viewers hate most'], ['Ready', 'Low quality within minutes', 'The author wants to share it'], ['Safety', 'An upload is never lost', 'It may be the only copy']],
  size: { users: 100, writes: 0.005, reads: 1000, size: 300, unit: 'MB', write: 'Videos uploaded', read: 'Videos watched', writeSays: 'Few, but each one is hours of work for machines.', readSays: 'This must come from a CDN.' },
  system: sketch({
    label: 'Architecture of a video platform. Press a box to read what it does.',
    map: ['author api meta .', '. raw split jobs', 'viewer cdn ready encode', '. views counts .'],
    tall: ['author . viewer', 'api . cdn', 'raw meta ready', 'split jobs encode', 'views . counts'],
    boxes: {
      author: ['client:Author', 'Uploads in parts and can continue after a break.'], viewer: ['client:Viewer', 'The player decides which quality to load.'], api: ['service:API', 'Titles, permissions, upload links and the state of each video.'], meta: ['store:Video data', 'Title, author, state, list of versions.'],
      raw: ['store:Originals', 'Object storage. Kept for later, when better formats come.'], split: ['service:Splitter', 'Cuts at points where a new picture starts, and makes a job for each piece and version.'], jobs: ['queue:Jobs', 'Piece 12 in 720p, and so on.'],
      encode: ['service:Encoders', 'Many machines. Each does one small job and may be stopped at any time.'], ready: ['store:Ready pieces', 'Object storage with every piece in every version, and a list of them.'], cdn: ['edge:CDN', 'Popular pieces, close to the viewers.'],
      views: ['queue:Watch events', 'Started, 30 seconds in, stopped.'], counts: ['store:View counts', 'Added up in groups, with fake views removed.'],
    },
    wires: 'author-api api-meta author-raw raw-split split-jobs jobs-encode encode-ready ready-cdn cdn-viewer views-counts ?viewer-api ?viewer-views ?encode-meta ?raw-encode ?cdn-api',
    flows: [
      { name: 'Upload', steps: [
        ['Tell us about it', 'Title and size. The answer has links for the parts.', 'author>api>meta=new video', 'meta wait uploading'],
        ['Send it in parts', 'Part 37 failed? Send only part 37 again.', 'author>raw=2 GB in parts', 'raw ok complete'],
        ['Cut it up', '10 minutes make 150 pieces of 4 seconds.', 'raw>split>jobs=150 x 6', 'jobs wait 900 jobs'],
        ['Many machines at once', 'The low versions come first, so it can be watched soon.', 'jobs>encode>ready=pieces', 'encode wait working; ready wait 360p done'],
        ['Open for viewers', 'Better versions join as they are finished.', 'encode>meta=360p is ready', 'meta ok can be watched; author ok shared'],
      ] },
      { name: 'Watch', steps: [
        ['Open the page', 'Title, and the address of the list of pieces.', 'viewer>api>meta=video 8', 'meta ok'],
        ['Get the list', 'Which versions exist, and where each piece is.', 'viewer>cdn=list', 'cdn ok'],
        ['Start small', 'The first piece in a low quality, so the picture is there at once.', 'cdn>viewer=360p, piece 1', 'viewer ok playing'],
        ['Then go up', 'That came quickly, so the player asks for 1080p next.', 'cdn>viewer=1080p, piece 2', 'viewer ok sharp'],
        ['The train enters a tunnel', 'The player notices and goes down to 240p instead of stopping.', '~cdn>viewer=240p, piece 9', 'viewer wait less sharp'],
      ] },
      { name: 'Count a view', steps: [
        ['30 seconds watched', 'The player sends a small event.', 'viewer>views=watched', 'views ok'],
        ['Add up in groups', 'Remove robots and repeats, then save one sum.', 'views>counts=+12,400', 'counts ok a bit later'],
      ] },
    ],
    faults: [
      { name: 'An encoder dies', steps: [
        ['Halfway through piece 12', 'It never confirms the job.', '!jobs>encode=piece 12', 'encode down'],
        ['The job comes back', 'Another machine does it. Only 4 seconds of video are done again, not an hour.', 'jobs>encode>ready=piece 12', 'encode ok; ready ok'],
        ['Same piece, same name', 'If both finish, the second simply writes the same file again.', '', 'ready ok no copies'],
      ] },
      { name: 'CDN location is down', steps: [
        ['Nothing comes from the nearest place', 'The player has a few pieces saved up.', '!cdn>viewer=timeout', 'cdn down; viewer wait 20 s saved'],
        ['Use another one', 'The list has a second address. The viewer notices nothing.', 'ready>cdn>viewer=next location', 'cdn ok 2nd place; viewer ok'],
      ] },
      { name: 'A flood of uploads', steps: [
        ['The line gets long', '900 jobs for each video.', 'split>jobs=many', 'jobs bad 2 h behind'],
        ['Short and popular first', 'Low versions and authors with many viewers go first. 4K can wait for the night.', 'jobs>encode=360p first', 'jobs wait sorted; encode ok'],
      ] },
    ],
  }),
  board: {
    load: 'Only about 17 uploads a second at the busiest time, but 17,000 videos started. 55 PB of new video a year.',
    map: [
      'author api meta note1 search',
      'author raw split jobs watchdog',
      'note2 check ready enc enc',
      'viewer cdn ready keys note3',
      'viewer views count counts suggest',
    ],
    zones: { 'Making the versions': ['blue', 'split jobs'], 'After watching': ['violet', 'views count counts suggest'] },
    boxes: {
      author: ['client:Author', 'Uploads', 'In parts of 8 MB. After a break only the missing parts are sent again.'], viewer: ['client:Viewer', 'The player decides', 'Measures the line and asks for the next piece in the quality that fits.'],
      api: ['service:Video API', 'Titles, rights, links', 'Gives a signed link for the upload'], meta: ['store:Video data', 'PostgreSQL or MySQL', 'Title, state, versions'], search: ['store:Search index', 'Elasticsearch', 'Title and spoken words'],
      raw: ['store:Originals', 'Object storage', 'Kept, for better formats later'], split: ['service:Splitter', 'Pieces of 4 seconds', 'Cuts where a new picture starts'], jobs: ['queue:Jobs', 'Piece 12 in 720p', '150 pieces x 6 versions = 900 jobs'], watchdog: ['service:Job watch', 'No answer in 5 min', 'Gives the job to someone else'],
      enc: ['service:Encoders', 'Hundreds of cheap machines, may stop at any time', 'Each does one small job. The same job twice gives the same file, so nothing breaks.'], check: ['service:Content check', 'Rights and rules', 'Before all can see it'], ready: ['store:Ready pieces', 'Object storage', 'Every piece in every version, and a list of them. 360p first, so the video is online early.'],
      cdn: ['edge:CDN', 'Popular pieces', 'More than 95 of 100 requests end here'], keys: ['service:Watch rights', 'Age, country', 'Signs the list of pieces'],
      views: ['queue:Watch events', 'Kafka, by video', 'Started, 30 seconds, stopped'], count: ['service:View counter', 'Removes fake views', 'Adds up in windows'], counts: ['store:Counts', 'ClickHouse and Redis', 'May be some minutes old'], suggest: ['service:Suggestions', 'Worked out ahead', 'Learns from what was watched'],
    },
    notes: { note1: ['One hour of video', 'One machine needs hours. 900 machines need a minute or two.'], note2: ['Why pieces?', 'Work side by side, repeat only what failed, change quality at any piece.'], note3: ['Rare videos', 'Few people watch most videos. Make only two versions until someone asks.'] },
    lines: ['author>api=new video', 'api>meta=save', 'author>raw=in parts', '.raw>split=complete', 'split>jobs=900 jobs', 'jobs>enc=one piece', '.watchdog>jobs=again', 'enc>ready=pieces', '.raw>check=look', '.meta>search=title', '~viewer>cdn=piece 7', '~cdn>ready=if missing', '~keys>ready=list', '.viewer>views=watched', '.views>count=batches', '.count>counts=+12,400', '.counts>suggest=liked'],
    draw: [
      ['Upload', 'The author gets a signed link and uploads in parts straight to storage. Our servers only save the title.', 'author api meta raw'],
      ['Cut and encode', 'The hard part. I cut the video into 4 second pieces, and hundreds of cheap machines work side by side.', 'split jobs enc ready watchdog note1 note2'],
      ['Watch', 'The player takes pieces from the CDN and changes the quality at any piece.', 'viewer cdn keys note3'],
      ['Count and suggest', 'Views are events. They are cleaned and added up in groups, some minutes behind.', 'views count counts suggest'],
      ['Find and check', 'New videos are checked for rights and rules, and then they show up in search.', 'check search'],
    ],
  },
  ideas: [['Pieces make everything easier', 'Work side by side, repeat only what failed, switch quality, and jump to any place.'], ['The player decides', 'It knows its own connection best. The server only offers versions.'], ['Not every video gets everything', 'Make 4K and newer formats only for videos that people watch.'], ['Old videos move', 'Rarely watched pieces go to cheaper storage and are not kept in the CDN.']],
  hard: sketch({
    label: 'One video being encoded in three ways',
    map: ['video m1 out', '. m2 list', '. m3 .'],
    tall: ['. video .', 'm1 m2 m3', 'out . list'],
    boxes: { video: ['cells:Video = 1 2 3', 'A film of one hour, cut into parts.'], m1: 'service:Machine 1', m2: 'service:Machine 2', m3: 'service:Machine 3', out: ['cells:Ready = _ _ _', 'What viewers can load.'], list: ['store:List', 'Says which pieces exist and in which order.'] },
    wires: 'video-m1 ?video-m2 ?video-m3 m1-out ?m2-out ?m3-out ?out-list',
    flows: [
      { name: 'One machine', steps: [
        ['One machine does it all', 'An hour of video in several versions takes hours.', '~video>m1=all of it', 'video = ~1 2 3; m1 wait hour 1 of 3'],
        ['It crashes near the end', 'Everything starts again from the beginning.', '!video>m1=crash', 'm1 down; out = _ _ _; video = !1 !2 !3'],
      ] },
      { name: 'Many pieces', steps: [
        ['Cut at the right places', 'A piece must start with a full picture, so it can be shown without the one before.', '', 'video = *1 *2 *3'],
        ['Each machine takes one', 'Three machines need a third of the time. 300 machines need minutes.', 'video>m1=1 | video>m2=2 | video>m3=3', 'm1 wait; m2 wait; m3 wait'],
        ['One fails', 'Only piece 2 is done again.', 'm1>out=1 | m3>out=3 | !video>m2=crash', 'out = 1 !_ 3; m2 down; m1 ok; m3 ok'],
        ['Put the list together', 'When all are there, write the list. There is no big file to join.', 'video>m1>out=2 | out>list=1, 2, 3', 'out = 1 *2 3; list ok ready'],
      ] },
      { name: 'Watch while it works', steps: [
        ['Low quality first', 'It is ready within minutes.', 'video>m1>out=240p | video>m2>out=360p', 'out = *240 *360 _; list ok can be watched'],
        ['Better ones later', 'And 4K only if people watch it.', '~video>m3>out=1080p', 'out = 240 360 *1080; m3 ok'],
      ] },
    ],
  }),
  options: [['Pieces, low quality first', 'Ready in minutes, cheap to repeat', 'Job handling and care at the edges', 'A video platform'], ['One machine per video', 'Very simple', 'Slow, and a crash costs hours', 'A few short videos'], ['Encode when watched', 'No work for unseen videos', 'The first viewer waits', 'Old formats and rare sizes']],
  apis: [
    { verb: 'POST', path: '/v1/videos', title: 'Start an upload', why: 'Creates the video and gives links for the parts.', via: ['API', 'Video data', 'Originals'], ask: `{
  "title": "Making dosa",
  "size_bytes": 2147483648,
  "visibility": "public"
}`, get: `201 Created
{
  "video_id": "v_8",
  "part_size": 8388608,
  "part_urls": ["https://files.example/v_8/1", "..."]
}`, rules: ['Parts can be sent side by side and again.', 'GET /v1/videos/v_8/parts lists what has arrived, so an upload can continue tomorrow.'] },
    { verb: 'POST', path: '/v1/videos/{id}/complete', title: 'Finish the upload', why: 'Starts the encoding.', via: ['API', 'Splitter', 'Jobs'], ask: '{ "parts": [{ "n": 1, "hash": "9f..." }] }', get: `202 Accepted
{ "status": "processing" }`, rules: ['Safe to repeat.', 'A wrong hash returns the parts that must be sent again.'] },
    { verb: 'GET', path: '/v1/videos/{id}', title: 'Open a video', why: 'Facts from us, bytes from the CDN.', via: ['API', 'Video data'], ask: 'GET /v1/videos/v_8', get: `200 OK
{
  "title": "Making dosa",
  "status": "ready",
  "views": 120411,
  "playlist_url": "https://cdn.example/v_8/list.m3u8?sig=..."
}`, rules: ['The link is signed and ends after some hours.', 'A private video returns 404 to others.'] },
    { verb: 'POST', path: '/v1/watch-events', title: 'Report watching', why: 'Feeds counts, history and suggestions.', via: ['Watch events', 'View counts'], ask: `{
  "video_id": "v_8",
  "session": "s_4",
  "position": 30,
  "stops": 0
}`, get: '202 Accepted', rules: ['Sent in groups, not each second.', 'Losing a few does not matter.'] },
  ],
  tables: [
    { name: 'videos', cols: [['id', 'bigint', 'PK'], ['author_id', 'bigint', 'users'], ['title', 'text'], ['status', 'text'], ['visibility', 'text'], ['seconds', 'int']] },
    { name: 'versions', cols: [['video_id', 'bigint', 'videos'], ['quality', 'text'], ['format', 'text'], ['pieces_done', 'int'], ['pieces_all', 'int']], note: 'A version is ready when both numbers are equal.' },
    { name: 'jobs', cols: [['id', 'text', 'PK'], ['video_id', 'bigint', 'videos'], ['piece', 'int'], ['quality', 'text'], ['tries', 'int']], note: 'The id is video + piece + quality, so a job cannot exist twice.' },
    { name: 'users', cols: [['id', 'bigint', 'PK'], ['name', 'text']] },
  ],
  stores: [['Object storage', 'Originals and pieces', 'Huge, cheap, never edited'], ['CDN', 'Popular pieces', 'Nearly all bytes come from here'], ['Postgres or MySQL', 'Video data', 'Small and connected'], ['Queue', 'Encoding jobs', 'Slow work with retries'], ['ClickHouse', 'Watch events', 'Adds up billions of rows']],
  pitch: 'The author uploads in parts straight to object storage. We cut the video into 4-second pieces and encode each piece in each version as its own small job, low quality first, so it can be watched within minutes and a crash costs seconds of work. The player loads pieces from a CDN and picks the quality for each one by how fast the last came.',
  tradeoffs: [['4-second pieces', 'Longer ones', 'More files, and a slightly larger total size'], ['Encode before anyone watches', 'On request', 'Work for videos nobody opens, so do 4K later'], ['Views counted later', 'Exact and live', 'The number runs behind and may go down'], ['Keep originals', 'Delete them', 'More storage, but new formats stay possible']],
  how: [
    ['Start with a folder and a video tag', 'Upload a file, save it, and send it back. It works for a few friends.'],
    ['The upload breaks at 95%', 'Cut it into parts and send them straight to object storage. Only the missing part is sent again.'],
    ['Phones cannot play the original', 'Make several versions: 240p for a train, 1080p for a TV. This is heavy work, so it goes to workers through a queue.'],
    ['One hour of video takes hours to convert', 'Cut it into 4-second pieces and convert many at the same time. A crash costs one piece.'],
    ['The network changes while you watch', 'The player loads piece by piece and picks the quality for each one by how fast the last came.'],
    ['Viewers are all over the world', 'A CDN keeps the popular pieces close to them. Storage only sees the rest.'],
  ],
  oops: [
    ['Sending video through your API servers', 'They would do nothing but copy bytes. Upload to storage, watch from the CDN.'],
    ['Making all versions before the video goes live', 'Low quality first, so it can be watched within minutes. 4K comes later, or only if many people watch.'],
    ['UPDATE views = views + 1 on each view', 'Send views to a queue and count in groups, as with likes.'],
  ],
  words: [
    ['Transcoding', 'Turning one uploaded video into other formats, sizes and qualities.'],
    ['Adaptive bitrate streaming', 'The player picks the quality for each short piece, depending on the connection. HLS and DASH work this way.'],
    ['Segment', 'One short piece of a video, a few seconds long.'],
    ['Manifest', 'The list of all qualities and pieces that the player reads first.'],
    ['DAG', 'A plan of jobs in which some have to wait for others, such as cut, then convert, then join.'],
  ],
  quiz: [
    ['Why 4-second pieces?', ['Work can be split, and quality can change in between', 'Browsers cannot play more', 'It saves storage'], 'It also lets you jump to any place without loading the rest.'],
    ['Who chooses the quality while watching?', ['The player', 'The author', 'The database'], 'Only the player knows how fast the last piece came.'],
    ['A worker crashes while converting. What is lost?', ['A few seconds of work', 'The whole video', 'All views'], 'Only its piece goes back into the queue.'],
  ],
  remember: ['Pieces make upload, converting and watching easier.', 'Low quality first, the rest later.', 'The CDN carries nearly all of the bytes.'],
  questions: [
    ['How does the player choose the quality?', 'By how fast the last pieces came and how many seconds it has saved up. With a small reserve it is careful, with a large one it tries a better version.'],
    ['How do you save CDN cost?', 'Put only popular videos near viewers and serve the rest from fewer places. Better formats, such as AV1, send fewer bytes for the same picture, so use them for the most watched videos.'],
    ['How do you find copied videos?', 'Make a fingerprint of picture and sound for each upload and compare it with those of known owners, before the video is shown.'],
    ['How is live video different?', 'There is no time to encode in advance. Pieces are made shorter, sent as soon as they are ready, and viewers are kept only a few seconds behind.'],
  ],
  pushback: [
    ['Uploads grow 10 times. What breaks first?', 'Transcoding, the heaviest work. Cut each video into pieces and transcode them side by side, put the pieces on a queue with priorities, and do short or popular videos first. Make rare sizes only for videos people actually watch.'],
    ['A transcoding worker dies halfway. What happens?', 'Each piece is a job with a lease. When the lease ends, another worker takes it. A piece always gives the same output, so doing it twice is safe. The video goes public only when every piece is done.'],
    ['How do you cut the CDN bill?', 'Most views go to a small share of videos. Keep the popular ones close to users and serve the long tail from fewer places. Better encoding gives a smaller file for the same picture, which saves on every view. Caches placed inside internet providers save even more.'],
    ['How do you release a new player or codec safely?', 'To a small share of devices first. Compare start time, rebuffering and quality between the two groups, and keep the old format for devices that cannot play the new one.'],
  ],
  more: ['object-storage', 'cdn', 'queues', 'netflix'],
});
