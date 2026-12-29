lesson({
  id: 'twitter', title: 'Twitter / X', line: 'Build each timeline when people post, or when people read?',
  idea: 'Most people have few followers, so do the work when they post. A few have millions, so do that work when someone reads.',
  problem: 'A post by someone with 50 million followers',
  facts: [['2 kinds', 'of author need two different ways'], ['800 ids', 'kept per timeline, not whole posts. An example size'], ['Only active', 'people get a ready timeline']],
  needs: [['Must have', 'Post', 'Short text, perhaps with a picture.'], ['Must have', 'Home timeline', 'Posts of the people you follow.'], ['Must have', 'Profile', 'All posts of one person.'], ['Must have', 'Follow', 'Works within seconds.'], ['Later', 'Search and trends', 'Fed by the same events.'], ['Not now', 'Ads', 'They are mixed in at the end.']],
  targets: [['Timeline', 'p99 under 200 ms', 'Opened many times a day'], ['Delay', 'A post reaches followers in about 5 seconds', 'News feels live'], ['Correctness', 'No post is lost', 'The order may differ a little'], ['Availability', 'Reading beats posting', 'Many more people read']],
  size: { users: 200, writes: 0.5, reads: 100, size: 300, unit: 'bytes', write: 'Posts written', read: 'Posts read', writeSays: 'Small. The copies to followers are the real load.', readSays: 'Served from ready timelines.' },
  system: sketch({
    label: 'Architecture of a social feed. Press a box to read what it does.',
    map: ['author gateway post posts', '. follow fan events', 'reader timeline lines search'],
    tall: ['author . reader', '. gateway timeline', 'post follow lines', 'posts events fan', '. search .'],
    boxes: {
      author: ['client:Author', 'Someone who writes a post.'], reader: ['client:Reader', 'Someone who opens the app.'], gateway: ['edge:Gateway', 'Login and rate limits.'],
      post: ['service:Posts', 'Saves the post and says so.'], posts: ['store:Post data', 'Split by author. The truth.'], events: ['queue:New posts', 'Read by the fan-out, by search and by trends.'],
      fan: ['service:Fan-out', 'Copies the post id into the timelines of the followers.'], follow: ['store:Follows', 'Who follows whom, in both directions.'],
      lines: ['cache:Timelines', 'The newest 800 ids for each active person, in Redis.'], timeline: ['service:Timeline', 'Reads the list, adds popular authors, fills in the text.'], search: ['store:Search index', 'Finds posts by word a few seconds later.'],
    },
    wires: 'author-gateway gateway-post post-posts posts-events events-fan fan-follow fan-lines timeline-lines reader-timeline events-search ?timeline-posts ?timeline-follow ?gateway-timeline ?reader-gateway',
    flows: [
      { name: 'Post', steps: [
        ['Write a post', 'Saved with an id that contains the time.', 'author>gateway>post>posts=post 91', 'posts ok saved; author ok done'],
        ['Tell the others', 'The author does not wait for what comes now.', 'posts>events>fan=post 91', 'events ok'],
        ['Who follows the author?', '180 people, 60 of them active this week.', 'fan>follow>fan=60 active', 'follow ok; fan wait 60 to do'],
        ['Add the id to 60 timelines', 'Only 8 bytes each. The oldest id falls off the end.', 'fan>lines=91', 'lines ok 60 updated; fan ok'],
        ['Search gets it too', 'The same event with another reader.', 'events>search=post 91', 'search ok can be found'],
      ] },
      { name: 'Read', steps: [
        ['Open the app', '"My timeline."', 'reader>gateway>timeline=home', 'timeline wait'],
        ['Get the ready ids', 'One read from memory.', 'timeline>lines>timeline=800 ids', 'lines ok'],
        ['Add the very popular authors', 'This reader follows two. Ask for their newest posts, which are cached for everybody.', 'timeline>posts>timeline=2 authors', 'posts ok from cache'],
        ['Mix, fill in, answer', 'Sort by time or score, then add the text of the top 20.', 'timeline>gateway>reader=20 posts', 'reader ok shown; timeline ok'],
      ] },
    ],
    faults: [
      { name: 'Fan-out is behind', steps: [
        ['A big event, everybody posts', 'The queue grows.', 'author>gateway>post>posts>events=many posts', 'events bad 3 min behind'],
        ['Posting still works', 'The post is saved. Its own page shows it at once.', '', 'posts ok; author ok done; fan wait busy'],
        ['Fill the gap while reading', 'If the delay is long, ask the store for the newest posts of close friends.', 'timeline>posts>timeline=newest', 'timeline ok'],
      ] },
      { name: 'Timelines are lost', steps: [
        ['A Redis server restarts', 'The lists of many people are gone.', '!reader>timeline>lines=empty', 'lines down'],
        ['Build it again when asked', 'From follows and posts. Slower once, then it is ready.', 'timeline>follow>timeline=whom? | timeline>posts>timeline=their posts', 'follow ok; posts wait busier'],
        ['Save it', 'Only for people who come back.', 'timeline>lines=save', 'lines ok; reader ok 1 s slower'],
      ] },
    ],
  }),
  board: {
    load: 'About 1,000 posts a second on average, but 350,000 posts read a second at the busiest time.',
    map: [
      'author gate post postdb postdb',
      'note1 gate media events search',
      'reader line lines fan trends',
      'note2 line follow fan notify',
      'cdn hot rank note3 note4',
    ],
    zones: { 'Writing': ['blue', 'post postdb'], 'Copies for reading': ['amber', 'lines follow'], 'Listeners': ['violet', 'search trends notify'] },
    boxes: {
      author: ['client:Author', 'Writes a post', '200 million people a day'], reader: ['client:Reader', 'Opens the app', '200 times more often than writing'],
      gate: ['edge:API gateway', 'Login, limits, routing', 'The same key twice makes only one post.'], post: ['service:Post service', 'Checks and saves', 'The id holds the time'], postdb: ['store:Post data', 'Cassandra or sharded MySQL, split by author', 'The truth. The posts of one author are together and sorted by time.'],
      media: ['store:Pictures', 'Object storage', 'Uploaded directly'], events: ['queue:New posts', 'Kafka, by author', 'Everyone who cares can listen'], search: ['store:Search index', 'Elasticsearch', 'Finds a post after some seconds'], trends: ['service:Trends', 'Counts in windows', 'What is growing right now'], notify: ['service:Notices', 'Own queue', 'You were named'],
      fan: ['service:Fan-out', 'Many workers', 'Writes the post id into the timelines of the followers. Skips authors with millions, and people who are away.'], follow: ['store:Follows', 'Both directions', 'Who follows whom, split by person'], lines: ['cache:Timelines', 'Redis, 800 ids', 'One list for each active person'],
      line: ['service:Timeline service', 'Ids, big names, text', 'Reads the ready list, adds new posts of the big names you follow, fills in the text and answers.'], hot: ['cache:Hot posts', 'Redis', 'Text and counts of posts many people see'], rank: ['service:Ranking', 'Optional', 'If it is slow, newest first'], cdn: ['edge:CDN', 'Pictures and video', 'Most of the bytes'],
    },
    notes: { note1: ['The sum', '1,000 posts a second x 200 followers = 200,000 small writes a second.'], note2: ['A star writes', '50 million copies for one post? No. Readers fetch those posts themselves.'], note3: ['Timelines lost?', 'Build them again from follows and posts when a person opens the app.'], note4: ['What may be late', 'A post may appear seconds later. It must never disappear.'] },
    lines: ['author>gate=POST /posts', 'gate>post=text', 'post>postdb=save 91', 'post>media=links', '.postdb>events=post 91', '.events>fan=post 91', '.events>search=add', '.events>trends=count', '.events>notify=@names', '~fan>follow=who?', '.fan>lines=+ 91', '~reader>line=home', '~line>lines=800 ids', '~line>hot=text', '~hot>postdb=if missing', '~line>rank=sort', '~reader>cdn=pictures'],
    draw: [
      ['Write a post', 'A post is small. It is saved once, split by author, and then an event tells the others.', 'author gate post postdb media events'],
      ['Copy to the followers', 'For normal people the id goes into the timeline of each follower. That is 200,000 small writes a second, all in memory.', 'fan follow lines note1'],
      ['Read the timeline', 'Opening the app reads one ready list. The posts of the big names are added at that moment.', 'reader line hot rank cdn note2'],
      ['Other listeners', 'Search, trends and notices listen to the same event. If one is slow, posting is not.', 'search trends notify note3 note4'],
    ],
  },
  ideas: [['Copy ids, not posts', 'An edit or a delete then changes one place.'], ['Active people only', 'Someone who has not come for a month gets a timeline when they return.'], ['The post is safe before the copying', 'Fan-out can fail and start again from the queue.'], ['Copying twice does no harm', 'A timeline is a sorted set of ids, so adding 91 again changes nothing.']],
  hard: sketch({
    label: 'Posts reaching followers in three ways',
    map: ['asha post t1', 'star fan t2', '. reader t3'],
    tall: ['asha star reader', 'post . fan', 't1 t2 t3'],
    boxes: { asha: 'client:Asha, 200', star: 'client:Star, 50M', post: ['store:Posts', 'Every post once.'], fan: ['service:Fan-out', 'Copies ids.'], reader: 'client:Reader', t1: 'cells:Timeline 1 =', t2: 'cells:Timeline 2 =', t3: 'cells:My timeline =' },
    wires: 'asha-post star-post post-fan ?fan-t1 ?fan-t2 ?fan-t3 ?reader-t3 ?reader-post ?reader-fan',
    flows: [
      { name: 'On write', steps: [
        ['Asha posts', 'Copy the id to 200 timelines. Done in a moment.', 'asha>post>fan=a1 | post>fan>t1=a1 | post>fan>t2=a1 | post>fan>t3=a1', 't1 = a1; t2 = a1; t3 = a1; fan ok 200 copies'],
        ['Reading is one lookup', 'As fast as it gets.', 'reader>t3>reader=ready', 'reader ok 5 ms'],
        ['The star posts', '50 million copies for one post. The queue is stuck for minutes, and Asha has to wait behind it.', '!star>post>fan=s1', 'fan bad 50M copies; t1 = a1 ~s1'],
      ] },
      { name: 'On read', steps: [
        ['Everyone posts', 'One write each, whoever they are.', 'asha>post=a1 | star>post=s1', 'post ok 2 saved'],
        ['The reader opens the app', 'Get the newest posts of all 400 people they follow, sort, and show 20.', '~reader>post>reader=400 lists', 'reader wait 800 ms; post wait busy'],
        ['Reads are 200 times the writes', 'So the expensive part now happens 200 times as often.', '!reader>post=again and again', 'post bad overloaded'],
      ] },
      { name: 'Both', steps: [
        ['Asha posts: copy', 'She has few followers.', 'asha>post>fan>t3=a1', 't3 = a1; fan ok 200 copies'],
        ['The star posts: do not copy', 'Above a limit, for example 100,000 followers, the post is only saved and cached.', 'star>post=s1', 'post ok s1 cached'],
        ['Reading joins the two', 'The ready list, plus the few stars this person follows.', 'reader>t3>reader=a1 | post>reader=s1', 't3 = *a1 *s1; reader ok 30 ms'],
      ] },
    ],
  }),
  options: [['Both', 'Fast for nearly everybody', 'Two ways to build and to test', 'Social networks with stars'], ['On write', 'The fastest reads', 'One star can block the queue', 'Follower numbers have a limit, such as at work'], ['On read', 'Nothing to copy or repair', 'Slow and costly to read', 'Few reads, or people who follow few others']],
  apis: [
    { verb: 'POST', path: '/v1/posts', title: 'Write a post', why: 'Returns as soon as the post is safe.', via: ['Gateway', 'Posts', 'Post data'], ask: `Idempotency-Key: 90ab...

{ "text": "Hello world", "reply_to": null }`, get: `201 Created
{ "id": "1801239912312832", "created_at": "2027-01-04T10:00:00Z" }`, rules: ['Ids are sent as text, because JavaScript numbers cannot hold 64 bits.', 'A retry with the same key does not post twice.'] },
    { verb: 'GET', path: '/v1/timeline', title: 'Home timeline', why: 'The busiest call of all.', via: ['Gateway', 'Timeline', 'Timelines'], ask: 'GET /v1/timeline?before=1801239912312832&limit=20', get: `200 OK
{
  "posts": [{ "id": "1801239912312001", "author": "asha", "text": "..." }],
  "next_before": "1801239912300412"
}`, rules: ['The cursor is a post id. New posts at the top do not move the page.', 'Deleted posts and blocked people are removed here, at the last moment.'] },
    { verb: 'PUT', path: '/v1/following/{user_id}', title: 'Follow', why: 'Safe to repeat.', via: ['Gateway', 'Follows'], ask: 'PUT /v1/following/u_7', get: '204 No Content', rules: ['The last few posts of the new person are added to your timeline.', 'Unfollow removes them while reading. No need to clean the list at once.'] },
    { verb: 'GET', path: '/v1/users/{id}/posts', title: 'Profile page', why: 'Reads one partition in order.', via: ['Gateway', 'Posts'], ask: 'GET /v1/users/u_7/posts?limit=20', get: `200 OK
{ "posts": [ ... ], "next_before": "..." }`, rules: ['Shows a new post at once, because it does not need the fan-out.'] },
  ],
  tables: [
    { name: 'posts', cols: [['author_id', 'bigint', 'users'], ['id', 'bigint'], ['text', 'text'], ['reply_to', 'bigint'], ['deleted', 'bool']], note: 'Key is (author_id, id), newest first. One author sits in one place.' },
    { name: 'users', cols: [['id', 'bigint', 'PK'], ['name', 'text'], ['followers', 'bigint'], ['is_star', 'bool']], note: 'is_star decides if posts are copied.' },
    { name: 'following', cols: [['user_id', 'bigint', 'users'], ['follows_id', 'bigint', 'users']], note: 'Whom do I follow?' },
    { name: 'followers', cols: [['user_id', 'bigint', 'users'], ['follower_id', 'bigint', 'users'], ['active', 'bool']], note: 'The same facts the other way round, for the fan-out.' },
  ],
  stores: [['Cassandra or sharded MySQL', 'Posts', 'Many writes, always read by author and time'], ['Redis', 'Timelines', 'Sorted sets of ids that can be rebuilt'], ['Kafka', 'New posts', 'Fan-out, search and trends each read it'], ['Elasticsearch', 'Search', 'Finds words and ranks them']],
  pitch: 'A post is saved once and an event starts the fan-out, which adds its id to the ready timelines of active followers in Redis. Authors with very many followers are not copied. Their newest posts are cached and mixed in when someone reads. So a normal read is one lookup and a small merge, and one star cannot block the queue.',
  tradeoffs: [['Both ways', 'Only one way', 'More code, and a limit to choose well'], ['A few seconds of delay', 'Copying before we answer', 'A friend may see your post a moment later'], ['800 ids per person', 'Everything', 'Scrolling very far back is slower'], ['Filter while reading', 'Clean every list', 'A little more work on each read']],
  how: [
    ['Start with one database', 'Timeline = the newest posts of all people I follow. One query with a join and a sort. Fine for thousands of users.'],
    ['Reading gets slow', 'With 500 followed people, each opening of the app collects from 500 places. And reads are 200 times the writes.'],
    ['So do the work when writing', 'On each post, add its id to the timeline of every follower in Redis. Reading is now one lookup.'],
    ['A star posts', '50 million followers mean 50 million writes for one post. At 1 million a second that takes 50 seconds and blocks all others.'],
    ['Mix both', 'Normal authors: copy when writing. Stars: do not copy, and fetch their newest posts when reading. You follow only a few stars, so that is cheap.'],
    ['Save work', 'Only build timelines for people who came in the last weeks, and keep only 800 ids for each.'],
  ],
  oops: [
    ['Choosing only one of the two ways', 'The point of this question is to see why neither is enough alone. Show the numbers, then mix them.'],
    ['Copying the text of the post', 'Copy the id. Else an edit or a delete has to reach millions of lists.'],
    ['Making the author wait for the copying', 'Save the post, answer, and copy through a queue.'],
  ],
  words: [
    ['Fan-out on write (push)', 'A new post is copied into the timelines of the followers at once. Reading is then cheap.'],
    ['Fan-out on read (pull)', 'The timeline is put together when someone opens it. Writing is then cheap.'],
    ['Celebrity problem', 'One author with millions of followers would mean millions of copies. So these posts are fetched when reading.'],
    ['Hybrid approach', 'Push for normal authors, pull for the very big ones.'],
    ['Home timeline', 'Posts from people you follow. The user timeline shows the posts of one person.'],
  ],
  quiz: [
    ['An author has 200 followers. What do you do on a post?', ['Add the id to 200 timelines', 'Nothing until someone reads', 'Copy the text 200 times'], '200 small writes are cheap and make reading fast.'],
    ['Why not do the same for 50 million followers?', ['It takes too long and blocks others', 'Redis allows only 1,000 lists', 'Stars post too rarely'], 'So their posts are mixed in when someone reads.'],
    ['A deleted post is still in many timelines. What happens?', ['It is skipped when the ids are turned into posts', 'It is shown', 'All lists are rebuilt'], 'The id is found, but the post is gone, so it is left out.'],
  ],
  remember: ['Reads are far more than writes, so prepare the timeline.', 'Copy for normal people, mix in for stars.', 'Copy ids and never posts.'],
  questions: [
    ['How do you choose the limit for a star?', 'Measure. Compare the cost of copying to all active followers with the cost of one more cached read for each of them. Active followers matter more than all followers.'],
    ['What about someone who follows 5,000 people?', 'Their timeline changes all the time, but it is still one list of 800 ids. The number of stars they follow is what makes a read slower, so limit it.'],
    ['How do you delete a post?', 'Mark it deleted in the store. The ids stay in the timelines and are skipped while reading.'],
    ['How do trends work?', 'Count words in a moving window over the event stream, and compare with what is normal for each word. "Good morning" is frequent, but it is not news.'],
    ['How big is all this memory?', '800 ids of 8 bytes are about 6.4 KB. For 100 million active people that is around 640 GB before overhead and copies, so tens of machines, not thousands.'],
  ],
  pushback: [
    ['A huge event makes reads 10 times bigger overnight. What breaks first?', 'The timeline cache and the hottest posts. Keep a post read by millions in the memory of every server for a few seconds, protect the cache from a stampede, and switch off extras such as live counters under load. Shed the least important work first.'],
    ['How do you move from fan-out on read to fan-out on write without stopping the site?', 'Build timelines in the background for active users while reads still use the old way. Compare both answers for a sample of users. Then switch reads per group behind a flag, and keep the old path until the numbers match.'],
    ['Which numbers do you promise and watch?', 'Time from a post to its followers\' timelines, for example 99% within 5 seconds, and timeline read latency. Alert when the fan-out queue grows, because that is the first sign of late posts, long before anyone complains.'],
    ['What does this cost, and where do you save?', 'Memory for timelines is the big one. Keep timelines only for people active in the last month and build the rest when they come back. That one rule can cut the memory by more than half.'],
  ],
  more: ['pub-sub', 'pagination', 'instagram', 'caching'],
});
